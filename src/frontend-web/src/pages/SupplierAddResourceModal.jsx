import React, { useState } from "react";
import api from "../api";

export default function SupplierAddResourceModal({ open, onClose, onAdd, resourceTypes = [] }) {

  const [type, setType] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");

  if (!open) return null;

  const handleSubmit = (e) => {

    e.preventDefault();

    setError("");

    if (!type) return setError("Resource type is required.");

    if (!amount || isNaN(amount) || Number(amount) < 1) return setError("Enter a valid amount.");

    api.post("/resource", { type, description, totalAmount: Number(amount) })
      .then(() => {
        setType("");
        setDescription("");
        setAmount("");
        onAdd();
        onClose();
      });

  };

  return (

    <div className="modal-bg">

      <div className="modal">

        <h3>Add Resource</h3>

        <form onSubmit={handleSubmit}>

          <label>Resource type</label>
          <input
            type="text"
            value={type}
            onChange={e => setType(e.target.value)}
            placeholder="e.g. Chairs"
            list="resource-type-list"
            autoComplete="off"
          />
          <datalist id="resource-type-list">
            {resourceTypes.map(rt => (
              <option key={rt} value={rt} />
            ))}
          </datalist>

          <label>Description</label>
          <input
            type="text"
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="e.g. Garden chairs, sofa chairs..."
          />

          <label>Total amount</label>
          <input
            type="number"
            min="1"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder="Amount"
          />

          {error && <div className="input-error" style={{ marginTop: 8 }}>{error}</div>}

          <div className="modal-actions">

            <button type="button" onClick={onClose}>Cancel</button>
            <button type="submit">Add</button>
            
          </div>

        </form>

      </div>

    </div>
  );
}