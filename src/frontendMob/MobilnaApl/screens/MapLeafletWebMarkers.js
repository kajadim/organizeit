// components/MapLeafletWebMarkers.js
import React, { useMemo } from "react";
import { View, StyleSheet } from "react-native";
import { WebView } from "react-native-webview";

export default function MapLeafletWebMarkers({
  centerLat = 0,
  centerLng = 0,
  zoneRadius = 0,
  markers = [], // [{lat,lng,color,title,desc,id}]
}) {
  const html = useMemo(() => {
    const safeMarkers = markers.map(m => ({
      lat: Number(m.lat) || 0,
      lng: Number(m.lng) || 0,
      color: String(m.color || "#5678ff"),
      title: String(m.title || "").replace(/</g,"&lt;").replace(/>/g,"&gt;"),
      desc: String(m.desc || "").replace(/</g,"&lt;").replace(/>/g,"&gt;"),
    }));
    return `
<!DOCTYPE html><html><head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no"/>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>
  html,body,#map{height:100%;margin:0;padding:0}
  .leaflet-container{background:#e7e8ec}
  .pin{width:18px;height:18px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 4px rgba(0,0,0,.25)}
  .popup-title{font-weight:700;margin-bottom:4px}
  .popup-desc{font-size:12px;color:#555;max-width:220px}
</style>
</head><body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
  const center = [${Number(centerLat)||0}, ${Number(centerLng)||0}];
  const radius = ${Number(zoneRadius)||0};
  const markers = ${JSON.stringify(safeMarkers)};

  const map = L.map('map', {
    zoomControl:false, dragging:false, scrollWheelZoom:false,
    doubleClickZoom:false, boxZoom:false, keyboard:false, tap:false, touchZoom:false
  }).setView(center, 15);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:15}).addTo(map);

  const bounds = [];
  if (center[0] && center[1]) bounds.push(center);

  if (radius > 0) {
    const circle = L.circle(center, {
      radius: radius, color:'#5678ff', weight:2, fillColor:'#564dfe', fillOpacity:0.14
    }).addTo(map);
    bounds.push(center);
  }

  markers.forEach(m => {
    const icon = L.divIcon({
      className: '',
      html: '<div class="pin" style="background:'+m.color+'"></div>',
      iconSize: [18,18],
      iconAnchor: [9,9],
    });
    const mk = L.marker([m.lat, m.lng], { icon }).addTo(map);
    const html = '<div class="popup"><div class="popup-title">'+m.title+'</div><div class="popup-desc">'+m.desc+'</div></div>';
    mk.bindPopup(html);
    bounds.push([m.lat, m.lng]);
  });

  if (bounds.length >= 2) {
    map.fitBounds(bounds, {padding:[20,20]});
  } else if (bounds.length === 1) {
    map.setView(bounds[0], 16);
  }
</script>
</body></html>`.trim();
  }, [centerLat, centerLng, zoneRadius, markers]);

  return (
    <View style={styles.wrap}>
      <WebView
        originWhitelist={["*"]}
        source={{ html }}
        javaScriptEnabled
        domStorageEnabled
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    aspectRatio: 16/9, // responzivno umesto fiksne visine
    backgroundColor: "#e7e8ec",
  },
});
