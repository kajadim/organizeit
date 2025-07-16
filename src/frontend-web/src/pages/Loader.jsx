import React from "react";
import "../App.css";

export default function Loader({ text = "Loading..." }) {
  return (
    <div className="loader-center">
      <div className="loader-spinner" />
      <span style={{ marginTop: 16, color: "#2331ec", fontWeight: 500 }}>{text}</span>
    </div>
  );
}