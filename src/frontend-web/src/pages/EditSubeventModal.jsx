import React, { useState, useEffect, useMemo } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents, Circle } from "react-leaflet";
import "./AddSubeventModal.css";
function PinSelector({ pin, setPin, zoneCenter, zoneRadius, setError }) {
  useMapEvents({
    click(e) {
      const latlng = e.latlng;
      const dLat = latlng.lat - zoneCenter.lat;
      const dLng = latlng.lng - zoneCenter.lng;
      const distance = Math.sqrt(dLat * dLat + dLng * dLng) * 111000;
      if (distance <= zoneRadius) {
        setPin({ lat: latlng.lat, lng: latlng.lng });
        setError("");
      } else {
        setError("Pin must be inside event zone!");
      }
    }
  });
  return (
    <>
      <Circle center={zoneCenter} radius={zoneRadius} pathOptions={{ color: "#295bec", fillOpacity: 0.12 }} />
      {pin && <Marker position={[pin.lat, pin.lng]} />}
    </>
  );
}

export async function getAddressFromCoords(lat, lng) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;
  const res = await fetch(url);
  if (!res.ok) return `${lat},${lng}`;
  const data = await res.json();
  return data.display_name || `${lat},${lng}`;
}

export default function EditSubeventModal({
  open,
  onClose,
  subevent,
  onUpdate,
  eventZoneCenter,
  eventZoneRadius,
  eventStartDate,
  eventEndDate,
  eventStartTime,
  eventEndTime,
  resources,
}) {
  const [name, setName] = useState(subevent?.name || "");
  const [dateFrom, setDateFrom] = useState(subevent?.dateFrom || "");
  const [dateTo, setDateTo] = useState(subevent?.dateTo || "");
  const [timeFrom, setTimeFrom] = useState(subevent?.timeFrom || "");
  const [timeTo, setTimeTo] = useState(subevent?.timeTo || "");
  const [pin, setPin] = useState(
    subevent?.latitude && subevent?.longitude
      ? { lat: subevent.latitude, lng: subevent.longitude }
      : null
  );
  const [error, setError] = useState("");

  const resourceViolations = useMemo(() => {

    if (!resources) return [];
    
    return resources.filter(r => (
      (r.dateFrom < dateFrom) || (r.dateTo > dateTo) ||
      (r.dateFrom === dateFrom && r.timeFrom < timeFrom) ||
      (r.dateTo === dateTo && r.timeTo > timeTo)
    ));
  }, [resources, dateFrom, dateTo, timeFrom, timeTo])


  useEffect(() => {
    if (open) {
      setName(subevent?.name || "");
      setDateFrom(subevent?.dateFrom || "");
      setDateTo(subevent?.dateTo || "");
      setTimeFrom(subevent?.timeFrom || "");
      setTimeTo(subevent?.timeTo || "");
      setPin(
        subevent?.latitude && subevent?.longitude
          ? { lat: subevent.latitude, lng: subevent.longitude }
          : null
      );
      setError("");
    }
  }, [open, subevent]);

   const isChanged = useMemo(() => {
    return (
      name !== (subevent?.name || "") ||
      dateFrom !== (subevent?.dateFrom || "") ||
      dateTo !== (subevent?.dateTo || "") ||
      timeFrom !== (subevent?.timeFrom || "") ||
      timeTo !== (subevent?.timeTo || "") ||
      !pin ||
      pin.lat !== subevent?.latitude ||
      pin.lng !== subevent?.longitude
    );
  }, [name, dateFrom, dateTo, timeFrom, timeTo, pin, subevent]);

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return setError("Enter name.");
    if (!dateFrom || !dateTo) return setError("Select dates.");
    if (dateFrom > dateTo) return setError("Start date cannot be after end date.");
    if (!timeFrom || !timeTo) return setError("Enter time range.");
    

    if (dateFrom === eventStartDate && timeFrom < eventStartTime)
      return setError(`Start time must be after ${eventStartTime} on the first day.`);
    if (dateTo === eventEndDate && timeTo > eventEndTime)
      return setError(`End time must be before ${eventEndTime} on the last day.`);
    if (dateFrom === dateTo && timeFrom >= timeTo)
      return setError("End time must be after start time on the same day.");

    if (!pin) return setError("Pick location on map.");

    const address = await getAddressFromCoords(pin.lat, pin.lng);

    onUpdate({
      id: subevent.id || subevent._id,
      name,
      dateFrom,
      dateTo,
      timeFrom,
      timeTo,
      latitude: pin.lat,
      longitude: pin.lng,
      location: address
    });
  }

  return (
    <div className="modal-bg">

      <div className="modal">

        <h3>Edit Subevent</h3>

        <form onSubmit={handleSubmit}>

          <label>Name</label>
          <input value={name} onChange={e => setName(e.target.value)} />

          <div className="row">

            <div style={{ flex: 1 }}>

              <label>Date from</label>
              <input type="date" value={dateFrom} min={eventStartDate} max={eventEndDate} onChange={e => setDateFrom(e.target.value)} />

            </div>

            <div style={{ flex: 1 }}>

              <label>Date to</label>
              <input type="date" value={dateTo} min={dateFrom || eventStartDate} max={eventEndDate} onChange={e => setDateTo(e.target.value)} />

            </div>

          </div>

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

          <label>Pick location</label>
          <div className="esmodal-mapcont">

            <MapContainer
              center={pin || eventZoneCenter}
              zoom={15}
              style={{ height: "180px", width: "100%" }}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <PinSelector
                pin={pin}
                setPin={setPin}
                setError={setError}
                zoneCenter={eventZoneCenter}
                zoneRadius={eventZoneRadius}
              />
            </MapContainer>

          </div>

          {resourceViolations.length > 0 && (
            <div className="input-error" style={{ marginBottom: 12 }}>
              ⚠️ There are {resourceViolations.length} {resourceViolations.length == 1 ? "resource" : "resources"} for this subevent that are out of the new date/time range!
              <br />
              Please update or remove affected resources before saving changes.
            </div>
          )}

          {error && <div className="input-error">{error}</div>}

          <div className="modal-actions">

            <button type="button" onClick={onClose}>Cancel</button>
            <button type="submit" disabled={!isChanged || resourceViolations.length > 0}>Save</button>

          </div>

        </form>

      </div>
      
    </div>
  );
}