import { useState, useRef } from "react";

async function fetchLocations(query) {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1`;
  const res = await fetch(url, {
    headers: { "Accept-Language": "en" }
  });
  if (!res.ok) throw new Error("API error");
  return await res.json();
}

export default function LocationSearchBar({ onSelect }) {
  const [input, setInput] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const timeoutRef = useRef(null);

  const handleChange = (e) => {
    const value = e.target.value;
    setInput(value);
    setErr("");
    setResults([]);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    if (value.length < 3) {
      setResults([]);
      setErr("");
      return;
    }

    timeoutRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await fetchLocations(value);
        setResults(data);
        setErr(data.length === 0 ? "No locations found." : "");
      } catch {
        setErr("Problem sa pretragom. Probaj kasnije.");
        setResults([]);
      }
      setLoading(false);
    }, 800);
  };

  const handleSelect = (loc) => {
    setInput(loc.display_name);
    setResults([]);
    setErr("");
    onSelect(loc);
  };

  return (
    <div className="location-search-bar">
      <input
        type="text"
        placeholder="Search location (e. g. Beograd, Kragujevac)..."
        value={input}
        onChange={handleChange}
        style={{ width: "100%", padding: 8, fontSize: 16 }}
        autoComplete="off"
      />
      {loading && <div style={{ fontSize: 13, color: "#888" }}>Pretraga...</div>}
      {err && <div style={{ fontSize: 13, color: "#c00" }}>{err}</div>}
      {results.length > 0 && (
        <div className="search-results-dropdown" style={{
          background: "#fff", border: "1px solid #ccc", borderRadius: 7,
          marginTop: 2, maxHeight: 160, overflowY: "auto", zIndex: 10, position: "absolute", width: "100%"
        }}>
          {results.map(loc => (
            <div
              key={loc.place_id}
              onClick={() => handleSelect(loc)}
              style={{ padding: "8px 10px", cursor: "pointer", borderBottom: "1px solid #eee" }}
            >
              <span style={{ fontWeight: 500 }}>{loc.display_name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}