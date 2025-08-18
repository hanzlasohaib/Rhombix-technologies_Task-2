# Music Player Application

This is a simple music player application built with React and Vite. It allows users to play, pause, skip, and manage their music tracks. The application also supports adding local audio files and folders to the playlist.

![Music Player App Preview](https://img.shields.io/badge/React-19.1.0-blue?style=for-the-badge&logo=react)
![Vite](https://img.shields.io/badge/Vite-7.0.4-purple?style=for-the-badge&logo=vite)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.1.11-38B2AC?style=for-the-badge&logo=tailwind-css)

## For Demo, you may visit:
https://rhombix-technologies-task-2.vercel.app/

## Features

### 🎨 **Core Functionality**

- **Play/Pause/Skip:** Basic music playback controls.
- **Volume Control:** Adjust the playback volume.
- **Playback Speed Control:** Change the speed of the audio playback.
- **Seek Bar:** Navigate through the track.
- **Search and Filter:** Search for tracks by title, artist, or album, and filter by genre.
- **Repeat Mode:** Repeat the current track.
- **Shuffle Mode:** Play tracks in a random order. (Note: Repeat and Shuffle cannot be active simultaneously).
- **Add Local Files/Folders:** Import audio files or entire folders from your local device.
- **Favorites:** Mark tracks as favorites for easy access.
- **Recently Played:** View a list of recently played tracks.
- **Dynamic Playlist:** Add and remove tracks from the playlist.

## Tech Stack

- **React:** A JavaScript library for building user interfaces.
- **Vite:** A fast build tool that provides a lightning-fast development experience.
- **Tailwind CSS:** A utility-first CSS framework for rapidly building custom designs.
- **ESLint:** A pluggable linting utility for JavaScript and JSX.

## 🚀 Getting Started

Follow these instructions to set up and run the application locally.

### Prerequisites

Make sure you have Node.js installed on your machine.

### Installation

1. Clone the repository:
   ```bash
   git clone <repository_url>
   cd "Music Player"
   ```
2. Install the dependencies:
   ```bash
   npm install
   ```

### Running the Application

To start the development server:

```bash
npm run dev
```

The application will be accessible at `http://localhost:5173/` (or another port if 5173 is in use).

### Building for Production

To build the application for production:

```bash
npm run build
```

The production-ready files will be generated in the `dist/` directory.

## Usage

- Use the search bar to find tracks.
- Use the genre dropdown to filter tracks.
- Click on a track in the playlist to play it.
- Use the control buttons (Play, Pause, Prev, Next, Skip) to manage playback.
- Adjust volume and playback speed using the respective controls.
- Click the "Repeat" or "Shuffle" buttons to toggle these modes. Remember, only one can be active at a time.
- Use "Add Files" or "Sync Folder" to import your local audio files.
- Click the heart icon to add/remove tracks from favorites.
- Navigate through tabs (All, Favorites, Genres, Recent, Local) to view different track lists.
