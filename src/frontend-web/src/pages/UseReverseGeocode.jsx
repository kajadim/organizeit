import { useRef, useState } from "react";

export function useReverseGeocode() {
  const cache = useRef({});
  const [addresses, setAddresses] = useState({});

  const getAddress = async (lat, lng) => {
    const key = `${lat},${lng}`;
    if (cache.current[key]) return cache.current[key];

    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;
    try {
      const resp = await fetch(url);
      const data = await resp.json();
      const addr = data.display_name || `${lat},${lng}`;
      cache.current[key] = addr;
      setAddresses(a => ({ ...a, [key]: addr }));
      return addr;
    } catch {
      cache.current[key] = `${lat},${lng}`;
      setAddresses(a => ({ ...a, [key]: `${lat},${lng}` }));
      return `${lat},${lng}`;
    }
  };

  return { getAddress, addresses };
}