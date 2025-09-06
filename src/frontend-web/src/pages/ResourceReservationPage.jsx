import React, { useState, useMemo, useEffect } from "react";
import "./ResourceReservationPage.css";
import { MapContainer, TileLayer, Marker, Circle, useMapEvents } from "react-leaflet";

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

async function getAddressFromCoords(lat, lng) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;
  const res = await fetch(url);
  const data = await res.json();
  return data.display_name || "";
}

function ReadOnlyPinMap({ center }) {
  if (!center) return null;
  return (
    <MapContainer
      center={center}
      zoom={15}
      style={{ height: "200px", width: "100%" }}
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Marker position={[center.lat, center.lng]} />
    </MapContainer>
  );
}

function fmtDate(d) {
  if (!d) return "-";
  const [y, m, day] = d.split("T")[0].split("-");
  return `${day}.${m}.${y}.`;
}

function fmtTime(t) {
  if (!t) return "--:--";
  const [h, m] = t.split(":");
  return `${h.padStart(2, "0")}:${m.padStart(2, "0")}h`;
}

function fmtRange(dateFrom, dateTo, timeFrom, timeTo) {
  return `${fmtDate(dateFrom)} ${fmtTime(timeFrom)} – ${fmtDate(dateTo)} ${fmtTime(timeTo)}`;
}

function toAmPm(time) {
  if (!time) return "";
  let [h, m] = time.split(":");
  h = Number(h);
  const ampm = h >= 12 ? "PM" : "AM";
  let h12 = h % 12 || 12;
  return `${h12}:${m} ${ampm}`;
}

export default function ResourceReservationPage({
  open,
  onClose,
  onAdd,
  resourceTypes,
  suppliers,
  eventId,
  subevents = [],
  eventName,
  eventStartDate,
  eventEndDate,
  eventStartTime,
  eventEndTime,
  eventZoneCenter,
  eventZoneRadius,
  lockedSubeventId = null,
  lockedSubevent = null,
}) {
  const [type, setType] = useState("");
  const [description, setDescription] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [amount, setAmount] = useState("");
  const [timeFrom, setTimeFrom] = useState("");
  const [timeTo, setTimeTo] = useState("");
  const [subeventId, setSubeventId] = useState(lockedSubeventId || "");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [error, setError] = useState("");
  const [pin, setPin] = useState(null);
  const [showNotif, setShowNotif] = useState(false);

  const [isForPurchase, setIsForPurchase] = useState(false);
  const [isFree, setIsFree] = useState(false);
  const [price, setPrice] = useState("");
  

  useEffect(() => {
    if (showNotif) {
      const timer = setTimeout(() => {
        setShowNotif(false);
        onClose();
      }, 1100);
      return () => clearTimeout(timer);
    }
  }, [showNotif, onClose]);

  useEffect(() => {
    if (subeventId) {
      const sub = subevents.find(s => (s.id || s._id) === subeventId);
      if (sub && sub.latitude && sub.longitude)
        setPin({ lat: sub.latitude, lng: sub.longitude });
      else setPin(null);
    } else setPin(null);
  }, [subeventId, subevents]);

  useEffect(() => {
    if (lockedSubevent) {
      setSubeventId(lockedSubevent.id);
      setPin({ lat: lockedSubevent.latitude, lng: lockedSubevent.longitude });
    }
  }, [lockedSubevent]);

  const selectedSubevent = lockedSubevent
  ? lockedSubevent
  : subevents.find(s => s.id === subeventId || s._id === subeventId);
  const dateMin = selectedSubevent ? selectedSubevent.dateFrom : eventStartDate;
  const dateMax = selectedSubevent ? selectedSubevent.dateTo : eventEndDate;
  const timeMin = selectedSubevent ? selectedSubevent.timeFrom : eventStartTime;
  const timeMax = selectedSubevent ? selectedSubevent.timeTo : eventEndTime;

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const resourceId = getResourceId(type, supplierId, description);

    if (!type) return setError("Select resource type.");
    if (!description) return setError("Select description.");
    if (!supplierId) return setError("Select supplier.");
    if (!amount || isNaN(amount) || Number(amount) < 1 || Number(amount) > maxAmount)
      return setError("Enter valid amount of resource.");
    if (!dateFrom || !dateTo) return setError("Select date interval.");
    if (dateFrom > dateTo) return setError("Start date cannot be after end date.");
    if (dateFrom < dateMin || dateTo > dateMax)
      return setError(`Date range must be within ${formatDate(dateMin)} - ${formatDate(dateMax)}.`);
    if (!timeFrom || !timeTo) return setError("Select time from and to.");

    if (dateFrom === dateTo && timeFrom && timeTo) {
      const start = Number(timeFrom.replace(':', ''));
      const end = Number(timeTo.replace(':', ''));
      if (end <= start) {
        return setError("Time to must be after time from.");
      }
    }

    if (dateFrom === dateMin && timeFrom && timeMin && timeFrom < timeMin) {
      return setError(`Time from cannot be before ${toAmPm(timeMin)} (${timeMin}) on the first day.`);
    }

    if (dateTo === dateMax && timeTo && timeMax && timeTo > timeMax) {
      return setError(`Time to cannot be after ${toAmPm(timeMax)} (${timeMax}) on the last day.`);
    }

    if (!subeventId && !pin)
      return setError("You must pick a location on the event zone map.");

    if (isForPurchase && !isFree && (!price || isNaN(price) || Number(price) <= 0))
      return setError("Enter valid price (minimum 1).");

    let latitude = null;
    let longitude = null;
    let location = "";

    if (lockedSubevent) {
      latitude = lockedSubevent.latitude;
      longitude = lockedSubevent.longitude;
      location  = lockedSubevent.location;
    }
    else if (subeventId) {
      const sub = subevents.find(s => (s.id || s._id) === subeventId);
      if (!sub) return setError("Selected subevent not found!");
      latitude = sub.latitude;
      longitude = sub.longitude;
      location = sub.location;
    } else if (pin) {
      latitude = pin.lat;
      longitude = pin.lng;
      location = await getAddressFromCoords(pin.lat, pin.lng);
      if (!location) return setError("Failed to resolve address!");
    } else {
      return setError("You must select a location!");
    }

    onAdd({
      resourceId,
      amount: Number(amount),
      location,
      latitude,
      longitude,
      timeFrom,
      timeTo,
      subeventId: lockedSubevent ? lockedSubevent.id : (subeventId || null),
      dateFrom,
      dateTo,
      isForPurchase,
      isFree,
      price: isForPurchase ? (isFree ? 0 : Number(price)) : undefined,
    });

    onClose();
  };

  return (
    <div className="rrp-bg">
      <div className="rrp-container">
        <div className="rrp-titlebar">
          <span className="rrp-title">Add Resource to Event</span>
          <button className="rrp-close" onClick={onClose}>×</button>
        </div>

        <div className="rrp-headerbox">
          <div className="rrp-headericon">➕</div>
          <div>
            <div className="rrp-headertitle">Add Resource to Event</div>
            <div className="rrp-headersub">
              Select the resource type, supplier, and fill in the details to add a new resource reservation for <b>{eventName}</b>.
            </div>
          </div>
        </div>
        <div className="rrp-eventinfo">
          {selectedSubevent ? (
            <>
              <span><b>Subevent:</b> {selectedSubevent.name}</span>
              <span>
                <b>Date and time:</b> {fmtRange(
                  selectedSubevent.dateFrom,
                  selectedSubevent.dateTo,
                  selectedSubevent.timeFrom,
                  selectedSubevent.timeTo
                )}
              </span>
            </>
          ) : (
            <>
              <span><b>Main event:</b> {eventName}</span>
              <span>
                <b>Date and time:</b> {fmtRange(
                  eventStartDate,
                  eventEndDate,
                  eventStartTime,
                  eventEndTime
                )}
              </span>
            </>
          )}
        </div>

        <div className="rrp-maincontent">
          <div className="rrp-mainrow">
            <div className="rrp-section">
              <label>Resource type</label>
              <select value={type} onChange={e => { setType(e.target.value); setSupplierId(""); setDescription(""); setAmount(""); }}>
                <option value="">Resource type</option>
                {resourceTypes.map(rt => <option key={rt} value={rt}>{rt}</option>)}
              </select>
              <label>Supplier</label>
              <select value={supplierId} onChange={e => { setSupplierId(e.target.value); setDescription(""); setAmount(""); }} disabled={!type}>
                <option value="">Select supplier</option>
                {filteredSuppliers.map(s => {
                  const resources = (s.resources || []).filter(r => r.type === type);
                  const available = resources.reduce((sum, r) => sum + (r.availableAmount ?? 0), 0);
                  return <option key={s.supplierId} value={s.supplierId}>{s.name} ({available} available)</option>;
                })}
              </select>
              <label>Description</label>
              <select value={description} onChange={e => setDescription(e.target.value)} disabled={!supplierId}>
                <option value="">Select description</option>
                {descriptions.map(desc => {
                  const sup = suppliers.find(s => s.supplierId === supplierId);
                  const res = (sup.resources || []).find(r => r.type === type && r.description === desc);
                  const available = res?.availableAmount ?? 0;
                  return <option key={`${type}-${supplierId}-${desc}`} value={desc}>{desc} ({available} available)</option>;
                })}
              </select>
              <label>Amount</label>
              <input type="number" min="1" max={maxAmount} value={amount} disabled={!description} onChange={e => setAmount(e.target.value)} placeholder={`Amount (max ${maxAmount})`} />
            </div>
            <div className="rrp-section">
              <label>Assign to subevent</label>
              <select value={subeventId} onChange={e => setSubeventId(e.target.value)} disabled={!!lockedSubevent}>
                {!lockedSubevent && <option value="">Main event ({eventName})</option>}
                {lockedSubevent
                  ? <option value={lockedSubevent.id}>{lockedSubevent.name}</option>
                  : subevents.map(s => <option key={s.id || s._id} value={s.id || s._id}>{s.name}</option>)
                }
              </select>
              <div className="rrp-row">
                <div style={{ flex: 1 }}>
                  <label>Date from</label>
                <input
                  type="date"
                  value={dateFrom}
                  min={dateMin}
                  max={dateMax}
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
                    min={dateFrom || dateMin}
                    max={dateMax}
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
              <div className="rrp-row">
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
            </div>
          </div>
          <label>Resource location</label>
          <div className="rrp-mapcont">
            {(lockedSubevent || subeventId) ? (
              <ReadOnlyPinMap center={{
                lat: (lockedSubevent?.latitude) ?? (selectedSubevent?.latitude),
                lng: (lockedSubevent?.longitude) ?? (selectedSubevent?.longitude)
              }} />
            ) : (
              <MapContainer
                center={eventZoneCenter}
                zoom={15}
                style={{ height: "200px", width: "100%" }}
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
            )}
          </div>
          <div className="rrp-purchase-row">
            <label>
              <input
                type="checkbox"
                checked={isForPurchase}
                onChange={e => {
                  const v = e.target.checked;
                  setIsForPurchase(v);
                  if (!v) {           
                    setIsFree(false);  
                    setPrice(0);      
                  }
                }}
              />
              {" "}Resource is available for purchase
            </label>
            <label>
              <input type="checkbox" checked={isFree} onChange={e => setIsFree(e.target.checked)} disabled={!isForPurchase} />
              {" "}Resource is free (for users)
            </label>
            <input type="number" min="1" step="1" placeholder="Price ($)" value={price} onChange={e => setPrice(e.target.value)} disabled={!isForPurchase || isFree} style={{ width: 120, marginLeft: 18, opacity: (!isForPurchase || isFree) ? 0.65 : 1 }} />
          </div>
          {error && <div className="rrp-error">{error}</div>}
          <div className="rrp-actions">
            <button type="button" className="rrp-btn rrp-cancel" onClick={onClose}>Cancel</button>
            <button type="submit" className="rrp-btn rrp-add" onClick={handleSubmit}>Add resource</button>
          </div>
        </div>
        {showNotif && <div className="rrp-toast">Resource added!</div>}
      </div>
    </div>
  );
}