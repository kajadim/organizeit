import React, { useState, useEffect } from "react";
import "./AddResourceModal.css"; // isti css kao i za rezervisanje dogadjaja

export default function EditReservationModal({ open, reservation, onClose, onUpdate }) {

  const [location, setLocation] = useState("");
  const [timeFrom, setTimeFrom] = useState("");
  const [timeTo, setTimeTo] = useState("");
  const [subevent, setSubevent] = useState("");
  const [error, setError] = useState("");
  const [notChanged, setNotChanged] = useState(false);

  useEffect(() => {

    if (reservation) {
      setLocation(reservation.location || "");
      setTimeFrom(reservation.timeFrom || "");
      setTimeTo(reservation.timeTo || "");
      setSubevent(reservation.subevent || "");
      setError("");
      setNotChanged(false);
    }
    
  }, [reservation]);

  if (!open || !reservation) return null;

  const handleSubmit = (e) => {

    e.preventDefault();

    if (!location || !timeFrom || !timeTo || !subevent)
        return setError("Fill all fields.");

    if (
      location === reservation.location &&
      timeFrom === reservation.timeFrom &&
      timeTo === reservation.timeTo &&
      subevent === reservation.subevent
    ) {
      setNotChanged(true);
      setTimeout(() => setNotChanged(false), 2000);
      return;
    }

    onUpdate({
        ...reservation,
        eventId: reservation.eventId, 
        oldSubevent: reservation.subevent,
        oldTimeFrom: reservation.timeFrom,
        oldTimeTo: reservation.timeTo,
        oldLocation: reservation.location, 
        subevent,
        location,
        timeFrom,
        timeTo,
    });
  };

  return (
    <div className="modal-bg">

      <div className="modal">

        <h3>Edit reservation info</h3>

        <form onSubmit={handleSubmit}>

          <label>Subevent</label>
          <input type="text" value={subevent} onChange={e => setSubevent(e.target.value)} />

          <label>Location</label>
          <input type="text" value={location} onChange={e => setLocation(e.target.value)} />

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
          {notChanged && (
            <div className="input-info" style={{ color: "#444", margin: "12px 0", fontWeight: 500 }}>
              No changes detected. Nothing to update.
            </div>
          )}

          <div className="modal-actions">

            <button type="button" onClick={onClose}>Cancel</button>
            <button type="submit">Save changes</button>

          </div>

        </form>

      </div>

    </div>
  );
}