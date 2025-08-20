import { useMap } from "react-leaflet";
import { useEffect } from "react";

export function MapAutoCenter({ coords }) {
  const map = useMap();

  useEffect(() => {
    if (coords) {
      map.setView([coords.lat, coords.lng], map.getZoom(), { animate: true });
    }
  }, [coords, map]);

  return null;
}