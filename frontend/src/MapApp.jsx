import React, { useRef, useEffect, useState } from "react";
import L from "leaflet";
import axios from "axios";
import "leaflet/dist/leaflet.css";

// Use CSS-based markers to avoid asset issues across bundlers
const startIcon = L.divIcon({ className: "marker marker-start", iconSize: [18, 18], iconAnchor: [9, 9] });
const endIcon = L.divIcon({ className: "marker marker-end", iconSize: [18, 18], iconAnchor: [9, 9] });

const API_URL = import.meta.env.VITE_BACKEND_URL || "";

export default function MapApp() {
  const mapContainer = useRef(null);
  const mapRef = useRef(null);
  const routeLayerRef = useRef(null);
  const startMarkerRef = useRef(null);
  const endMarkerRef = useRef(null);

  const [mode, setMode] = useState("driving");
  const [routeInfo, setRouteInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [picking, setPicking] = useState(null); // 'start' | 'end' | null
  const pickingRef = useRef(null);
  const [startCoord, setStartCoord] = useState(null); // { lat, lng }
  const [endCoord, setEndCoord] = useState(null);

  // keep ref in sync so click handler sees the latest value
  useEffect(() => {
    pickingRef.current = picking;
  }, [picking]);

  useEffect(() => {
    if (mapRef.current) return;
    const map = L.map(mapContainer.current, {
      center: [12.9716, 77.5946], // lat, lng (Bengaluru)
      zoom: 12,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    map.on("click", (e) => {
      const currentPicking = pickingRef.current;
      if (!currentPicking) return;
      const { lat, lng } = e.latlng;
      if (currentPicking === "start") {
        setStartCoord({ lat, lng });
        placeMarker("start", { lat, lng });
      } else if (currentPicking === "end") {
        setEndCoord({ lat, lng });
        placeMarker("end", { lat, lng });
      }
      setPicking(null);
    });

    mapRef.current = map;
  }, []);

  const placeMarker = (type, { lat, lng }) => {
    const map = mapRef.current;
    const icon = type === "start" ? startIcon : endIcon;
    const marker = L.marker([lat, lng], { icon });
    if (type === "start") {
      if (startMarkerRef.current) map.removeLayer(startMarkerRef.current);
      startMarkerRef.current = marker.addTo(map).bindPopup("Start");
    } else {
      if (endMarkerRef.current) map.removeLayer(endMarkerRef.current);
      endMarkerRef.current = marker.addTo(map).bindPopup("Destination");
    }
  };

  const drawRoute = (geometry) => {
    const map = mapRef.current;
    // Remove previous route layer if present
    if (routeLayerRef.current) {
      map.removeLayer(routeLayerRef.current);
      routeLayerRef.current = null;
    }
    // GeoJSON geometry is in [lng, lat]; Leaflet handles it in L.geoJSON
    const layer = L.geoJSON({ type: "Feature", geometry, properties: {} }, {
      style: { color: "#00b300", weight: 6 },
    }).addTo(map);
    routeLayerRef.current = layer;
    if (layer.bringToFront) layer.bringToFront();

    const bounds = layer.getBounds();
    if (bounds.isValid()) {
      // expand bounds to include markers
      if (startMarkerRef.current) bounds.extend(startMarkerRef.current.getLatLng());
      if (endMarkerRef.current) bounds.extend(endMarkerRef.current.getLatLng());
      map.fitBounds(bounds, { padding: [60, 60] });
    }
  };

  const fitMarkers = () => {
    const map = mapRef.current;
    const group = L.featureGroup([
      ...(startMarkerRef.current ? [startMarkerRef.current] : []),
      ...(endMarkerRef.current ? [endMarkerRef.current] : []),
    ]);
    if (group.getLayers().length) map.fitBounds(group.getBounds(), { padding: [60, 60] });
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setStartCoord({ lat, lng });
        placeMarker("start", { lat, lng });
        fitMarkers();
      },
      (err) => {
        console.error(err);
        alert("Unable to fetch your location.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const canRoute = !!(startCoord && endCoord);

  const findRoute = async () => {
    if (!canRoute) return;
    setLoading(true);
    setRouteInfo(null);
    try {
      // Backend expects "lng,lat"
      const start = `${startCoord.lng},${startCoord.lat}`;
      const end = `${endCoord.lng},${endCoord.lat}`;
      const res = await axios.get(`${API_URL}/api/route?start=${start}&end=${end}&mode=${mode}`);
      const best = res.data.routes[0];
      setRouteInfo(best);
      drawRoute(best.geometry);
    } catch (err) {
      console.error(err);
      alert("Error fetching route. Check backend or network.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: "relative", height: "100%", width: "100%" }}>
      <div ref={mapContainer} style={{ height: "100%", width: "100%" }} />

      <div className="panel">
        <div className="row" style={{ alignItems: "center", justifyContent: "space-between" }}>
          <h3 style={{ margin: 0 }}>🌿 EcoRoute Explorer</h3>
          {picking && <span className="badge">Click on map to set {picking}</span>}
        </div>

        <div className="form-group">
          <label style={{ fontWeight: 600 }}>Source</label>
          <div className="row">
            <input type="text" readOnly value={startCoord ? `${startCoord.lat.toFixed(5)}, ${startCoord.lng.toFixed(5)}` : "Pick on map or use my location"} />
            <button className="small-btn secondary-btn" onClick={() => setPicking("start")}>
              Pick
            </button>
            <button className="small-btn" onClick={useMyLocation}>My loc</button>
          </div>
        </div>

        <div className="form-group">
          <label style={{ fontWeight: 600 }}>Destination</label>
          <div className="row">
            <input type="text" readOnly value={endCoord ? `${endCoord.lat.toFixed(5)}, ${endCoord.lng.toFixed(5)}` : "Pick on map"} />
            <button className="small-btn secondary-btn" onClick={() => setPicking("end")}>Pick</button>
          </div>
        </div>

        <div className="form-group">
          <label style={{ fontWeight: 600 }}>Mode of Travel</label>
          <select value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="driving">🚗 Driving</option>
            <option value="cycling">🚴‍♂ Cycling</option>
            <option value="walking">🚶‍♂ Walking</option>
          </select>
        </div>

        <button style={{ width: "100%" }} onClick={findRoute} disabled={!canRoute || loading}>
          {loading ? "Finding route..." : "Find Eco Route"}
        </button>

        {routeInfo && (
          <div className="info">
            <p style={{ margin: "8px 0" }}>🌍 Distance: {(routeInfo.distance / 1000).toFixed(2)} km</p>
            <p style={{ margin: "8px 0" }}>🕒 Duration: {(routeInfo.duration / 60).toFixed(1)} mins</p>
            <p style={{ margin: "8px 0" }}>💨 CO₂ Emission: {routeInfo.co2.kg.toFixed(2)} kg</p>
            <p style={{ color: "#009900", fontWeight: 600, margin: "8px 0" }}>✅ Most eco-friendly route</p>
          </div>
        )}
      </div>
    </div>
  );
}
