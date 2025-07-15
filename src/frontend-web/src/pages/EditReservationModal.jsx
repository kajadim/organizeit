import React, { useState, useEffect } from "react";
import "./AddResourceModal.css"; // isti css kao i za rezervisanje dogadjaja

export default function EditReservationModal({ open, reservation, onClose, onUpdate, subevents = [], eventStartDate, eventEndDate, }) {
  
  const [location, setLocation] = useState("");
  const [timeFrom, setTimeFrom] = useState("");
  const [timeTo, setTimeTo] = useState("");
  const [subeventId, setSubeventId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {

    if (reservation) {
      setLocation(reservation.location || "");
      setTimeFrom(reservation.timeFrom || "");
      setTimeTo(reservation.timeTo || "");
      setSubeventId(reservation.subeventId || "");
      setDateFrom(reservation.dateFrom || "");
      setDateTo(reservation.dateTo || "");
      setError("");
      setInfo("");
    }
  }, [reservation]);

  if (!open || !reservation) return null;

  const selectedSubevent = subevents.find(
    s => s.id === subeventId || s._id === subeventId
  );

  const dateMin = selectedSubevent ? selectedSubevent.dateFrom : eventStartDate;
  
  const dateMax = selectedSubevent ? selectedSubevent.dateTo : eventEndDate;

  function formatDate(dateStr) {
    if (!dateStr) return "-";
    let parts = typeof dateStr === "string" ? dateStr.split("T")[0].split("-") : [];
    if (parts.length === 3) return `${parts[2]}.${parts[1]}.${parts[0]}.`;
    return dateStr;
  }

  const isUnchanged = (location || "") === (reservation.location || "") && (timeFrom || "") === (reservation.timeFrom || "") && (timeTo || "") === (reservation.timeTo || "") && (subeventId || "") === (reservation.subeventId || "") && (dateFrom || "") === (reservation.dateFrom || "") && (dateTo || "") === (reservation.dateTo || "");

  const handleSubmit = e => {

    e.preventDefault();

    setError("");
    setInfo("");

    if (!dateFrom || !dateTo || !timeFrom || !timeTo) {
      setError("Fill all fields.");
      return;
    }

    if (dateFrom > dateTo)
      return setError("Start date cannot be after end date.");
    
    if (dateFrom < dateMin || dateTo > dateMax)
      return setError(
        `Date range must be within ${formatDate(dateMin)} - ${formatDate(dateMax)}.`
      );

    if (isUnchanged) {
      setInfo("No changes detected. Nothing to update.");
      setTimeout(() => setInfo(""), 2000);
      return;
    }

    onUpdate({
      reservationId: reservation.reservationId,
      location: subeventId ? undefined : location,
      timeFrom,
      timeTo,
      subeventId: subeventId || null,
      dateFrom,
      dateTo,
    });
  };

  return (
    <div className="modal-bg">

      <div className="modal">

        <h3>Edit reservation info</h3>

        <form onSubmit={handleSubmit}>

          <label>Assign to subevent</label>
          <select
            value={subeventId}
            onChange={e => {
              setSubeventId(e.target.value);
              setDateFrom("");
              setDateTo("");
            }}
          >
            <option value="">Main event</option>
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

          {!subeventId && (
            <>
              <label>Location</label>
              <input
                type="text"
                value={location}
                onChange={e => setLocation(e.target.value)}
                placeholder="Location on the event"
              />
            </>
          )}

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

          {error && <div className="input-error">{error}</div>}

          <div className="modal-actions">

            <button type="button" onClick={onClose}>Cancel</button>
            <button type="submit">Save changes</button>

          </div>
          
          {info && (
            <div
              style={{
                marginTop: 14,
                color: "#2956a6",
                background: "#e9f1fd",
                padding: "7px 0",
                borderRadius: 8,
                textAlign: "center",
                fontWeight: 500,
                fontSize: 15,
                opacity: info ? 1 : 0,
                transition: "opacity 0.3s",
              }}
            >
              {info}
            </div>
          )}

        </form>

      </div>

    </div>
  );
}