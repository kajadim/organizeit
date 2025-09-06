import React, { useEffect, useState, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Circle, useMapEvents, useMap } from "react-leaflet";
import api from "../api";
import "./EditReservationModal.css";

function getDistance(a, b) {
  const R = 6371000;
  const toRad = x => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat), lat2 = toRad(b.lat);
  const x = dLon * Math.cos((lat1 + lat2) / 2);
  return Math.sqrt(dLat * dLat + x * x) * R;
}

const normDate = (d) => (d || "").split("T")[0] || "";
const normTime = (t) => (t || "").slice(0, 5) || "";
const samePin = (a, b) => {
  if (!a && !b) return true;
  if (!a || !b) return false;
  const eps = 1e-6;
  return Math.abs(Number(a.lat) - Number(b.lat)) < eps &&
         Math.abs(Number(a.lng) - Number(b.lng)) < eps;
};

function PinSelector({ zoneCenter, zoneRadius, pin, setPin, setError }) {
  useMapEvents({
    click(e) {
      const d = getDistance(e.latlng, zoneCenter);
      if (d <= zoneRadius) {
        setPin({ lat: e.latlng.lat, lng: e.latlng.lng });
        setError("");
      } else {
        setError("Pin must be placed inside the event zone!");
      }
    }
  });
  return (
    <>
      <Circle center={zoneCenter} radius={zoneRadius} pathOptions={{ color: "#295bec", fillOpacity: 0.15 }} />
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

function CenterMapOnPin({ pin }) {
  const map = useMap();
  useEffect(() => {
    if (pin && pin.lat && pin.lng) {
      map.setView([pin.lat, pin.lng]);
    }
  }, [pin, map]);
  return null;
}

export default function EditReservationModal({
  open,
  onClose,
  reservation,
  onUpdate,
  subevents,
  eventName,
  eventStartDate,
  eventEndDate,
  eventZoneCenter,
  eventZoneRadius,
  eventStartTime,
  eventEndTime,
  resources
}) {
  const orig = useMemo(() => {
    const origPin =
      (reservation.latitude != null && reservation.longitude != null)
        ? { lat: Number(reservation.latitude), lng: Number(reservation.longitude) }
        : (reservation.location && reservation.location.includes(","))
          ? (() => {
              const [la, ln] = reservation.location.split(",").map(Number);
              return (isFinite(la) && isFinite(ln)) ? { lat: la, lng: ln } : null;
            })()
          : null;

    return {
      sold: Number(reservation.sold || 0),
      amount: Number(reservation.amount || 0),
      dateFrom: normDate(reservation.dateFrom),
      dateTo: normDate(reservation.dateTo),
      timeFrom: normTime(reservation.timeFrom),
      timeTo: normTime(reservation.timeTo),
      subeventId: reservation.subeventId || "",
      pin: origPin,
      isForPurchase: !!reservation.isForPurchase,
      isFree: !!reservation.isFree,
      price: reservation.price != null ? Number(reservation.price) : null,
      totalAmount: Number(reservation.totalAmount || 0)
    };
  }, [reservation]);

  const [newSold, setNewSold] = useState(orig.sold);  
  const [timeFrom, setTimeFrom] = useState(orig.timeFrom);
  const [timeTo, setTimeTo] = useState(orig.timeTo);
  const [subeventId, setSubeventId] = useState(orig.subeventId);
  const [dateFrom, setDateFrom] = useState(orig.dateFrom);
  const [dateTo, setDateTo] = useState(orig.dateTo);
  const [pin, setPin] = useState(orig.pin);
  const [error, setError] = useState("");

  const [minSold, setMinSold] = useState(Math.max(0, (orig.sold || 0) - (orig.amount || 0)));
  const [maxSold, setMaxSold] = useState(orig.totalAmount || 0);
  const [purchased, setPurchased] = useState(Math.max(0, (orig.sold || 0) - (orig.amount || 0)));

  useEffect(() => {
    if (open) {
      setNewSold(orig.sold);
      setTimeFrom(orig.timeFrom);
      setTimeTo(orig.timeTo);
      setSubeventId(orig.subeventId);
      setDateFrom(orig.dateFrom);
      setDateTo(orig.dateTo);
      setPin(orig.pin);
      setError("");

      const id = reservation.reservationId || reservation.id;
      if (id) {
        api.get(`/resourcereservation/limits/${id}`)
          .then(({ data }) => {
            setMinSold(Number(data?.minSold ?? Math.max(0, (orig.sold || 0) - (orig.amount || 0))));
            setMaxSold(Number(data?.maxSold ?? (orig.totalAmount || 0)));
            setPurchased(Number(data?.purchased ?? Math.max(0, (orig.sold || 0) - (orig.amount || 0))));
          })
          .catch(() => {
            setMinSold(Math.max(0, (orig.sold || 0) - (orig.amount || 0)));
            setMaxSold(orig.totalAmount || 0);
            setPurchased(Math.max(0, (orig.sold || 0) - (orig.amount || 0)));
          });
      }
    }
  }, [open, reservation?.reservationId]);

  useEffect(() => {
    if (subeventId) {
      const sub = subevents.find(s => (s.id || s._id) === subeventId);
      if (sub && sub.latitude && sub.longitude) setPin({ lat: sub.latitude, lng: sub.longitude });
      else setPin(null);
    } else {
      setPin(orig.pin || null);
    }
  }, [subeventId, subevents, orig.pin]);

  const selectedSubevent = subevents.find(s => (s.id || s._id) === subeventId);
  const dateMin = selectedSubevent ? selectedSubevent.dateFrom : eventStartDate;
  const dateMax = selectedSubevent ? selectedSubevent.dateTo : eventEndDate;
  const timeMin = selectedSubevent ? selectedSubevent.timeFrom : (eventStartTime || "00:00");
  const timeMax = selectedSubevent ? selectedSubevent.timeTo : (eventEndTime || "23:59");

  if (!open) return null;

  function formatDate(dateStr) {
    if (!dateStr) return "-";
    let parts = typeof dateStr === "string" ? dateStr.split("T")[0].split("-") : [];
    if (parts.length === 3) return `${parts[2]}.${parts[1]}.${parts[0]}.`;
    return dateStr;
  }

  const tnum = (t) => Number((t || "").slice(0,5).replace(":", "") || NaN);


  const validateTimeAndLocation = ({
    dateFrom, dateTo, dateMin, dateMax,
    timeFrom, timeTo, timeMin, timeMax,
    subeventId, pin
  }) => {
    if (!dateFrom || !dateTo)  return "Select date interval.";
    if (dateFrom > dateTo)     return "Start date cannot be after end date.";
    if (dateFrom < dateMin || dateTo > dateMax)
      return `Date range must be within ${formatDate(dateMin)} - ${formatDate(dateMax)}.`;

    if (!timeFrom || !timeTo)  return "Select time from and to.";

    if (dateFrom === dateMin && timeMin && timeFrom < timeMin)
      return `Time from cannot be before ${timeMin} on the first day.`;
    if (dateTo === dateMax && timeMax && timeTo > timeMax)
      return `Time to cannot be after ${timeMax} on the last day.`;

    if (dateFrom === dateTo && tnum(timeTo) <= tnum(timeFrom))
      return "End time must be after start time on the same day.";

    if (!subeventId && !pin)
      return "You must pick a location on the event zone map.";

    return "";
  };

  const runValidateTime = (over = {}) => {
    const msg = validateTimeAndLocation({
      dateFrom, dateTo, dateMin, dateMax,
      timeFrom, timeTo, timeMin, timeMax,
      subeventId, pin,
      ...over,
    });
    setError(msg);
  };

  useEffect(() => {
    const ns = Number(newSold);
    if (!Number.isFinite(ns)) { setError("Enter valid number."); return; }
    if (ns > maxSold) setError(`Maximum allowed: ${maxSold}`);
    else if (ns < minSold) setError(`Minimum allowed: ${minSold} (already purchased)`);
    else setError("");
  }, [newSold, maxSold, minSold]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const msg = validateTimeAndLocation({
      dateFrom, dateTo, dateMin, dateMax,
      timeFrom, timeTo, timeMin, timeMax,
      subeventId, pin
    });

    if (msg) return setError(msg);

    try {
      const ns = Number(newSold);
      if (!Number.isFinite(ns)) return setError("Enter valid number.");
      if (ns < minSold) return setError(`Minimum allowed: ${minSold} (already purchased)`);
      if (ns > maxSold) return setError(`Maximum allowed: ${maxSold}`);

      if (!dateFrom || !dateTo) return setError("Select date interval.");
      if (dateFrom > dateTo) return setError("Start date cannot be after end date.");
      if (dateFrom < dateMin || dateTo > dateMax)
        return setError(`Date range must be within ${formatDate(dateMin)} - ${formatDate(dateMax)}.`);

      if (!timeFrom || !timeTo) return setError("Select time from and to.");
      if (dateFrom === dateMin && timeFrom < timeMin)
        return setError(`Time from cannot be before ${timeMin} on the first day.`);
      if (dateTo === dateMax && timeTo > timeMax)
        return setError(`Time to cannot be after ${timeMax} on the last day.`);
      if (dateFrom === dateTo && timeFrom >= timeTo)
        return setError("End time must be after start time on the same day.");

      if (!subeventId && !pin)
        return setError("You must pick a location on the event zone map.");

      let address = reservation.location;
      if (!subeventId && pin) {
        address = await getAddressFromCoords(pin.lat, pin.lng);
      }

      await onUpdate({
        ReservationId: reservation.reservationId || reservation.id,
        Sold: ns,
        Location: address,
        DateFrom: dateFrom,
        DateTo: dateTo,
        TimeFrom: timeFrom,
        TimeTo: timeTo,
        SubeventId: subeventId || null,
        Latitude: pin ? pin.lat : undefined,
        Longitude: pin ? pin.lng : undefined,
      });
    } catch (err) {
      const msg = err?.response?.data || "Failed to update reservation";
      console.error("Update failed", err);
      setError(String(msg));
    }
  };

  useEffect(() => {
    const msg = validateTimeAndLocation({
      dateFrom, dateTo, dateMin, dateMax,
      timeFrom, timeTo, timeMin, timeMax,
      subeventId, pin
    });
    setError(msg);
  }, [dateFrom, dateTo, timeFrom, timeTo, subeventId, pin, dateMin, dateMax, timeMin, timeMax]);

  const isChanged = useMemo(() => {
    const soldChanged   = Number(newSold) !== orig.sold;
    const dateChanged   = normDate(dateFrom) !== orig.dateFrom || normDate(dateTo) !== orig.dateTo;
    const timeChanged   = normTime(timeFrom) !== orig.timeFrom || normTime(timeTo) !== orig.timeTo;
    const subChanged    = (subeventId || "") !== (orig.subeventId || "");
    const pinChanged    = !subeventId && !samePin(pin, orig.pin);
    return soldChanged || dateChanged || timeChanged || subChanged || pinChanged;
  }, [newSold, dateFrom, dateTo, timeFrom, timeTo, subeventId, pin, orig]);

  return (
    <div className="ermodal-bg">
      <div className="ermodal-container">
        <div className="ermodal-titlebar">
          <span className="ermodal-title">Edit Resource Reservation</span>
          <button className="ermodal-close" onClick={onClose}>×</button>
        </div>
        <div className="ermodal-eventinfo">
          {selectedSubevent ? (
            <>
              <span><b>Subevent:</b> {selectedSubevent.name}</span>
              <span>
                <b>Date and time:</b> {formatDate(selectedSubevent.dateFrom)} {selectedSubevent.timeFrom} – {formatDate(selectedSubevent.dateTo)} {selectedSubevent.timeTo}
              </span>
            </>
          ) : (
            <>
              <span><b>Main event:</b> {eventName || "Event"}</span>
              <span>
                <b>Date and time:</b> {formatDate(eventStartDate)} {eventStartTime} – {formatDate(eventEndDate)} {eventEndTime}
              </span>
            </>
          )}
        </div>
        <form onSubmit={handleSubmit}>
          <div className="ermodal-mainrow">
            <div className="ermodal-section">
              <label>Reserved quantity (total)</label>
              <input
                type="number"
                min={minSold}
                max={maxSold}
                value={newSold}
                onChange={e => setNewSold(e.target.value)}
              />
              <div className="ermodal-hint">
                Min: <b>{minSold}</b> (already purchased), Max: <b>{maxSold}</b> (supplier limit)
              </div>

              <label>Assign to subevent</label>
              <select value={subeventId} onChange={e => setSubeventId(e.target.value)}>
                <option value="">Main event</option>
                {subevents.map(s => (
                  <option key={s.id || s._id} value={s.id || s._id}>{s.name}</option>
                ))}
              </select>

              <div className="ermodal-row">
                <div style={{ flex: 1 }}>
                  <label>Date from</label>
                  <input
                    type="date"
                    value={dateFrom}
                    min={dateMin}
                    max={dateMax}
                    onChange={e => {
                      const v = e.target.value;
                      setDateFrom(v);
                      runValidateTime({ dateFrom: v });
                    }}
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
                    min={dateFrom || dateMin}
                    max={dateMax}
                    onChange={e => {
                      const v = e.target.value;
                      setDateTo(v);
                      runValidateTime({ dateTo: v });
                    }}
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

              <div className="ermodal-row">
                <div style={{ flex: 1 }}>
                  <label>Time from</label>
                  <input
                    type="time"
                    value={timeFrom}
                    onChange={e => {
                      const v = e.target.value;
                      setTimeFrom(v);
                      runValidateTime({ timeFrom: v });
                    }}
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
                    onChange={e => {
                      const v = e.target.value;
                      setTimeTo(v);
                      runValidateTime({ timeTo: v });
                    }}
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

              <div className="ermodal-row" style={{marginTop: 8, fontSize: 13, color: "#444"}}>
                <div style={{flex: 1}}>
                  <div><b>Currently reserved (sold):</b> {orig.sold}</div>
                  <div><b>Purchased by users:</b> {purchased}</div>
                  <div><b>Remaining to users (amount):</b> {orig.amount}</div>
                </div>
              </div>
            </div>

            <div className="ermodal-section ermodal-map-section">
              <label style={{ marginBottom: 6 }}>
                {subeventId ? "Location (readonly)" : "Edit location (pick pin)"}
              </label>
              <div className="ermodal-mapcont" style={{ height: "320px", width: "100%" }}>
                <MapContainer
                  center={pin || eventZoneCenter}
                  zoom={15}
                  style={{ height: "320px", width: "100%" }}
                >
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <CenterMapOnPin pin={pin} />
                  {subeventId ? (
                    pin && <Marker position={[pin.lat, pin.lng]} />
                  ) : (
                    <PinSelector
                      zoneCenter={eventZoneCenter}
                      zoneRadius={
                        typeof eventZoneRadius === "number" && !isNaN(eventZoneRadius)
                          ? eventZoneRadius
                          : 200
                      }
                      pin={pin}
                      setPin={setPin}
                      setError={setError}
                    />
                  )}
                  <Circle
                    center={eventZoneCenter}
                    radius={eventZoneRadius || 200}
                    pathOptions={{ color: "#295bec", fillOpacity: 0.15 }}
                  />
                </MapContainer>
              </div>
            </div>
          </div>

          {error && <div className="ermodal-error">{error}</div>}

          <div className="ermodal-actions">
            <button type="button" className="ermodal-btn ermodal-cancel" onClick={onClose}>Cancel</button>
            <button type="submit" className="ermodal-btn ermodal-save" disabled={!isChanged || !!error}>
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}