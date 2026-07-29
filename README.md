# Roadmap Explorer

![License](https://img.shields.io/badge/license-MIT-blue.svg) ![Language](https://img.shields.io/badge/language-JavaScript-informational.svg) ![Last Commit](https://img.shields.io/github/last-commit/Alaashamel/-Roadmap-Explorer)


Interactive learning roadmaps for frontend, backend, MERN, DSA, and AI/ML.

## Features
- Interactive roadmap visualization (connected nodes + prerequisites)
- Search topics within a roadmap
- Track progress
- Save bookmarks
- Theme toggle (dark/light)

## Project structure
- `index.html` – Home
- `roadmap.html` – Interactive roadmap visualization
- `dashboard.html` – Progress & bookmarks
- `css/` – Styling
- `js/` – App logic
- `assets/` – Images/icons

## Run locally
This project is plain HTML/CSS/JS (no build required).

### Option A (quickest)
Open `index.html` in your browser.

### Option B (recommended)
Use any static server to avoid potential browser caching quirks.

Example (Python):
```bash
python -m http.server 5500
```
Then open: http://localhost:5500

## Deploy (GitHub Pages)
This repo is configured to deploy as a **plain static site**.

### Steps
1. Commit your changes.
2. Push to GitHub.
3. In your GitHub repo settings:
   - **Pages** → **Build and deployment** → Source: **Deploy from a branch**
   - Branch: **main**
   - Folder: **/ (root)**
4. Save.

After that, GitHub Pages will host your site.

## Notes
- All assets are referenced via relative paths, so root deployment works correctly.
- If you ever change to a `/docs` folder deployment, update the Pages “Folder” setting accordingly.

