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
  const [amount, setAmount] = useState(reservation.amount || "");
  const [timeFrom, setTimeFrom] = useState(reservation.timeFrom || "");
  const [timeTo, setTimeTo] = useState(reservation.timeTo || "");
  const [subeventId, setSubeventId] = useState(reservation.subeventId || "");
  const [dateFrom, setDateFrom] = useState(reservation.dateFrom || "");
  const [dateTo, setDateTo] = useState(reservation.dateTo || "");
  const [pin, setPin] = useState(
    reservation.latitude && reservation.longitude
      ? { lat: reservation.latitude, lng: reservation.longitude }
      : reservation.location && reservation.location.split(",").length === 2
        ? {
            lat: Number(reservation.location.split(",")[0]),
            lng: Number(reservation.location.split(",")[1]),
          }
        : null
  );
  const [error, setError] = useState("");
  const [isForPurchase, setIsForPurchase] = useState(reservation.isForPurchase || false);
  const [isFree, setIsFree] = useState(reservation.isFree || false);
  const [price, setPrice] = useState(
    reservation.price !== null && reservation.price !== undefined ? reservation.price : ""
  );

  useEffect(() => {
    if (subeventId) {
      const sub = subevents.find(s => (s.id || s._id) === subeventId);
      if (sub && sub.latitude && sub.longitude)
        setPin({ lat: sub.latitude, lng: sub.longitude });
      else setPin(null);
    } 
    else 
    {
      if (reservation.latitude && reservation.longitude)
        setPin({ lat: reservation.latitude, lng: reservation.longitude });
      else if (reservation.location && reservation.location.split(",").length === 2)
        setPin({
          lat: Number(reservation.location.split(",")[0]),
          lng: Number(reservation.location.split(",")[1]),
        });
      else setPin(null);
    }
  }, [subeventId, subevents, reservation]);

  const selectedSubevent = subevents.find(s => (s.id || s._id) === subeventId);
  const dateMin = selectedSubevent ? selectedSubevent.dateFrom : eventStartDate;
  const dateMax = selectedSubevent ? selectedSubevent.dateTo : eventEndDate;
  const timeMin = selectedSubevent ? selectedSubevent.timeFrom : (eventStartTime || "00:00");
  const timeMax = selectedSubevent ? selectedSubevent.timeTo : (eventEndTime || "23:59");

  const reservedExceptCurrent = resources
  .filter(
    r =>
      r.resourceId === reservation.resourceId &&
      r.reservationId !== reservation.reservationId
  )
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
  }, [amount, maxAmount]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try 
    {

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
    }
      catch (err) {
      console.error("Update failed", err);
      setError("Failed to update reservation");
    }
  
  };

  const isChanged = useMemo(() => {
    if (
      Number(amount) !== Number(reservation.amount) ||
      timeFrom !== reservation.timeFrom ||
      timeTo !== reservation.timeTo ||
      (subeventId || "") !== (reservation.subeventId || "") ||
      dateFrom !== reservation.dateFrom ||
      dateTo !== reservation.dateTo ||
      (!subeventId &&
        ((pin && (!reservation.location || `${pin.lat},${pin.lng}` !== reservation.location)) ||
        (!pin && reservation.location))) ||
      isForPurchase !== reservation.isForPurchase ||
      isFree !== reservation.isFree ||
      (isForPurchase && Number(price) !== Number(reservation.price))
    ) 
    {
      return true;
    }
    return false;
  }, [
    amount,
    timeFrom,
    timeTo,
    subeventId,
    dateFrom,
    dateTo,
    pin,
    isForPurchase,
    isFree,
    price,
    reservation,
  ]);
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