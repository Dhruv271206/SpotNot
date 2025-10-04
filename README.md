# SpotNot (EcoRoute Explorer)

Eco-friendly route explorer with CO₂ estimation. Frontend in React (Vite) using Leaflet + OpenStreetMap tiles; backend in Node/Express using OpenRouteService (ORS) for directions. Designed for simple local development with a dev proxy and .env-based configuration.

## Features
- Pick source and destination on the map (click-to-pick, geolocation for source)
- Travel modes: driving, cycling, walking (mapped to ORS profiles)
- Draws route on Leaflet map, fits view to markers and route
- Displays distance, duration, and estimated CO₂ emissions
- Clean, responsive UI overlay on full-screen map

## Tech Stack
- Frontend: React, Vite, Leaflet, Axios
- Backend: Node.js, Express, Axios, CORS, dotenv
- Directions API: OpenRouteService (ORS)

## Monorepo Structure
```
hack/
  backend/
    .env               # not committed; see .env.example
    .env.example
    package.json
    server.js
    README.md
  frontend/
    .env               # not committed; see .env.example
    .env.example
    package.json
    vite.config.js
    index.html
    src/
      App.jsx
      MapApp.jsx
      main.jsx
      index.css
  package-lock.json (root)
  .gitignore
  README.md (this file)
```

## Prerequisites
- Node.js 18+ and npm
- Git
- An ORS API key (free tier available)

## Setup (Windows PowerShell)
1) Backend: install deps, configure env
- Copy env example and edit values:
```powershell
Copy-Item .\backend\.env.example .\backend\.env
notepad .\backend\.env
```
Set:
- ORS_API_KEY=your_ors_api_key_here
- FRONTEND_ORIGIN=http://localhost:5173
- PORT=4000

- Install deps:
```powershell
npm --prefix .\backend install
```

2) Frontend: install deps, configure env
- Copy env example and edit values:
```powershell
Copy-Item .\frontend\.env.example .\frontend\.env
notepad .\frontend\.env
```
Optional:
- VITE_BACKEND_URL=http://localhost:4000 (omit in dev to use proxy)

- Install deps:
```powershell
npm --prefix .\frontend install
```

3) Run in development (two terminals)
- Terminal 1 (backend):
```powershell
npm --prefix .\backend run dev
```
- Terminal 2 (frontend):
```powershell
npm --prefix .\frontend run dev
```
Open http://localhost:5173 and pick Source/Destination, then click "Find Eco Route".

## Environment Variables
Backend (.env):
- ORS_API_KEY (required) – get from https://openrouteservice.org/dev
- FRONTEND_ORIGIN – dev CORS origin (http://localhost:5173)
- PORT – express port (default 4000)

Frontend (.env):
- VITE_BACKEND_URL – optional; when omitted, frontend calls relative /api and relies on Vite proxy in dev.

## How it works
- Frontend makes a GET request to `/api/route?start=lng,lat&end=lng,lat&mode=driving|cycling|walking`.
- Backend proxies to ORS Directions API, maps UI modes to ORS profiles, returns distance/duration/geometry + CO₂ estimate.
- Frontend draws route geometry on Leaflet and displays metrics.

## Notes
- Coordinates: UI picks lat,lng but backend expects and returns GeoJSON with lng,lat. Conversion is handled in the frontend when calling the API.
- The Vite dev server proxies `/api` to the backend (`frontend/vite.config.js`). For production, set `VITE_BACKEND_URL` and host backend separately.
- Do not commit .env files. Use .env.example templates.

## Troubleshooting
- Markers not visible: the app uses CSS-based markers that don’t require image assets; refresh the page (Ctrl+Shift+R). If still not visible, restart the frontend dev server.
- 500 on /api/route: ensure ORS_API_KEY is set and backend restarted.
- Port conflicts: if 5173 is in use, Vite will choose a new port; update FRONTEND_ORIGIN in backend if you intend to restrict CORS.

## Scripts Reference
- Backend: `npm run dev` (nodemon), `npm start`
- Frontend: `npm run dev`, `npm run build`, `npm run preview`
