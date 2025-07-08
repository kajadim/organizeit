import React, { useState, useMemo } from "react";
import "./AddResourceModal.css";

export default function AddResourceModal({ open, onClose, onAdd, resourceTypes, suppliers, eventId }) {
  
  const [type, setType] = useState("");
  const [description, setDescription] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [amount, setAmount] = useState("");
  const [location, setLocation] = useState("");
  const [timeFrom, setTimeFrom] = useState("");
  const [timeTo, setTimeTo] = useState("");
  const [subevent, setSubevent] = useState("");
  const [error, setError] = useState("");

  const filteredSuppliers = useMemo(() => {

    if (!type) return [];

    return suppliers.filter(s =>
      (s.resources || []).some(r =>
        r.type === type &&
        ((r.totalAmount ?? 0) - (r.reservations?.reduce((sum, rv) => sum + (rv.amount ?? 0), 0) ?? 0)) > 0
      )
    );
  }, [type, suppliers]);

  const descriptions = useMemo(() => {

    if (!type || !supplierId) return [];

    const sup = suppliers.find(s => (s.id || s._id) === supplierId);

    if (!sup) return [];

    const descSet = new Set();

    (sup.resources || []).forEach(r => {
        if (r.type === type) descSet.add(r.description);
    });

    return Array.from(descSet);
  }, [type, supplierId, suppliers]);
  
  const maxAmount = useMemo(() => {

    if (!type || !supplierId || !description) return 1;

    const sup = filteredSuppliers.find(s => (s.id || s._id) === supplierId);

    if (!sup) return 1;

    const res = (sup.resources || []).find(r => r.type === type && r.description === description);
    
    return res ? (res.totalAmount - (res.reservations?.reduce((sum, rv) => sum + (rv.amount ?? 0), 0) ?? 0)) : 1;
  }, [supplierId, type, description, filteredSuppliers]);

  const getResourceId = (type, supplierId, description) => {

    const supplier = suppliers.find(s => (s.id || s._id) === supplierId);

    if (!supplier) return null;

    const resource = (supplier.resources || []).find(r => r.type === type && r.description === description);

    return resource && (resource.id || resource._id);
  };

  if (!open) return null;

  const handleSubmit = (e) => {

    e.preventDefault();

    setError("");

    const resourceId = getResourceId(type, supplierId, description);

    if (!type) return setError("Select resource type.");
    if (!description) return setError("Select description.");
    if (!supplierId) return setError("Select supplier.");
    if (!amount || isNaN(amount) || Number(amount) < 1 || Number(amount) > maxAmount) return setError("Enter valid amount.");
    if (!location) return setError("Enter location.");
    if (!timeFrom || !timeTo) return setError("Select time from and to.");
    if (!resourceId) return setError("Can't find resource for this supplier, type and description!");

    onAdd({
      resourceId,
      description,
      amount: Number(amount),
      eventId,
      location,
      timeFrom,
      timeTo,
      subevent,
    });

    setType("");
    setDescription("");
    setSupplierId("");
    setAmount("");
    setLocation("");
    setTimeFrom("");
    setTimeTo("");
    setSubevent("");
  };

  return (
    <div className="modal-bg">

      <div className="modal">

        <h3>Add new resource</h3>
        <div style={{fontSize: "1.06rem", marginBottom: 7, color: "#444"}}>
          Enter the information about the new resource for the event
        </div>

        <form onSubmit={handleSubmit}>

          <label>Resource type</label>
          <select value={type} onChange={e => { setType(e.target.value); setSupplierId(""); setDescription(""); setAmount(""); }}>
            <option value="">Resource type</option>
            {resourceTypes.map(rt => <option key={rt} value={rt}>{rt}</option>)}
          </select>

          <label>Supplier (with total available shown)</label>
          <select
            value={supplierId}
            onChange={e => { setSupplierId(e.target.value); setDescription(""); setAmount(""); }}
            disabled={!type}
          >
            <option value="">Select supplier</option>
            {filteredSuppliers.map(s => {

            const resources = (s.resources || []).filter(r => r.type === type);
            const available = resources.reduce((sum, r) => sum + ((r.totalAmount ?? 0) - (r.reservations?.reduce((s, rv) => s + (rv.amount ?? 0), 0) ?? 0)), 0);
            
            return (
                <option key={s.id || s._id} value={s.id || s._id}>
                {s.name} ({available} available)
                </option>
            );
            })}
          </select>

          <label>Description (with total available shown)</label>
          <select
            value={description}
            onChange={e => setDescription(e.target.value)}
            disabled={!supplierId}
          >
            <option value="">Select description</option>
            {descriptions.map(desc => {

                const sup = suppliers.find(s => (s.id || s._id) === supplierId);
                const res = (sup.resources || []).find(r => r.type === type && r.description === desc);
                const available = res ? (res.totalAmount - (res.reservations?.reduce((sum, rv) => sum + (rv.amount ?? 0), 0) ?? 0)) : 0;
                
                return (
                <option key={desc} value={desc}>
                    {desc} ({available} available)
                </option>
                );
            })}
          </select>

          <label>Amount</label>
          <input
            type="number"
            min="1"
            max={maxAmount}
            value={amount}
            disabled={!description}
            onChange={e => setAmount(e.target.value)}
            placeholder={`Amount (max ${maxAmount})`}
          />

          <label>Select subevent</label>
          <input type="text" value={subevent} onChange={e => setSubevent(e.target.value)} placeholder="e.g. Main Stage" />

          <label>Location on the event</label>
          <input
            type="text"
            value={location}
            onChange={e => setLocation(e.target.value)}
            placeholder="Location on the event"
          />

          <div className="row">

            <div style={{flex:1}}>
              <label>Time from</label>
              <input type="time" value={timeFrom} onChange={e => setTimeFrom(e.target.value)} />
            </div>

            <div style={{flex:1}}>
              <label>Time to</label>
              <input type="time" value={timeTo} onChange={e => setTimeTo(e.target.value)} />
            </div>

          </div>

          {error && <div className="input-error" style={{margin: "7px 0 0 0"}}>{error}</div>}

          <div className="modal-actions">
            <button type="button" onClick={onClose}>Cancel</button>
            <button type="submit">Add new resource</button>
          </div>

        </form>

      </div>
      
    </div>
  );
}