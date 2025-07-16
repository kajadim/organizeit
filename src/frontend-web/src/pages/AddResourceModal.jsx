import React, { useState, useMemo } from "react";
import "./AddResourceModal.css";

export default function AddResourceModal({ open, onClose, onAdd, resourceTypes, suppliers, eventId, subevents = [], eventName, eventStartDate, eventEndDate, }) {
  const [type, setType] = useState("");
  const [description, setDescription] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [amount, setAmount] = useState("");
  const [location, setLocation] = useState("");
  const [timeFrom, setTimeFrom] = useState("");
  const [timeTo, setTimeTo] = useState("");
  const [subeventId, setSubeventId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [error, setError] = useState("");

  const selectedSubevent = subevents.find(
    s => s.id === subeventId || s._id === subeventId
  );

  const dateMin = selectedSubevent ? selectedSubevent.dateFrom : eventStartDate;
  
  const dateMax = selectedSubevent ? selectedSubevent.dateTo : eventEndDate;

  const filteredSuppliers = useMemo(() => {

    if (!type) return [];

    return suppliers.filter(s =>
      (s.resources || []).some(r => r.type === type && r.availableAmount > 0)
    );
  }, [type, suppliers]);

  const descriptions = useMemo(() => {
    
    if (!type || !supplierId) return [];

    const sup = suppliers.find(s => s.supplierId === supplierId);

    if (!sup) return [];

    const descSet = new Set();

    (sup.resources || []).forEach(r => {
      if (r.type === type) descSet.add(r.description);
    });

    return Array.from(descSet);
  }, [type, supplierId, suppliers]);

  const maxAmount = useMemo(() => {

    if (!type || !supplierId || !description) return 1;

    const sup = filteredSuppliers.find(s => s.supplierId === supplierId);

    if (!sup) return 1;

    const res = (sup.resources || []).find(
      r => r.type === type && r.description === description
    );

    return res?.availableAmount ?? 1;
  }, [supplierId, type, description, filteredSuppliers]);

  const getResourceId = (type, supplierId, description) => {

    const supplier = suppliers.find(s => s.supplierId === supplierId);
    
    if (!supplier) return null;

    const resource = (supplier.resources || []).find(
      r => r.type === type && r.description === description
    );
    
    return resource?.resourceId || null;
  };

  if (!open) return null;

  const handleSubmit = e => {
    e.preventDefault();
    setError("");

    const resourceId = getResourceId(type, supplierId, description);

    if (!type) return setError("Select resource type.");
    if (!description) return setError("Select description.");
    if (!supplierId) return setError("Select supplier.");
    if (!amount || isNaN(amount) || Number(amount) < 1 || Number(amount) > maxAmount) return setError("Enter valid amount.");
    if (Number(amount) > maxAmount) return setError(`Amount cannot exceed ${maxAmount}.`); 
    if (!dateFrom || !dateTo) return setError("Select date interval.");
    if (dateFrom > dateTo) return setError("Start date cannot be after end date.");
    if (dateFrom < dateMin || dateTo > dateMax) return setError(`Date range must be within ${formatDate(dateMin)} - ${formatDate(dateMax)}.`);
    if (!location) return setError("Enter location.");
    if (!timeFrom || !timeTo) return setError("Select time from and to.");
    if (!resourceId) return setError("Can't find resource for this supplier, type and description!");

    onAdd({
      resourceId,
      amount: Number(amount),
      location,
      timeFrom,
      timeTo,
      subeventId: subeventId || null,
      dateFrom,
      dateTo,
    });

    setType("");
    setDescription("");
    setSupplierId("");
    setAmount("");
    setLocation("");
    setTimeFrom("");
    setTimeTo("");
    setSubeventId("");
    setDateFrom("");
    setDateTo("");
  };

  function formatDate(dateStr) {
    if (!dateStr) return "-";
    let parts = typeof dateStr === "string" ? dateStr.split("T")[0].split("-") : [];
    if (parts.length === 3) return `${parts[2]}.${parts[1]}.${parts[0]}.`;
    return dateStr;
  }

  return (
    <div className="modal-bg">

      <div className="modal">

        <h3>Add new resource</h3>

        <form onSubmit={handleSubmit} noValidate>

          <label>Resource type</label>
          <select
            value={type}
            onChange={e => {
              setType(e.target.value);
              setSupplierId("");
              setDescription("");
              setAmount("");
            }}
          >
            <option value="">Resource type</option>
            {resourceTypes.map(rt => (
              <option key={rt} value={rt}>
                {rt}
              </option>
            ))}
          </select>

          <label>Supplier (with total available shown)</label>
          <select
            value={supplierId}
            onChange={e => {
              setSupplierId(e.target.value);
              setDescription("");
              setAmount("");
            }}
            disabled={!type}
          >
            <option value="">Select supplier</option>
            {filteredSuppliers.map(s => {
              const resources = (s.resources || []).filter(r => r.type === type);
              const available = resources.reduce(
                (sum, r) => sum + (r.availableAmount ?? 0),
                0
              );
              return (
                <option key={s.supplierId} value={s.supplierId}>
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
              const sup = suppliers.find(s => s.supplierId === supplierId);
              const res = (sup.resources || []).find(
                r => r.type === type && r.description === desc
              );
              const available = res?.availableAmount ?? 0;
              return (
                <option key={`${type}-${supplierId}-${desc}`} value={desc}>
                  {desc} ({available} available)
                </option>
              );
            })}
          </select>

          <label>Amount</label>
          <input
            type="number"
            min="1"
            disabled={!description}
            onChange={e => setAmount(e.target.value)}
            placeholder={`Amount (max ${maxAmount})`}
          />

          <label>Assign to subevent</label>
          <select
            value={subeventId}
            onChange={e => {
              setSubeventId(e.target.value);
              setDateFrom("");
              setDateTo("");
            }}
          >
            <option value="">Main event ({eventName})</option>
            {subevents.map(s => (
              <option key={s.id || s._id} value={s.id || s._id}>
                {s.name} ({formatDate(s.dateFrom)} - {formatDate(s.dateTo)})
              </option>
            ))}
          </select>

          <div className="row">
            <div style={{ flex: 1 }}>
              <label>Date from</label>
              <input
                type="date"
                value={dateFrom}
                min={dateMin}
                max={dateMax}
                onChange={e => setDateFrom(e.target.value)}
              />
            </div>
            <div style={{ flex: 1 }}>
              <label>Date to</label>
              <input
                type="date"
                value={dateTo}
                min={dateFrom || dateMin}
                max={dateMax}
                onChange={e => setDateTo(e.target.value)}
              />
            </div>
          </div>

          <label>Location on the event</label>
          <input
            type="text"
            value={location}
            onChange={e => setLocation(e.target.value)}
            placeholder="Location on the event"
          />

          <div className="row">

            <div style={{ flex: 1 }}>

              <label>Time from</label>
              <input type="time" value={timeFrom} onChange={e => setTimeFrom(e.target.value)} />

            </div>

            <div style={{ flex: 1 }}>

              <label>Time to</label>
              <input type="time" value={timeTo} onChange={e => setTimeTo(e.target.value)} />

            </div>
            
          </div>

          {error && <div className="input-error" style={{ margin: "7px 0 0 0" }}>{error}</div>}

          <div className="modal-actions">

            <button type="button" onClick={onClose}>Cancel</button>
            <button type="submit">Add new resource</button>

          </div>

        </form>

      </div>

    </div>
  );
}