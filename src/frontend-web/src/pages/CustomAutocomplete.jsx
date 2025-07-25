import React, { useState, useRef, useEffect } from "react";

export default function CustomAutocomplete({ value, onChange, options, placeholder }) {
  const [show, setShow] = useState(false);
  const [filtered, setFiltered] = useState([]);
  const [hovered, setHovered] = useState(-1);
  const ref = useRef();

  useEffect(() => {
    if (!show) setHovered(-1);
  }, [show]);

  function handleInputChange(e) {
    const val = e.target.value;
    onChange(val);
    if (val) {
      const results = options.filter(opt =>
        opt.toLowerCase().includes(val.toLowerCase())
      );
      setFiltered(results);
      setShow(true);
    } else {
      setFiltered([]);
      setShow(false);
    }
  }

  function handleSelect(val) {
    onChange(val);
    setShow(false);
    setHovered(-1);
    ref.current.blur();
  }

  function handleKeyDown(e) {
    if (!show) return;
    if (e.key === "ArrowDown") setHovered(h => Math.min(h + 1, filtered.length - 1));
    if (e.key === "ArrowUp") setHovered(h => Math.max(h - 1, 0));
    if (e.key === "Enter" && hovered >= 0) handleSelect(filtered[hovered]);
    if (e.key === "Escape") setShow(false);
  }

  return (
    <div style={{ position: "relative" }}>
      <input
        type="text"
        value={value}
        onChange={handleInputChange}
        onFocus={() => value && setShow(true)}
        onBlur={() => setTimeout(() => setShow(false), 120)}
        ref={ref}
        placeholder={placeholder}
        onKeyDown={handleKeyDown}
        autoComplete="off"
        style={{
          borderRadius: 5, border: "1px solid #ccc", padding: "8px 10px", fontSize: 16
        }}
      />
      {show && filtered.length > 0 && (
        <div
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            right: 0,
            background: "#fff",
            border: "1px solid #e3e3e3",
            borderRadius: 5,
            boxShadow: "0 6px 24px 0 rgba(0,0,0,.12)",
            zIndex: 99,
            maxHeight: 200,
            overflowY: "auto"
          }}
        >
          {filtered.map((f, idx) => (
            <div
              key={f}
              style={{
                padding: "10px 14px",
                background: idx === hovered ? "#f2f4fc" : "#fff",
                cursor: "pointer",
                fontWeight: idx === hovered ? "bold" : "normal",
                fontSize: 16,
                borderBottom: "1px solid #f4f4f4"
              }}
              onMouseDown={() => handleSelect(f)}
              onMouseEnter={() => setHovered(idx)}
            >
              {f}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}