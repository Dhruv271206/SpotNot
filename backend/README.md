# EcoRoute Backend (OpenRouteService)

Express server that exposes a route API backed by OpenRouteService (ORS) and estimates CO₂ emissions. Used by the EcoRoute Explorer frontend.

## Environment
Copy `.env.example` to `.env` and set values:
- `PORT` (default 4000)
- `FRONTEND_ORIGIN` (for CORS in development, e.g. http://localhost:5173)
- `ORS_API_KEY` (get from https://openrouteservice.org/)

## Scripts
- `npm run dev` – start with nodemon
- `npm start` – start with node

## API
GET `/api/route`
Query params:
- `start` – "lng,lat"
- `end` – "lng,lat"
- `mode` – one of `driving`, `cycling`, `walking` (mapped internally to ORS profiles)

Response:
```
{
  "routes": [
    {
      "distance": Number, // meters
      "duration": Number, // seconds
      "geometry": { "type": "LineString", "coordinates": [...] },
      "co2": { "kg": Number, "label": "X.XX kg" }
    }
  ]
}
```

Notes:
- Coordinates are `[lng, lat]` (not `[lat, lng]`).
- For development with Vite, the frontend calls `/api/...` and Vite proxies to this backend.
