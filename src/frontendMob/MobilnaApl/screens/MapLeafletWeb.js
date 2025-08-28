// components/MapLeafletWeb.js
import React, { useMemo } from "react";
import { View, StyleSheet } from "react-native";
import { WebView } from "react-native-webview";

export default function MapLeafletWeb({
  latitude,
  longitude,
  zoneRadius = 0,
  name = "Event",
  location = "",
}) {
  const html = useMemo(() => {
    // Minimalni HTML sa Leaflet-om (CDN), marker + opciona zona
    const safeName = String(name).replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const safeLoc  = String(location).replace(/</g, "&lt;").replace(/>/g, "&gt;");

    return `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta
  name="viewport"
  content="width=device-width, initial-scale=1.0, maximum-scale=1, user-scalable=no"
/>
<link
  rel="stylesheet"
  href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
/>
<style>
  html, body, #map { height: 100%; margin: 0; padding: 0; }
  .leaflet-container { background: #e7e8ec; }
  .label {
    font-weight: 600;
  }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
  const lat = ${Number(latitude) || 0};
  const lng = ${Number(longitude) || 0};
  const radius = ${Number(zoneRadius) || 0};
  const name = ${JSON.stringify(safeName)};
  const loc = ${JSON.stringify(safeLoc)};

  // Inicijalizacija mape
  const map = L.map('map', {
    zoomControl: false,
    dragging: false,
    scrollWheelZoom: false,
    doubleClickZoom: false,
    boxZoom: false,
    keyboard: false,
    tap: false,
    touchZoom: false,
  }).setView([lat, lng], 16);

  // OSM tiles
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 15,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  // Marker
  const marker = L.marker([lat, lng]).addTo(map);
  if (name || loc) {
    marker.bindPopup('<span class="label">' + name + '</span><br/>' + loc);
  }

  // Zona ako postoji
  if (radius > 0) {
    L.circle([lat, lng], {
      radius: radius,
      color: '#5678ff',
      weight: 2,
      fillColor: '#564dfe',
      fillOpacity: 0.22
    }).addTo(map);
  }
</script>
</body>
</html>
    `.trim();
  }, [latitude, longitude, zoneRadius, name, location]);

  return (
    <View style={styles.container}>
      <WebView
        originWhitelist={["*"]}
        source={{ html }}
        javaScriptEnabled
        domStorageEnabled
        // Mapa je samo za prikaz (tap hvata overlay u parentu)
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    // 100%  širine; visina preko aspectRatio (umesto fiksnih piksela)
    width: "100%",
    aspectRatio: 16 / 9,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: "hidden",
    backgroundColor: "#e7e8ec",
  },
});
