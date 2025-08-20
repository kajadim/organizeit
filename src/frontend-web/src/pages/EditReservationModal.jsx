import React, { useEffect, useState, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Circle, useMapEvents, useMap } from "react-leaflet";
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
    };
  }, [reservation]);

  // state (inicijalno normalizovan)
  const [amount, setAmount] = useState(orig.amount || "");
  const [timeFrom, setTimeFrom] = useState(orig.timeFrom);
  const [timeTo, setTimeTo] = useState(orig.timeTo);
  const [subeventId, setSubeventId] = useState(orig.subeventId);
  const [dateFrom, setDateFrom] = useState(orig.dateFrom);
  const [dateTo, setDateTo] = useState(orig.dateTo);
  const [pin, setPin] = useState(orig.pin);
  const [error, setError] = useState("");
  const [isForPurchase, setIsForPurchase] = useState(orig.isForPurchase);
  const [isFree, setIsFree] = useState(orig.isFree);
  const [price, setPrice] = useState(orig.price ?? "");

  useEffect(() => {
    if (open) {
      setAmount(orig.amount || "");
      setTimeFrom(orig.timeFrom);
      setTimeTo(orig.timeTo);
      setSubeventId(orig.subeventId);
      setDateFrom(orig.dateFrom);
      setDateTo(orig.dateTo);
      setPin(orig.pin);
      setIsForPurchase(orig.isForPurchase);
      setIsFree(orig.isFree);
      setPrice(orig.price ?? "");
      setError("");
    }
  }, [open, orig]);

  useEffect(() => {
    if (subeventId) {
      const sub = subevents.find(s => (s.id || s._id) === subeventId);
      if (sub && sub.latitude && sub.longitude) setPin({ lat: sub.latitude, lng: sub.longitude });
      else setPin(null);
    } else {
      setPin(orig.pin || null);
    }
  }, [subeventId, subevents]);

  const selectedSubevent = subevents.find(s => (s.id || s._id) === subeventId);
  const dateMin = selectedSubevent ? selectedSubevent.dateFrom : eventStartDate;
  const dateMax = selectedSubevent ? selectedSubevent.dateTo : eventEndDate;
  const timeMin = selectedSubevent ? selectedSubevent.timeFrom : (eventStartTime || "00:00");
  const timeMax = selectedSubevent ? selectedSubevent.timeTo : (eventEndTime || "23:59");

  const reservedExceptCurrent = resources
    .filter(r => r.resourceId === reservation.resourceId && r.reservationId !== reservation.reservationId)
    .reduce((sum, r) => sum + (r.amount || 0), 0);

  const maxAmount = (reservation.totalAmount || 0) - reservedExceptCurrent;

  if (!open) return null;

  function formatDate(dateStr) {
    if (!dateStr) return "-";
    let parts = typeof dateStr === "string" ? dateStr.split("T")[0].split("-") : [];
    if (parts.length === 3) return `${parts[2]}.${parts[1]}.${parts[0]}.`;
    return dateStr;
  }

  useEffect(() => {
    if (Number(amount) > maxAmount) {
      setError(`Maximum allowed: ${maxAmount}`);
    } else if (error && error.startsWith("Maximum allowed")) {
      setError("");
    }
  }, [amount, maxAmount, error]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      if (!amount || isNaN(amount) || Number(amount) < 1)
        return setError("Enter valid amount.");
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

      if (isForPurchase && !isFree && (!price || isNaN(price) || Number(price) <= 0))
        return setError("Enter valid price for paid resource.");

      let address = reservation.location;
      if (!subeventId && pin) {
        address = await getAddressFromCoords(pin.lat, pin.lng);
      }

      await onUpdate({
        ReservationId: reservation.reservationId || reservation.id,
        Amount: Number(amount),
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
      console.error("Update failed", err);
      setError("Failed to update reservation");
    }
  };

  const isChanged = useMemo(() => {
    const amountChanged = Number(amount) !== orig.amount;
    const dateChanged   = normDate(dateFrom) !== orig.dateFrom || normDate(dateTo) !== orig.dateTo;
    const timeChanged   = normTime(timeFrom) !== orig.timeFrom || normTime(timeTo) !== orig.timeTo;
    const subChanged    = (subeventId || "") !== (orig.subeventId || "");
    const pinChanged    = !subeventId && !samePin(pin, orig.pin);
    const flagsChanged  = (isForPurchase !== orig.isForPurchase) || (isFree !== orig.isFree);
    const priceChanged  = isForPurchase ? (Number(price || 0) !== Number(orig.price || 0)) : false;

    return amountChanged || dateChanged || timeChanged || subChanged || pinChanged || flagsChanged || priceChanged;
  }, [amount, dateFrom, dateTo, timeFrom, timeTo, subeventId, pin, isForPurchase, isFree, price, orig]);

  return (
    <div className="ermodal-bg">
      <div className="ermodal-container">
        <div className="ermodal-titlebar">
          <span className="ermodal-title">Edit Resource Reservation</span>
          <button className="ermodal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="ermodal-mainrow">
            <div className="ermodal-section">
              <label>Amount</label>
              <input
                type="number"
                min="1"
                max={maxAmount}
                value={amount}
                onChange={e => setAmount(e.target.value)}
              />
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
                  <input type="date" value={dateFrom} min={dateMin} max={dateMax} onChange={e => setDateFrom(e.target.value)} />
                </div>
                <div style={{ flex: 1 }}>
                  <label>Date to</label>
                  <input type="date" value={dateTo} min={dateFrom || dateMin} max={dateMax} onChange={e => setDateTo(e.target.value)} />
                </div>
              </div>
              <div className="ermodal-row">
                <div style={{ flex: 1 }}>
                  <label>Time from</label>
                  <input type="time" value={timeFrom} onChange={e => setTimeFrom(e.target.value)} />
                </div>
                <div style={{ flex: 1 }}>
                  <label>Time to</label>
                  <input type="time" value={timeTo} onChange={e => setTimeTo(e.target.value)} />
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
            <button type="submit" className="ermodal-btn ermodal-save" disabled={!isChanged}>
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}