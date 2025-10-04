import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

const app = express();

// Configure CORS: allow specific frontend origin if provided, otherwise allow all in dev
if (process.env.FRONTEND_ORIGIN) {
  app.use(cors({ origin: process.env.FRONTEND_ORIGIN }));
} else {
  app.use(cors());
}

app.use(express.json());

const PORT = process.env.PORT || 4000;
const ORS_KEY = process.env.ORS_API_KEY;

// Root route
app.get("/", (req, res) => {
  res.send("🌿 EcoRoute Backend with OpenRouteService running");
});

// Normalize transport mode from UI to ORS profile
function normalizeMode(mode) {
  switch (mode) {
    case "driving":
    case "driving-car":
      return "driving-car";
    case "cycling":
    case "cycling-regular":
      return "cycling-regular";
    case "walking":
    case "foot-walking":
      return "foot-walking";
    default:
      return "driving-car";
  }
}

// Route API
// Example GET: /api/route?start=77.5946,12.9716&end=77.6245,12.9352&mode=driving
app.get("/api/route", async (req, res) => {
  const { start, end } = req.query;
  const mode = normalizeMode(req.query.mode);

  if (!start || !end) return res.status(400).json({ error: "Missing coordinates" });

  try {
    // ORS requires coordinates as [lng, lat]
    const [startLng, startLat] = start.split(",").map(Number);
    const [endLng, endLat] = end.split(",").map(Number);

    const url = `https://api.openrouteservice.org/v2/directions/${mode}/geojson`;

    const response = await axios.post(
      url,
      { coordinates: [ [startLng, startLat], [endLng, endLat] ] },
      { headers: { Authorization: ORS_KEY, "Content-Type": "application/json" } }
    );

    const route = response.data.features?.[0];
    if (!route) throw new Error("No route found");

    const distanceKm = route.properties.summary.distance / 1000;

    // CO2 estimation
    const co2 = estimateCO2(distanceKm, mode);

    res.json({
      routes: [
        {
          distance: route.properties.summary.distance,
          duration: route.properties.summary.duration,
          geometry: route.geometry,
          co2,
        },
      ],
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Failed to fetch route from OpenRouteService" });
  }
});

// CO2 calculation
function estimateCO2(distanceKm, profile) {
  const labelMap = {
    "driving-car": "driving",
    "cycling-regular": "cycling",
    "foot-walking": "walking",
  };
  const rates = {
    driving: 0.192, // kg/km
    cycling: 0.012,
    walking: 0.005,
  };
  const label = labelMap[profile] || "driving";
  const kg = +(distanceKm * (rates[label] || rates.driving)).toFixed(2);
  return { kg, label: `${kg} kg` };
}

app.listen(PORT, () => console.log(`✅ Backend running on port ${PORT}`));
