import { useState, useRef, useEffect } from "react";

async function fetchLocations(query, signal) {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
    query
  )}&format=json&addressdetails=1`;
  const res = await fetch(url, {
    headers: { "Accept-Language": "en" },
    signal,
  });
  if (!res.ok) throw new Error("API error");
  return res.json();
}

export default function LocationSearchBar({ value, setValue, onSelect }) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(-1);

  const containerRef = useRef(null);
  const debounceRef = useRef(null);
  const abortRef = useRef(null);
  const listIdRef = useRef(`loc-list-${Math.random().toString(36).slice(2)}`);
  const DEBOUNCE_MS = 500;

  useEffect(() => {
    const onDocClick = (e) => {
      if (!containerRef.current) return;
      if (!containerRef.current.contains(e.target)) {
        setOpen(false);
        setHighlightIndex(-1);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  const startSearch = (q) => {
    if (abortRef.current) abortRef.current.abort();
    const ac = new AbortController();
    abortRef.current = ac;

    setLoading(true);
    fetchLocations(q, ac.signal)
      .then((data) => {
        setResults(data);
        setErr(data.length === 0 ? "No locations found." : "");
        setOpen(true);
        setHighlightIndex(data.length ? 0 : -1);
      })
      .catch((e) => {
        if (e.name === "AbortError") return;
        setErr("Search problem. Try again later.");
        setResults([]);
        setOpen(false);
        setHighlightIndex(-1);
      })
      .finally(() => setLoading(false));
  };

  const handleChange = (e) => {
    const q = e.target.value;
    setValue(q);
    setErr("");
    setResults([]);
    setOpen(false);
    setHighlightIndex(-1);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (q.trim().length < 3) {
      if (abortRef.current) abortRef.current.abort();
      setLoading(false);
      return;
    }

    debounceRef.current = setTimeout(() => startSearch(q.trim()), DEBOUNCE_MS);
  };

  const handleSelect = (loc) => {
    setValue(loc.display_name);
    setResults([]);
    setErr("");
    setOpen(false);
    setHighlightIndex(-1);
    onSelect?.(loc);
  };

  const onKeyDown = (e) => {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      if (results.length) setOpen(true);
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      if (open && highlightIndex >= 0 && results[highlightIndex]) {
        e.preventDefault();
        handleSelect(results[highlightIndex]);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
      setHighlightIndex(-1);
    }
  };

  return (
    <div
      ref={containerRef}
      className="location-search-bar"
      style={{ position: "relative" }}
    >
      <input
        type="text"
        placeholder="Search location (e.g., Belgrade, Kragujevac)…"
        value={value}
        onChange={handleChange}
        onKeyDown={onKeyDown}
        autoComplete="off"
        aria-autocomplete="list"
        role="combobox"
        aria-expanded={open}
        aria-controls={listIdRef.current}
        aria-activedescendant={
          open && highlightIndex >= 0 && results[highlightIndex]
            ? `${listIdRef.current}-opt-${results[highlightIndex].place_id}`
            : undefined
        }
        style={{ width: "100%", padding: 8, fontSize: 16 }}
      />

      {loading && <div style={{ fontSize: 13, color: "#888" }}>Searching…</div>}
      {err && <div style={{ fontSize: 13, color: "#c00" }}>{err}</div>}

      {open && results.length > 0 && (
        <div
          id={listIdRef.current}
          role="listbox"
          className="search-results-dropdown"
        >
          {results.map((loc, i) => {
            const active = i === highlightIndex;
            return (
              <div
                key={loc.place_id}
                id={`${listIdRef.current}-opt-${loc.place_id}`}
                role="option"
                aria-selected={active}
                className="search-result"
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(loc);
                }}
                onMouseEnter={() => setHighlightIndex(i)}
                style={{
                  background: active ? "#f0f4fa" : undefined,
                  fontWeight: active ? 600 : 500,
                }}
              >
                {loc.display_name}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}