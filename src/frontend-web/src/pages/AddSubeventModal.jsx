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
        <form onSubmit={handleSubmit}>
          <label>Name</label>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Subevent name" />
          <label>Date from</label>
          <div className="subevent-clickable-input" onClick={() => document.getElementById("subevent-date-from").showPicker()}>
            <input
              type="date"
              id="subevent-date-from"
              value={dateFrom}
              min={eventStartDate}
              max={eventEndDate}
              onChange={e => setDateFrom(e.target.value)}
            />
          </div>

          <label>Date to</label>
          <div className="subevent-clickable-input" onClick={() => document.getElementById("subevent-date-to").showPicker()}>
            <input
              type="date"
              id="subevent-date-to"
              value={dateTo}
              min={dateFrom || eventStartDate}
              max={eventEndDate}
              onChange={e => setDateTo(e.target.value)}
            />
          </div>

          <div className="row">
            <div style={{ flex: 1 }}>
              <label>Time from</label>
              <div className="subevent-clickable-input" onClick={() => document.getElementById("subevent-time-from").showPicker()}>
                <input
                  type="time"
                  id="subevent-time-from"
                  value={timeFrom}
                  onChange={e => setTimeFrom(e.target.value)}
                />
              </div>

            </div>
            <div style={{ flex: 1 }}>
              <label>Time to</label>
                <div className="subevent-clickable-input" onClick={() => document.getElementById("subevent-time-to").showPicker()}>
                  <input
                    type="time"
                    id="subevent-time-to"
                    value={timeTo}
                    onChange={e => setTimeTo(e.target.value)}
                  />
                </div>

            </div>
          </div>
          <label>Location (choose on map)</label>
          <div className="loc">
            <MapContainer
              center={eventZoneCenter}
              zoom={15}
              style={{ height: "100%", width: "100%" }}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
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
          <div className="modal-actions">
            <button type="button" onClick={onClose}>Cancel</button>
            <button type="submit" disabled={!isValid}>Add subevent</button>
          </div>
        </form>
      </div>
    </div>
  );
}