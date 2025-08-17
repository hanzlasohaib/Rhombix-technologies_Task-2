"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { tracks as initialTracks } from "../data/tracks"

function formatTime(seconds) {
  if (Number.isNaN(seconds) || seconds == null) return "0:00"
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, "0")}`
}

export default function MusicPlayer() {
  const audioRef = useRef(null)
  const fileInputRef = useRef(null)
  const createdObjectUrlsRef = useRef(new Set())

  const [query, setQuery] = useState("")
  const [genre, setGenre] = useState("All")
  const [playlist, setPlaylist] = useState(initialTracks)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [volume, setVolume] = useState(0.8)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [activeTab, setActiveTab] = useState("All")
  const [isSyncing, setIsSyncing] = useState(false)
  const [genresTabFilter, setGenresTabFilter] = useState("All")
  const [isRepeating, setIsRepeating] = useState(false)
  const [isShuffling, setIsShuffling] = useState(false)

  // Favorites and recently played tracking (persisted to localStorage)
  const [favoriteIds, setFavoriteIds] = useState(() => {
    try {
      const raw = localStorage.getItem("mp_favorites")
      return raw ? new Set(JSON.parse(raw)) : new Set()
    } catch {
      return new Set()
    }
  })
  const [recentlyPlayedMap, setRecentlyPlayedMap] = useState(() => {
    try {
      const raw = localStorage.getItem("mp_recently_played")
      return raw ? JSON.parse(raw) : {}
    } catch {
      return {}
    }
  })

  const genres = useMemo(() => ["All", ...Array.from(new Set(playlist.map((t) => t.genre))).sort()], [playlist])

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return playlist.filter((t) => {
      const matchesQuery =
        !normalized ||
        t.title.toLowerCase().includes(normalized) ||
        t.artist.toLowerCase().includes(normalized) ||
        t.album.toLowerCase().includes(normalized)
      const matchesGenre = genre === "All" || t.genre === genre
      return matchesQuery && matchesGenre
    })
  }, [playlist, query, genre])

  const visibleTracks = filtered
  const currentTrack = visibleTracks[currentIndex] || visibleTracks[0] || playlist[0]
  const currentVisibleIndex = Math.min(currentIndex, Math.max(visibleTracks.length - 1, 0))
  const visibleGenres = useMemo(() => Array.from(new Set(visibleTracks.map((t) => t.genre))).sort(), [visibleTracks])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.volume = volume
  }, [volume])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const onLoaded = () => setDuration(audio.duration || 0)
    const onTime = () => setCurrentTime(audio.currentTime || 0)
    const onEnded = () => {
      if (isRepeating) {
        audio.currentTime = 0
        audio.play()
      } else if (isShuffling) {
        // Get a random index that's different from current
        let randomIndex
        if (visibleTracks.length <= 1) {
          randomIndex = 0
        } else {
          do {
            randomIndex = Math.floor(Math.random() * visibleTracks.length)
          } while (randomIndex === currentIndex)
        }
        setCurrentIndex(randomIndex)
        setIsPlaying(true)
      } else {
        // Normal next track behavior
        if (visibleTracks.length === 0) return
        const nextIndex = (currentIndex + 1) % visibleTracks.length
        setCurrentIndex(nextIndex)
        setIsPlaying(true)
      }
    }
    const onPlay = () => {
      const track = currentTrack
      if (!track) return
      setRecentlyPlayedMap((prev) => {
        const next = { ...prev, [track.id]: Date.now() }
        try {
          localStorage.setItem("mp_recently_played", JSON.stringify(next))
        } catch {}
        return next
      })
    }

    audio.addEventListener("loadedmetadata", onLoaded)
    audio.addEventListener("timeupdate", onTime)
    audio.addEventListener("ended", onEnded)
    audio.addEventListener("play", onPlay)

    return () => {
      audio.removeEventListener("loadedmetadata", onLoaded)
      audio.removeEventListener("timeupdate", onTime)
      audio.removeEventListener("ended", onEnded)
      audio.removeEventListener("play", onPlay)
    }
  }, [currentIndex, isRepeating, isShuffling]) // Added missing dependencies

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    if (isPlaying) {
      audio.play().catch(() => setIsPlaying(false))
    } else {
      audio.pause()
    }
  }, [isPlaying, currentIndex])

  // Keep playback speed in sync with audio element
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.playbackRate = playbackRate
  }, [playbackRate, currentIndex])

  // Persist favorites whenever they change
  useEffect(() => {
    try {
      localStorage.setItem("mp_favorites", JSON.stringify(Array.from(favoriteIds)))
    } catch {}
  }, [favoriteIds])

  // Revoke any created object URLs on unmount to avoid memory leaks
  useEffect(() => {
    return () => {
      for (const url of createdObjectUrlsRef.current) {
        try {
          URL.revokeObjectURL(url)
        } catch {}
      }
      createdObjectUrlsRef.current.clear()
    }
  }, [])

  // Periodically prune old recently-played entries (> 2h)
  useEffect(() => {
    const interval = setInterval(() => {
      const TWO_HOURS = 2 * 60 * 60 * 1000
      const now = Date.now()
      setRecentlyPlayedMap((prev) => {
        let changed = false
        const next = { ...prev }
        for (const [id, ts] of Object.entries(prev)) {
          if (now - Number(ts) > TWO_HOURS) {
            delete next[id]
            changed = true
          }
        }
        if (changed) {
          try {
            localStorage.setItem("mp_recently_played", JSON.stringify(next))
          } catch {}
        }
        return changed ? next : prev
      })
    }, 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  function removeTrack(trackId) {
    const indexInVisibleBefore = visibleTracks.findIndex((t) => t.id === trackId)
    setPlaylist((prev) => {
      const removed = prev.find((t) => t.id === trackId)
      const next = prev.filter((t) => t.id !== trackId)
      if (removed && createdObjectUrlsRef.current.has(removed.url)) {
        try {
          URL.revokeObjectURL(removed.url)
        } catch {}
        createdObjectUrlsRef.current.delete(removed.url)
      }
      return next
    })
    if (indexInVisibleBefore !== -1) {
      setCurrentIndex((prev) => {
        if (prev > indexInVisibleBefore) return Math.max(0, prev - 1)
        if (prev === indexInVisibleBefore) return Math.max(0, Math.min(prev, Math.max(visibleTracks.length - 2, 0)))
        return prev
      })
    }
  }

  // Local file sync helpers
  function isAudioFile(file) {
    if (!file) return false
    if (file.type && file.type.startsWith("audio/")) return true
    if (file.type === "audio/mp4" || file.type === "video/mp4") return true
    const name = (file.name || "").toLowerCase()
    return [".mp3", ".wav", ".ogg", ".m4a", ".flac", ".aac", ".webm", ".mp4"].some((ext) => name.endsWith(ext))
  }

  function titleFromFileName(name) {
    const base = name.replace(/\.[^.]+$/, "")
    return base.replace(/[_-]+/g, " ").trim()
  }

  function createTrackFromFile(file) {
    const objectUrl = URL.createObjectURL(file)
    createdObjectUrlsRef.current.add(objectUrl)
    const safeName = file.name || "Local Track"
    const id = `fs:${safeName}:${file.size}:${file.lastModified}`
    return {
      id,
      title: titleFromFileName(safeName) || "Untitled",
      artist: "Local File",
      album: "Local Files",
      genre: "Local",
      url: objectUrl,
      cover: `https://picsum.photos/seed/${encodeURIComponent(safeName)}/300/300`,
    }
  }

  async function addFilesToPlaylist(files) {
    const audioFiles = files.filter((f) => isAudioFile(f))
    if (audioFiles.length === 0) return 0
    const newTracks = audioFiles.map((f) => createTrackFromFile(f))
    setPlaylist((prev) => {
      const existingIds = new Set(prev.map((t) => t.id))
      const deduped = newTracks.filter((t) => !existingIds.has(t.id))
      if (deduped.length === 0) return prev
      return [...prev, ...deduped]
    })
    return audioFiles.length
  }

  async function collectAudioFilesFromDirectory(dirHandle) {
    const files = []
    try {
      for await (const [, entry] of dirHandle.entries()) {
        if (entry.kind === "file") {
          try {
            const f = await entry.getFile()
            if (isAudioFile(f)) files.push(f)
          } catch {}
        } else if (entry.kind === "directory") {
          try {
            const nested = await collectAudioFilesFromDirectory(entry)
            for (const nf of nested) files.push(nf)
          } catch {}
        }
      }
    } catch {}
    return files
  }

  async function handleSyncFolder() {
    if (isSyncing) return
    try {
      setIsSyncing(true)
      if (!window.showDirectoryPicker) {
        handleAddFiles()
        return
      }
      const dir = await window.showDirectoryPicker({ mode: "read" })
      const files = await collectAudioFilesFromDirectory(dir)
      await addFilesToPlaylist(files)
    } catch (err) {
      // User cancelled or permission denied
    } finally {
      setIsSyncing(false)
    }
  }

  function handleAddFiles() {
    const input = fileInputRef.current
    if (input) input.click()
  }

  async function onFileInputChange(e) {
    const fileList = Array.from(e.target.files || [])
    if (fileList.length > 0) {
      setIsSyncing(true)
      try {
        await addFilesToPlaylist(fileList)
      } finally {
        setIsSyncing(false)
      }
    }
    e.target.value = ""
  }

  function selectTrack(indexInVisible) {
    setCurrentIndex(indexInVisible)
    setIsPlaying(true)
    setCurrentTime(0)
  }

  function handlePlayPause() {
    setIsPlaying((p) => !p)
  }

  function handlePrev() {
    if (visibleTracks.length === 0) return
    if (isShuffling) {
      // In shuffle mode, pick a random previous track
      let randomIndex
      if (visibleTracks.length <= 1) {
        randomIndex = 0
      } else {
        do {
          randomIndex = Math.floor(Math.random() * visibleTracks.length)
        } while (randomIndex === currentIndex)
      }
      setCurrentIndex(randomIndex)
    } else {
      setCurrentIndex((idx) => (idx - 1 + visibleTracks.length) % visibleTracks.length)
    }
    setIsPlaying(true)
  }

  function handleNext() {
    if (visibleTracks.length === 0) return
    if (isShuffling) {
      // In shuffle mode, pick a random next track
      let randomIndex
      if (visibleTracks.length <= 1) {
        randomIndex = 0
      } else {
        do {
          randomIndex = Math.floor(Math.random() * visibleTracks.length)
        } while (randomIndex === currentIndex)
      }
      setCurrentIndex(randomIndex)
    } else {
      setCurrentIndex((idx) => (idx + 1) % visibleTracks.length)
    }
    setIsPlaying(true)
  }

  function handleSeek(e) {
    const audio = audioRef.current
    if (!audio) return
    const newTime = Number(e.target.value)
    audio.currentTime = newTime
    setCurrentTime(newTime)
    setIsPlaying(true)
  }

  function handleVolume(e) {
    const newVolume = Number(e.target.value)
    setVolume(newVolume)
  }

  function handleSkip(secondsDelta) {
    const audio = audioRef.current
    if (!audio) return
    const nextTime = Math.max(0, Math.min((audio.currentTime || 0) + secondsDelta, duration || audio.duration || 0))
    audio.currentTime = nextTime
    setCurrentTime(nextTime)
    setIsPlaying(true)
  }

  function toggleFavorite(trackId) {
    setFavoriteIds((prev) => {
      const next = new Set(prev)
      if (next.has(trackId)) next.delete(trackId)
      else next.add(trackId)
      return next
    })
  }

  function isRecentlyPlayed(trackId) {
    const TWO_HOURS = 2 * 60 * 60 * 1000
    const ts = recentlyPlayedMap[trackId]
    if (!ts) return false
    return Date.now() - Number(ts) <= TWO_HOURS
  }

  const favoriteTracks = useMemo(() => visibleTracks.filter((t) => favoriteIds.has(t.id)), [visibleTracks, favoriteIds])

  const tracksByGenre = useMemo(() => {
    const groups = new Map()
    for (const t of visibleTracks) {
      const list = groups.get(t.genre) || []
      list.push(t)
      groups.set(t.genre, list)
    }
    return Array.from(groups.entries()) // [genre, tracks[]]
  }, [visibleTracks])

  return (
    <div className="flex min-h-screen w-full flex-col gap-4 bg-neutral-900 p-4 text-left text-neutral-100">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Music Player</h1>
          <p className="text-neutral-400">Search, filter, and play your tracks</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, artist, album..."
            className="w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm outline-none focus:border-blue-500 sm:w-80"
          />
          <select
            value={genre}
            onChange={(e) => {
              setGenre(e.target.value)
              setCurrentIndex(0)
            }}
            className="rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            {genres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <button
              className="rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm hover:bg-neutral-700 disabled:opacity-60"
              onClick={handleSyncFolder}
              disabled={isSyncing}
              title="Sync a folder from your device"
            >
              {isSyncing ? "Syncing…" : "Sync Folder"}
            </button>
            <button
              className="rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm hover:bg-neutral-700 disabled:opacity-60"
              onClick={handleAddFiles}
              disabled={isSyncing}
              title="Add files from your device"
            >
              Add Files
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              multiple
              onChange={onFileInputChange}
              className="hidden"
            />
          </div>
        </div>
      </header>

      {/* Now Playing Section */}
      <section className="flex flex-col gap-3 rounded-lg border border-neutral-800 bg-neutral-950/50 p-4">
        <div className="flex items-center gap-4">
          <img
            src={currentTrack?.cover || "/placeholder.svg"}
            alt="current cover"
            className="h-24 w-24 rounded object-cover"
          />
          <div className="min-w-0 flex-1">
            <div className="truncate text-lg font-semibold">{currentTrack?.title || "—"}</div>
            <div className="truncate text-neutral-400">{currentTrack?.artist || "—"}</div>
            <div className="truncate text-sm text-neutral-500">{currentTrack?.album || "—"}</div>
          </div>
          <button
            className={`rounded border px-3 py-2 text-sm ${isRepeating ? "border-blue-400 bg-blue-500/20 text-blue-300" : "border-neutral-700 bg-neutral-800 text-neutral-300 hover:bg-neutral-700"}`}
            onClick={() => {
              setIsRepeating((p) => !p)
              if (!isRepeating) setIsShuffling(false)
            }}
            disabled={!currentTrack}
            title={isRepeating ? "Disable Repeat" : "Enable Repeat"}
          >
            {isRepeating ? "🔁 Repeating" : "Repeat"}
          </button>
          <button
            className={`rounded border px-3 py-2 text-sm ${isShuffling ? "border-blue-400 bg-blue-500/20 text-blue-300" : "border-neutral-700 bg-neutral-800 text-neutral-300 hover:bg-neutral-700"}`}
            onClick={() => {
              setIsShuffling((p) => !p)
              if (!isShuffling) setIsRepeating(false)
            }}
            disabled={!currentTrack}
            title={isShuffling ? "Disable Shuffle" : "Enable Shuffle"}
          >
            {isShuffling ? "🔀 Shuffling" : "Shuffle"}
          </button>
          <button
            className="ml-auto rounded border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-300 hover:bg-neutral-700"
            onClick={() => currentTrack && removeTrack(currentTrack.id)}
            disabled={!currentTrack}
            title="Remove from playlist"
          >
            Remove
          </button>
          <button
            className={`rounded border px-3 py-2 text-sm ${favoriteIds.has(currentTrack?.id) ? "border-red-400 bg-red-500/20 text-red-300" : "border-neutral-700 bg-neutral-800 text-neutral-300 hover:bg-neutral-700"}`}
            onClick={() => currentTrack && toggleFavorite(currentTrack.id)}
            disabled={!currentTrack}
            title={favoriteIds.has(currentTrack?.id) ? "Remove from Favorites" : "Add to Favorites"}
          >
            {favoriteIds.has(currentTrack?.id) ? "♥ Favorited" : "♡ Favorite"}
          </button>
        </div>

        <audio ref={audioRef} src={currentTrack?.url} preload="metadata" />

        <div className="flex flex-wrap items-center gap-2">
          <button
            className="rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm hover:bg-neutral-700"
            onClick={handlePrev}
            disabled={visibleTracks.length === 0}
          >
            ⏮ Prev
          </button>
          <button
            className="rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm hover:bg-neutral-700"
            onClick={() => handleSkip(-10)}
            disabled={visibleTracks.length === 0}
          >
            ↺ 10s
          </button>
          <button
            className="rounded-md border border-neutral-700 bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:bg-neutral-700"
            onClick={handlePlayPause}
            disabled={visibleTracks.length === 0}
          >
            {isPlaying ? "⏸ Pause" : "▶️ Play"}
          </button>
          <button
            className="rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm hover:bg-neutral-700"
            onClick={() => handleSkip(10)}
            disabled={visibleTracks.length === 0}
          >
            10s ↻
          </button>
          <button
            className="rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm hover:bg-neutral-700"
            onClick={handleNext}
            disabled={visibleTracks.length === 0}
          >
            Next ⏭
          </button>
          <div className="ml-auto flex items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-sm text-neutral-400">Volume</label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                onChange={handleVolume}
                className="accent-blue-500 w-24 sm:w-28 md:w-32"
              />
            </div>
            <label className="text-sm text-neutral-400">Speed</label>
            <select
              className="rounded-md border border-neutral-700 bg-neutral-800 px-2 py-1 text-sm"
              value={playbackRate}
              onChange={(e) => setPlaybackRate(Number(e.target.value))}
            >
              {[0.5, 0.75, 1, 1.25, 1.5, 2].map((r) => (
                <option key={r} value={r}>
                  {r}x
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="w-10 text-right text-sm tabular-nums text-neutral-300">{formatTime(currentTime)}</span>
          <input
            type="range"
            min={0}
            max={Number.isFinite(duration) && duration > 0 ? duration : 0}
            step={0.1}
            value={Math.min(currentTime, duration || 0)}
            onChange={handleSeek}
            className="w-full accent-blue-500"
          />
          <span className="w-10 text-sm tabular-nums text-neutral-400">{formatTime(duration)}</span>
        </div>

        {/* Tabs */}
        <nav className="mt-2 flex flex-wrap gap-2">
          {["All", "Favorites", "Genres", "Recent", "Local"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              aria-current={activeTab === tab ? "page" : undefined}
              aria-selected={activeTab === tab}
              className={`relative rounded-md border px-3 py-1 text-sm transition ${
                activeTab === tab
                  ? "border-blue-500 bg-blue-600 text-white"
                  : "border-neutral-700 bg-neutral-800 text-neutral-300 hover:bg-neutral-700"
              }`}
            >
              <span>{tab}</span>
              <span
                className={`pointer-events-none absolute left-2 right-2 -bottom-1 h-0.5 rounded-full transition-opacity ${
                  activeTab === tab ? "bg-blue-400 opacity-100" : "opacity-0"
                }`}
              />
            </button>
          ))}
        </nav>
      </section>

      {/* Tab Content */}
      <section className="rounded-lg border border-neutral-800 bg-neutral-950/50 p-3">
        {activeTab === "All" && (
          <>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-neutral-400">All Tracks</h2>
            <ul className="divide-y divide-neutral-800 overflow-hidden rounded-md border border-neutral-800">
              {visibleTracks.map((t) => {
                const i = visibleTracks.findIndex((x) => x.id === t.id)
                const active = i === currentVisibleIndex
                const fav = favoriteIds.has(t.id)
                return (
                  <li
                    key={`all-${t.id}`}
                    className={`flex items-center gap-3 p-3 ${active ? "bg-neutral-800" : "hover:bg-neutral-800"} cursor-pointer`}
                    onClick={() => selectTrack(i)}
                  >
                    <img
                      src={t.cover || "/placeholder.svg"}
                      alt="cover"
                      className="h-12 w-12 flex-none rounded object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{t.title}</div>
                      <div className="truncate text-sm text-neutral-400">
                        {t.artist} • {t.album}
                      </div>
                    </div>
                    {isRecentlyPlayed(t.id) && (
                      <span className="rounded bg-emerald-600/20 px-2 py-1 text-xs text-emerald-300">
                        Recently Played
                      </span>
                    )}
                    <button
                      className="rounded border border-neutral-700 bg-neutral-800 px-2 py-1 text-xs text-neutral-300 hover:bg-neutral-700"
                      onClick={(e) => {
                        e.stopPropagation()
                        removeTrack(t.id)
                      }}
                      title="Remove from playlist"
                    >
                      Remove
                    </button>
                    <button
                      className={`rounded border px-2 py-1 text-xs ${fav ? "border-red-400 bg-red-500/20 text-red-300" : "border-neutral-700 bg-neutral-800 text-neutral-300 hover:bg-neutral-700"}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        toggleFavorite(t.id)
                      }}
                      title={fav ? "Remove from Favorites" : "Add to Favorites"}
                    >
                      {fav ? "♥" : "♡"}
                    </button>
                  </li>
                )
              })}
              {visibleTracks.length === 0 && (
                <li className="p-6 text-center text-neutral-400">No tracks match your filters.</li>
              )}
            </ul>
          </>
        )}

        {activeTab === "Favorites" && (
          <>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-neutral-400">Favorites</h2>
            <ul className="divide-y divide-neutral-800 overflow-hidden rounded-md border border-neutral-800">
              {favoriteTracks.map((t) => {
                const i = visibleTracks.findIndex((x) => x.id === t.id)
                const active = i === currentVisibleIndex
                return (
                  <li
                    key={`fav-${t.id}`}
                    className={`flex items-center gap-3 p-3 ${active ? "bg-neutral-800" : "hover:bg-neutral-800"} cursor-pointer`}
                    onClick={() => selectTrack(i)}
                  >
                    <img
                      src={t.cover || "/placeholder.svg"}
                      alt="cover"
                      className="h-12 w-12 flex-none rounded object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{t.title}</div>
                      <div className="truncate text-sm text-neutral-400">
                        {t.artist} • {t.album}
                      </div>
                    </div>
                    {isRecentlyPlayed(t.id) && (
                      <span className="rounded bg-emerald-600/20 px-2 py-1 text-xs text-emerald-300">
                        Recently Played
                      </span>
                    )}
                    <button
                      className="rounded border border-neutral-700 bg-neutral-800 px-2 py-1 text-xs text-neutral-300 hover:bg-neutral-700"
                      onClick={(e) => {
                        e.stopPropagation()
                        removeTrack(t.id)
                      }}
                      title="Remove from playlist"
                    >
                      Remove
                    </button>
                    <button
                      className="rounded border border-neutral-700 bg-neutral-800 px-2 py-1 text-xs text-neutral-300 hover:bg-neutral-700"
                      onClick={(e) => {
                        e.stopPropagation()
                        toggleFavorite(t.id)
                      }}
                      title="Remove from Favorites"
                    >
                      ♥
                    </button>
                  </li>
                )
              })}
              {favoriteTracks.length === 0 && (
                <li className="p-6 text-center text-neutral-400">No favorites yet or none match your filters.</li>
              )}
            </ul>
          </>
        )}

        {activeTab === "Genres" && (
          <>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-neutral-400">By Genre</h2>
            <nav className="mb-3 flex flex-wrap gap-2">
              {["All", ...visibleGenres].map((g) => (
                <button
                  key={`genre-tab-${g}`}
                  onClick={() => setGenresTabFilter(g)}
                  className={`rounded-md border px-2 py-1 text-xs ${
                    genresTabFilter === g
                      ? "border-blue-500 bg-blue-600 text-white"
                      : "border-neutral-700 bg-neutral-800 text-neutral-300 hover:bg-neutral-700"
                  }`}
                >
                  {g}
                </button>
              ))}
            </nav>
            {(() => {
              const groups =
                genresTabFilter === "All" ? tracksByGenre : tracksByGenre.filter(([gg]) => gg === genresTabFilter)
              if (groups.length === 0) {
                return <div className="p-6 text-center text-neutral-400">No tracks match your filters.</div>
              }
              return groups.map(([g, list]) => (
                <div key={g} className="mb-3">
                  <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-neutral-500">{g}</div>
                  <ul className="divide-y divide-neutral-800 overflow-hidden rounded-md border border-neutral-800">
                    {list.map((t) => {
                      const i = visibleTracks.findIndex((x) => x.id === t.id)
                      const active = i === currentVisibleIndex
                      const fav = favoriteIds.has(t.id)
                      return (
                        <li
                          key={t.id}
                          className={`flex items-center gap-3 p-3 ${active ? "bg-neutral-800" : "hover:bg-neutral-800"} cursor-pointer`}
                          onClick={() => selectTrack(i)}
                        >
                          <img
                            src={t.cover || "/placeholder.svg"}
                            alt="cover"
                            className="h-12 w-12 flex-none rounded object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-medium">{t.title}</div>
                            <div className="truncate text-sm text-neutral-400">
                              {t.artist} • {t.album}
                            </div>
                          </div>
                          {isRecentlyPlayed(t.id) && (
                            <span className="rounded bg-emerald-600/20 px-2 py-1 text-xs text-emerald-300">
                              Recently Played
                            </span>
                          )}
                          <button
                            className="rounded border border-neutral-700 bg-neutral-800 px-2 py-1 text-xs text-neutral-300 hover:bg-neutral-700"
                            onClick={(e) => {
                              e.stopPropagation()
                              removeTrack(t.id)
                            }}
                            title="Remove from playlist"
                          >
                            Remove
                          </button>
                          <button
                            className={`rounded border px-2 py-1 text-xs ${fav ? "border-red-400 bg-red-500/20 text-red-300" : "border-neutral-700 bg-neutral-800 text-neutral-300 hover:bg-neutral-700"}`}
                            onClick={(e) => {
                              e.stopPropagation()
                              toggleFavorite(t.id)
                            }}
                            title={fav ? "Remove from Favorites" : "Add to Favorites"}
                          >
                            {fav ? "♥" : "♡"}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))
            })()}
          </>
        )}

        {activeTab === "Recent" && (
          <>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-neutral-400">Recently Played</h2>
            <ul className="divide-y divide-neutral-800 overflow-hidden rounded-md border border-neutral-800">
              {visibleTracks
                .filter((t) => isRecentlyPlayed(t.id))
                .map((t) => {
                  const i = visibleTracks.findIndex((x) => x.id === t.id)
                  const active = i === currentVisibleIndex
                  const fav = favoriteIds.has(t.id)
                  return (
                    <li
                      key={`recent-${t.id}`}
                      className={`flex items-center gap-3 p-3 ${active ? "bg-neutral-800" : "hover:bg-neutral-800"} cursor-pointer`}
                      onClick={() => selectTrack(i)}
                    >
                      <img
                        src={t.cover || "/placeholder.svg"}
                        alt="cover"
                        className="h-12 w-12 flex-none rounded object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{t.title}</div>
                        <div className="truncate text-sm text-neutral-400">
                          {t.artist} • {t.album}
                        </div>
                      </div>
                      <span className="rounded bg-emerald-600/20 px-2 py-1 text-xs text-emerald-300">
                        Recently Played
                      </span>
                      <button
                        className="rounded border border-neutral-700 bg-neutral-800 px-2 py-1 text-xs text-neutral-300 hover:bg-neutral-700"
                        onClick={(e) => {
                          e.stopPropagation()
                          removeTrack(t.id)
                        }}
                        title="Remove from playlist"
                      >
                        Remove
                      </button>
                      <button
                        className={`rounded border px-2 py-1 text-xs ${fav ? "border-red-400 bg-red-500/20 text-red-300" : "border-neutral-700 bg-neutral-800 text-neutral-300 hover:bg-neutral-700"}`}
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleFavorite(t.id)
                        }}
                        title={fav ? "Remove from Favorites" : "Add to Favorites"}
                      >
                        {fav ? "♥" : "♡"}
                      </button>
                    </li>
                  )
                })}
              {visibleTracks.filter((t) => isRecentlyPlayed(t.id)).length === 0 && (
                <li className="p-6 text-center text-neutral-400">No recently played tracks in the last 2 hours.</li>
              )}
            </ul>
          </>
        )}

        {activeTab === "Local" && (
          <>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-neutral-400">Local Files</h2>
            <ul className="divide-y divide-neutral-800 overflow-hidden rounded-md border border-neutral-800">
              {visibleTracks
                .filter((t) => t.genre === "Local")
                .map((t) => {
                  const i = visibleTracks.findIndex((x) => x.id === t.id)
                  const active = i === currentVisibleIndex
                  const fav = favoriteIds.has(t.id)
                  return (
                    <li
                      key={`local-${t.id}`}
                      className={`flex items-center gap-3 p-3 ${active ? "bg-neutral-800" : "hover:bg-neutral-800"} cursor-pointer`}
                      onClick={() => selectTrack(i)}
                    >
                      <img
                        src={t.cover || "/placeholder.svg"}
                        alt="cover"
                        className="h-12 w-12 flex-none rounded object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{t.title}</div>
                        <div className="truncate text-sm text-neutral-400">
                          {t.artist} • {t.album}
                        </div>
                      </div>
                      <button
                        className="rounded border border-neutral-700 bg-neutral-800 px-2 py-1 text-xs text-neutral-300 hover:bg-neutral-700"
                        onClick={(e) => {
                          e.stopPropagation()
                          removeTrack(t.id)
                        }}
                        title="Remove from playlist"
                      >
                        Remove
                      </button>
                      <button
                        className={`rounded border px-2 py-1 text-xs ${fav ? "border-red-400 bg-red-500/20 text-red-300" : "border-neutral-700 bg-neutral-800 text-neutral-300 hover:bg-neutral-700"}`}
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleFavorite(t.id)
                        }}
                        title={fav ? "Remove from Favorites" : "Add to Favorites"}
                      >
                        {fav ? "♥" : "♡"}
                      </button>
                    </li>
                  )
                })}
              {visibleTracks.filter((t) => t.genre === "Local").length === 0 && (
                <li className="p-6 text-center text-neutral-400">No local tracks found.</li>
              )}
            </ul>
          </>
        )}
      </section>
    </div>
  )
}
