import { useState, useEffect } from "react";

export default function AddTicketTypeModal({
  open,
  onClose,
  onAdd,
  defaultType = "",
  eventName
}) {
  const [type, setType] = useState(defaultType);
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (open) {
      setType(defaultType || "");
      setPrice("");
      setQuantity("");
      setErr("");
      setSubmitting(false);
    }
  }, [open, defaultType]);

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setErr("");

    const q = Number(quantity);
    const p = Number(price);
    if (!type.trim()) return setErr("Type is required.");
    if (!Number.isFinite(p) || p < 0) return setErr("Price must be 0 or positive number.");
    if (!Number.isInteger(q) || q <= 0) return setErr("Quantity must be a positive integer.");

    try {
      setSubmitting(true);
      await onAdd({ type: type.trim(), price: p, quantity: q });
      onClose?.();
    } catch (e) {
      setErr(e?.message || "Failed to add ticket type.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal-card">
        <div className="modal-header">
          <div className="modal-title">
            Add ticket type
            {eventName && (
              <div style={{ fontSize: "0.9rem", color: "#555", marginTop: 2 }}>
                for event: <strong>{eventName}</strong>
              </div>
            )}
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          {/* NEMA globalne poruke na vrhu */}

          <label className="modal-label">
            Type
            <input
              className="modal-input"
              value={type}
              onChange={(e) => setType(e.target.value)}
              placeholder="e.g. Standard / VIP"
            />
            {err.toLowerCase().includes("type") && (
              <div className="field-error">{err}</div>
            )}
          </label>

          <label className="modal-label">
            Price
            <input
              className="modal-input"
              type="number"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="e.g. 25"
            />
            {err.toLowerCase().includes("price") && (
              <div className="field-error">{err}</div>
            )}
          </label>

          <label className="modal-label">
            Quantity
            <input
              className="modal-input"
              type="number"
              step="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="e.g. 100"
            />
            {err.toLowerCase().includes("quantity") && (
              <div className="field-error">{err}</div>
            )}
          </label>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? "Adding..." : "Add"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
