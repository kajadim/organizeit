import { useEffect, useState } from "react";

export default function EditTicketTypeModal({
  open,
  onClose,
  onSave,           // async ({ id, type, quantity }) => void
  ticket,          // { id/_id, type, sold, quantity }
  eventName
}) {
  const [type, setType] = useState(ticket?.type ?? "");
  // držimo quantity kao string da bismo mogli da prikažemo prazno polje bez browser validacije
  const [quantity, setQuantity] = useState(
    ticket?.quantity === 0 || ticket?.quantity ? String(ticket.quantity) : ""
  );

  const [typeErr, setTypeErr] = useState("");
  const [qtyErr, setQtyErr] = useState("");
  const [saving, setSaving] = useState(false);

  const sold = Number(ticket?.sold ?? 0);
  const minAllowed = sold; // dozvoljeno je JEDNAKO prodatim

  useEffect(() => {
    if (open) {
      setType(ticket?.type ?? "");
      setQuantity(
        ticket?.quantity === 0 || ticket?.quantity ? String(ticket.quantity) : ""
      );
      setTypeErr("");
      setQtyErr("");
      setSaving(false);
    }
  }, [open, ticket]);

  if (!open) return null;

  function validate() {
    let ok = true;
    setTypeErr("");
    setQtyErr("");

    if (!type.trim()) {
      setTypeErr("Type is required.");
      ok = false;
    }

    if (quantity === "" || quantity === null) {
      setQtyErr("Quantity is required.");
      ok = false;
    } else {
      const q = Number(quantity);
      if (!Number.isFinite(q) || !Number.isInteger(q)) {
        setQtyErr("Quantity must be an integer.");
        ok = false;
      } else if (q < minAllowed) {
        setQtyErr(`Quantity must be at least ${minAllowed} (already sold: ${sold}).`);
        ok = false;
      }
    }
    return ok;
  }

  async function handleSubmit(e) {
    e.preventDefault(); // blokiramo default submit
    if (!validate()) return;

    try {
      setSaving(true);
      await onSave({
        id: ticket?.id || ticket?._id,
        type: type.trim(),
        quantity: Number(quantity),
      });
      onClose?.();
    } catch (e) {
      // server poruka (npr. 400) ide ispod quantity polja
      setQtyErr(e?.message || "Failed to save changes.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal-card">
        <div className="modal-header">
          <div className="modal-title">
            Edit ticket type
            {eventName && (
              <div style={{ fontSize: "0.9rem", color: "#555", marginTop: 2 }}>
                for event: <strong>{eventName}</strong>
              </div>
            )}
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {/* noValidate gasi browserovu ugrađenu validaciju i njene alert/tooltip poruke */}
        <form noValidate onSubmit={handleSubmit} className="modal-body">
          <label className="modal-label">
            Type
            <input
              className="modal-input"
              value={type}
              onChange={(e) => { setType(e.target.value); setTypeErr(""); }}
              placeholder="e.g. Standard / VIP"
            />
            {typeErr && (
              <div style={{ fontSize: ".9rem", color: "#a80e0e", marginTop: 4 }}>
                {typeErr}
              </div>
            )}
          </label>

          <label className="modal-label">
            Quantity
            <input
              className="modal-input"
              type="number"
              inputMode="numeric"
              // zadržavamo 'min' radi konzistentnosti, ali zbog noValidate neće izbacivati browser poruku
              min={minAllowed}
              step="1"
              value={quantity}
              onChange={(e) => { setQuantity(e.target.value); setQtyErr(""); }}
              placeholder={`≥ ${minAllowed}`}
            />
            <div style={{ fontSize: ".9rem", color: "#555", marginTop: 4 }}>
              Minimum allowed: <strong>{minAllowed}</strong> (already sold: {sold})
            </div>
            {qtyErr && (
              <div style={{ fontSize: ".9rem", color: "#a80e0e", marginTop: 4 }}>
                {qtyErr}
              </div>
            )}
          </label>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
