// Sample track data for the music player. Uses freely accessible demo MP3s.
// Replace or augment these with your own files under `public/` if desired.

export const tracks = [
  {
    id: 'sh1',
    title: 'SoundHelix Song 1',
    artist: 'SoundHelix',
    album: 'Demo Collection',
    genre: 'Electronic',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    cover: 'https://picsum.photos/seed/sh1/300/300',
  },
  {
    id: 'sh2',
    title: 'SoundHelix Song 2',
    artist: 'SoundHelix',
    album: 'Demo Collection',
    genre: 'Electronic',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    cover: 'https://picsum.photos/seed/sh2/300/300',
  },
  {
    id: 'sh3',
    title: 'SoundHelix Song 3',
    artist: 'SoundHelix',
    album: 'Demo Collection',
    genre: 'Rock',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
    cover: 'https://picsum.photos/seed/sh3/300/300',
  },
  {
    id: 'sh4',
    title: 'SoundHelix Song 4',
    artist: 'SoundHelix',
    album: 'Demo Collection',
    genre: 'Pop',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
    cover: 'https://picsum.photos/seed/sh4/300/300',
  },
  {
    id: 'sh5',
    title: 'SoundHelix Song 5',
    artist: 'SoundHelix',
    album: 'Demo Collection',
    genre: 'Jazz',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
    cover: 'https://picsum.photos/seed/sh5/300/300',
  },
  {
    id: 'sh6',
    title: 'SoundHelix Song 6',
    artist: 'SoundHelix',
    album: 'Demo Collection',
    genre: 'Classical',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
    cover: 'https://picsum.photos/seed/sh6/300/300',
  },
  {
    id: 'sh7',
    title: 'SoundHelix Song 7',
    artist: 'SoundHelix',
    album: 'Demo Collection',
    genre: 'Hip-Hop',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
    cover: 'https://picsum.photos/seed/sh7/300/300',
  },
  {
    id: 'sh8',
    title: 'SoundHelix Song 8',
    artist: 'SoundHelix',
    album: 'Demo Collection',
    genre: 'Rock',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
    cover: 'https://picsum.photos/seed/sh8/300/300',
  },
]

export const genres = Array.from(new Set(tracks.map((t) => t.genre))).sort()


