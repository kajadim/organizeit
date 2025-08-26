import React, { useState, useMemo } from "react";
import "./AddSubeventModal.css";
import { MapContainer, TileLayer, Marker, Circle, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";

function getDistance(a, b) {
  const R = 6371000;
  const toRad = x => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat), lat2 = toRad(b.lat);
  const x = dLon * Math.cos((lat1 + lat2) / 2);
  return Math.sqrt(dLat * dLat + x * x) * R;
}

function PinSelector({ zoneCenter, zoneRadius, pin, setPin, setError }) {
  useMapEvents({
    click(e) {
      const d = getDistance(e.latlng, zoneCenter);
      if (d <= zoneRadius)
      {
        setPin({ lat: e.latlng.lat, lng: e.latlng.lng });
        setError("")
      } 
      else setError("The pin must be inside the main event zone!");
    }
  });
  return (
    <>
      <Circle center={zoneCenter} radius={zoneRadius} pathOptions={{ color: "#295bec", fillOpacity: 0.18 }} />
      {pin && <Marker position={[pin.lat, pin.lng]} />}
    </>
  );
}

async function getAddressFromCoords(lat, lng) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;
  const res = await fetch(url);
  const data = await res.json();
  return data.display_name || "";
}

function fmtDate(d) {
  if (!d) return "-";
  const [y,m,day] = d.split("-");
  return `${day}.${m}.${y}.`;
}
function padHhmm(t) {
  if (!t) return "";
  const hhmm = t.slice(0,5);
  return `${hhmm}h`;
}
function formatEventRange(sd, st, ed, et) {
  const sameDay = sd === ed;
  if (sameDay) {
    return `${fmtDate(sd)} ${padHhmm(st)} – ${padHhmm(et)}`;
  }
  return `${fmtDate(sd)} ${padHhmm(st)} – ${fmtDate(ed)} ${padHhmm(et)}`;
}

export default function AddSubeventModal({
  open,
  onClose,
  eventId,
  onAdd,
  eventZoneCenter,
  eventZoneRadius,
  eventStartDate,
  eventEndDate,
  eventStartTime,
  eventEndTime 
}) {
  const [name, setName] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [timeFrom, setTimeFrom] = useState("");
  const [timeTo, setTimeTo] = useState("");
  const [pin, setPin] = useState(null);
  const [error, setError] = useState("");

  const isValid = useMemo(() => {
    if (!name || !dateFrom || !dateTo || !timeFrom || !timeTo || !pin) return false;
    if (dateFrom > dateTo) return false;
    if (dateFrom < eventStartDate || dateTo > eventEndDate) return false;
    return true;
  }, [name, dateFrom, dateTo, timeFrom, timeTo, pin, eventStartDate, eventEndDate]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!name || !dateFrom || !dateTo || !timeFrom || !timeTo || !pin)
      return setError("All fields and location on map are required.");

    if (dateFrom > dateTo)
      return setError("Start date cannot be after end date.");

    if (dateFrom < eventStartDate || dateTo > eventEndDate)
      return setError(`Subevent must be within event date range: ${eventStartDate} - ${eventEndDate}`);

    if (dateFrom === eventStartDate && timeFrom < eventStartTime)
      return setError(`Start time must be after ${eventStartTime} on the first day.`);
    if (dateTo === eventEndDate && timeTo > eventEndTime)
      return setError(`End time must be before ${eventEndTime} on the last day.`);
    if (dateFrom === dateTo && timeFrom >= timeTo)
      return setError("End time must be after start time on the same day.");

    let address = "";
    try {
      address = await getAddressFromCoords(pin.lat, pin.lng);
    } 
    catch {
      address = "";
    }

    await onAdd({
      eventId,
      name,
      location: address,
      latitude: pin.lat,
      longitude: pin.lng,
      dateFrom, dateTo, timeFrom, timeTo
    });
    setName(""); setDateFrom(""); setDateTo(""); setTimeFrom(""); setTimeTo(""); setPin(null);
  };

  return (
  <div className="modal-bg">
    <div className="modal">
      <h3>Add new subevent</h3>

      <div className="modal-content">
        <div className="event-summary">
          <div className="event-summary-title">Main event</div>
          <div className="event-summary-row">
            <span>🗓️</span>
            <div>{formatEventRange(eventStartDate, eventStartTime, eventEndDate, eventEndTime)}</div>
          </div>
        </div>

        <div className="modal-scroll">
          <form onSubmit={handleSubmit}>
            <label>Name</label>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Subevent name" />

            <label>Date from</label>
            <input type="date" value={dateFrom} min={eventStartDate} max={eventEndDate} onChange={e => setDateFrom(e.target.value)} />

            <label>Date to</label>
            <input type="date" value={dateTo} min={dateFrom || eventStartDate} max={eventEndDate} onChange={e => setDateTo(e.target.value)} />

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

            <label>Location (choose on map)</label>
            <div className="loc">
              <MapContainer center={eventZoneCenter} zoom={15}>
                <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <PinSelector
                  zoneCenter={eventZoneCenter}
                  zoneRadius={eventZoneRadius}
                  pin={pin}
                  setPin={setPin}
                  setError={setError}
                />
              </MapContainer>
            </div>

            {error && <div className="input-error">{error}</div>}

          </form>
        </div>
      </div>

      <div className="modal-actions">
        <button type="button" onClick={onClose}>Cancel</button>
        <button type="submit" formAction="" onClick={handleSubmit} disabled={!isValid}>Add subevent</button>
      </div>
    </div>
  </div>
);
}