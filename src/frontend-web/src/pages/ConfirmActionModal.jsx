// src/components/common/ConfirmActionModal.jsx
import React, { useEffect } from "react";
import ReactDOM from "react-dom";

export default function ConfirmActionModal({
  open,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  onConfirm,
  onCancel,
  loading = false,
  variant = "danger", // "danger" | "primary"
  closeOnBackdrop = true,
}) {

  useEffect(() => {
    if (!open) return;               
    const onKey = (e) => e.key === "Escape" && onCancel?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);   

  if (!open) return null; 

  const body = (
    <div
      className="camodal-backdrop"
      onClick={(e) => {
        if (closeOnBackdrop && e.target.classList.contains("camodal-backdrop")) {
          onCancel?.();
        }
      }}
    >
      <div
        className="camodal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="camodal-title"
        aria-describedby="camodal-desc"
      >
        <div id="camodal-title" className="camodal-title">
          {title}
        </div>
        <div id="camodal-desc" className="camodal-body">
          {message}
        </div>
        <div className="camodal-actions">
          <button
            className="camodal-btn camodal-btn-secondary"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelText}
          </button>
          <button
            className={`camodal-btn ${variant === "danger" ? "camodal-btn-danger" : "camodal-btn-primary"}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Please wait..." : confirmText}
          </button>
        </div>
      </div>

      {/* CSS UGRAĐEN U ISTI FAJL */}
      <style>{`
        .camodal-backdrop {
          position: fixed; inset: 0;
          background: rgba(0,0,0,.35);
          display: flex; align-items: center; justify-content: center;
          z-index: 1000;
        }
        .camodal-card {
          background: #fff;
          border-radius: 14px;
          padding: 20px;
          width: min(520px, 92vw);
          box-shadow: 0 10px 30px rgba(0,0,0,.15);
          animation: camodal-pop .12s ease-out;
        }
        @keyframes camodal-pop {
          from { transform: translateY(6px) scale(.98); opacity: .7; }
          to   { transform: translateY(0)   scale(1);   opacity: 1;  }
        }
        .camodal-title {
          font-weight: 800; font-size: 1.1rem; margin-bottom: 8px; color:#0f172a;
        }
        .camodal-body {
          color:#475569; margin-bottom: 16px; line-height: 1.45;
          white-space: pre-wrap;
        }
        .camodal-actions {
          display:flex; justify-content:flex-end; gap: 8px;
        }
        .camodal-btn {
          border-radius: 10px; padding: 10px 14px; font-weight: 700;
          border: 1px solid transparent; cursor: pointer;
        }
        .camodal-btn:disabled { opacity:.7; cursor:not-allowed; }
        .camodal-btn-secondary {
          background:#f3f4f6; border-color:#e5e7eb; color:#111827;
        }
        .camodal-btn-primary {
          background:#2563eb; color:#fff;
        }
        .camodal-btn-danger {
          background:#dc2626; color:#fff;
        }
      `}</style>
    </div>
  );

  return ReactDOM.createPortal(body, document.body);
}
