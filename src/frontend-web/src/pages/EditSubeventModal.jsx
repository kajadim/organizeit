import React, { useState, useEffect, useMemo, useRef } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents, Circle } from "react-leaflet";
import "./AddSubeventModal.css";

function PinSelector({ pin, setPin, zoneCenter, zoneRadius, setError }) {
  useMapEvents({
    click(e) {
      const latlng = e.latlng;
      const dLat = (latlng.lat - zoneCenter.lat) * Math.PI / 180;
      const dLng = (latlng.lng - zoneCenter.lng) * Math.PI / 180;
      const R = 6371000;
      const lat1 = zoneCenter.lat * Math.PI / 180;
      const lat2 = latlng.lat * Math.PI / 180;
      const x = dLng * Math.cos((lat1 + lat2) / 2);
      const dist = Math.sqrt(dLat * dLat + x * x) * R;

      if (dist <= zoneRadius) {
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

const fmtDate = (d) => (d ? `${d.split("-")[2]}.${d.split("-")[1]}.${d.split("-")[0]}.` : "-");
const padHhmm = (t) => (t ? `${t.slice(0,5)}h` : "");
const formatEventRange = (sd, st, ed, et) =>
  sd === ed
    ? `${fmtDate(sd)} ${padHhmm(st)} – ${padHhmm(et)}`
    : `${fmtDate(sd)} ${padHhmm(st)} – ${fmtDate(ed)} ${padHhmm(et)}`;
const tnum = (t) => Number((t || "").slice(0,5).replace(":", "")) || 0;
const samePin = (a, b) => {
  if (!a && !b) return true;
  if (!a || !b) return false;
  const eps = 1e-6;
  return Math.abs(Number(a.lat) - Number(b?.lat)) < eps && Math.abs(Number(a.lng) - Number(b?.lng)) < eps;
};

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
    subevent?.latitude != null && subevent?.longitude != null
      ? { lat: subevent.latitude, lng: subevent.longitude }
      : null
  );
  const [error, setError] = useState("");

  const scrollRef = useRef(null);

  const resourceViolations = useMemo(() => {
    if (!resources) return [];
    return resources.filter(r => (
      (r.dateFrom < dateFrom) || (r.dateTo > dateTo) ||
      (r.dateFrom === dateFrom && r.timeFrom < timeFrom) ||
      (r.dateTo === dateTo && r.timeTo > timeTo)
    ));
  }, [resources, dateFrom, dateTo, timeFrom, timeTo]);

  useEffect(() => {
    if (!open) return;
    setName(subevent?.name || "");
    setDateFrom(subevent?.dateFrom || "");
    setDateTo(subevent?.dateTo || "");
    setTimeFrom(subevent?.timeFrom || "");
    setTimeTo(subevent?.timeTo || "");
    setPin(
      subevent?.latitude != null && subevent?.longitude != null
        ? { lat: subevent.latitude, lng: subevent.longitude }
        : null
    );
    setError("");
  }, [open, subevent]);

  function validate(curr = {}) {
    const df = curr.dateFrom ?? dateFrom;
    const dt = curr.dateTo ?? dateTo;
    const tf = curr.timeFrom ?? timeFrom;
    const tt = curr.timeTo ?? timeTo;
    const p  = curr.pin ?? pin;

    if (!name.trim()) return "Enter name.";
    if (!df || !dt) return "Select dates.";
    if (df > dt) return "Start date cannot be after end date.";
    if (!tf || !tt) return "Enter time range.";

    if (df === eventStartDate && eventStartTime && tnum(tf) < tnum(eventStartTime))
      return `Start time must be after ${eventStartTime} on the first day.`;
    if (dt === eventEndDate && eventEndTime && tnum(tt) > tnum(eventEndTime))
      return `End time must be before ${eventEndTime} on the last day.`;
    if (df === dt && tnum(tt) <= tnum(tf))
      return "End time must be after start time on the same day.";

    if (!p) return "Pick location on map.";

    return "";
  }

  useEffect(() => {
    if (!open) return;
    const msg = validate();
    setError(msg);
  }, [open, name, dateFrom, dateTo, timeFrom, timeTo, pin, eventStartDate, eventEndDate, eventStartTime, eventEndTime]);

  useEffect(() => {
    if (!open) return;
    if (error) {
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  }, [open, error]);

  const isChanged = useMemo(() => {
    const basePin = (subevent?.latitude != null && subevent?.longitude != null)
      ? { lat: subevent.latitude, lng: subevent.longitude }
      : null;

    const changed =
      name !== (subevent?.name || "") ||
      dateFrom !== (subevent?.dateFrom || "") ||
      dateTo !== (subevent?.dateTo || "") ||
      timeFrom !== (subevent?.timeFrom || "") ||
      timeTo !== (subevent?.timeTo || "") ||
      !samePin(pin, basePin);

    return changed;
  }, [name, dateFrom, dateTo, timeFrom, timeTo, pin, subevent?.name, subevent?.dateFrom, subevent?.dateTo, subevent?.timeFrom, subevent?.timeTo, subevent?.latitude, subevent?.longitude]);

  const saveDisabled = !isChanged || !!error || resourceViolations.length > 0;

  async function handleSubmit(e) {
    e.preventDefault();
    const msg = validate();
    if (msg) { setError(msg); return; }

    const address = await getAddressFromCoords(pin.lat, pin.lng);
    await onUpdate({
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

  if (!open) return null;

  return (
    <div className="modal-bg">
      <div className="modal">
        <h3>Edit Subevent</h3>

        <div className="event-summary">
          <div className="event-summary-title">Main event</div>
          <div className="event-summary-row">
            <span>🗓️</span>
            <div>{formatEventRange(eventStartDate, eventStartTime, eventEndDate, eventEndTime)}</div>
          </div>
        </div>

        <div className="modal-content">
          <div className="modal-scroll" ref={scrollRef}>
            {error && <div className="modal-errorbar">{error}</div>}

            <form onSubmit={handleSubmit}>
              <label>Name</label>
              <input value={name} onChange={e => setName(e.target.value)} />

              <div className="row">
                <div style={{ flex: 1 }}>
                  <label>Date from</label>
                  <input
                    type="date"
                    value={dateFrom}
                    min={eventStartDate}
                    max={eventEndDate}
                    onChange={e => setDateFrom(e.target.value)}
                    onMouseDown={(e) => {
                      try {
                        e.currentTarget.showPicker?.();
                        e.preventDefault();
                      } catch (err) {
                        if (err?.name !== "NotAllowedError") {
                          console.error("showPicker failed:", err);
                        }
                      }
                    }}
                  />

                </div>
                <div style={{ flex: 1 }}>
                  <label>Date to</label>
                  <input
                    type="date"
                    value={dateTo}
                    min={dateFrom || eventStartDate}
                    max={eventEndDate}
                    onChange={e => setDateTo(e.target.value)}
                    onMouseDown={(e) => {
                      try {
                        e.currentTarget.showPicker?.();
                        e.preventDefault();
                      } catch (err) {
                        if (err?.name !== "NotAllowedError") {
                          console.error("showPicker failed:", err);
                        }
                      }
                    }}
                  />

                </div>
              </div>

              <div className="row">
                <div style={{ flex: 1 }}>
                  <label>Time from</label>
                  <input
                    type="time"
                    value={timeFrom}
                    onChange={e => setTimeFrom(e.target.value)}
                    onMouseDown={(e) => {
                      try {
                        e.currentTarget.showPicker?.();
                        e.preventDefault();
                      } catch (err) {
                        if (err?.name !== "NotAllowedError") {
                          console.error("showPicker failed:", err);
                        }
                      }
                    }}
                  />

                </div>
                <div style={{ flex: 1 }}>
                  <label>Time to</label>
                  <input
                    type="time"
                    value={timeTo}
                    onChange={e => setTimeTo(e.target.value)}
                    onMouseDown={(e) => {
                      try {
                        e.currentTarget.showPicker?.();
                        e.preventDefault();
                      } catch (err) {
                        if (err?.name !== "NotAllowedError") {
                          console.error("showPicker failed:", err);
                        }
                      }
                    }}
                  />

                </div>
              </div>

              <label>Pick location</label>
              <div className="esmodal-mapcont" style={{ height: "180px", width: "100%" }}>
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
                  ⚠️ There are {resourceViolations.length} {resourceViolations.length === 1 ? "resource" : "resources"} for this subevent that are out of the new date/time range!
                  <br />
                  Please update or remove affected resources before saving changes.
                </div>
              )}

              <div className="modal-actions">
                <button type="button" onClick={onClose}>Cancel</button>
                <button type="submit" disabled={saveDisabled}>Save</button>
              </div>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
}