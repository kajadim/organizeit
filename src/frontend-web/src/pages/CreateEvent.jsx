import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api";
import "./CreateEvent.css";
import logo from "../photos/logo.png";
import { MapContainer, TileLayer, Marker, Circle, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import LocationSearchBar from "./LocationSearchBar";
import { MapAutoCenter } from "./MapAutoCenter";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "/photos/marker-icon-2x.png",
  iconUrl: "/photos/marker-icon.png",
  shadowUrl: "/photos/marker-shadow.png",
});

function getCityFromAddress(address) {
  return (
    address.city ||
    address.town ||
    address.village ||
    address.hamlet ||
    address.municipality ||
    address.county ||
    address.state ||
    ""
  );
}

function todayLocalISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function nowHHMM() {
  const d = new Date();
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

function CircleSelector({ center, setCenter, radius, onMapClick }) {
  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      setCenter({ lat, lng });
      onMapClick?.({ lat, lng });
    }
  });

  if (!center) return null;

  return (
    <>
      <Marker
        position={[center.lat, center.lng]}
        draggable={true}
        eventHandlers={{
          dragend: (e) => {
            const { lat, lng } = e.target.getLatLng();
            setCenter({ lat, lng });
            onMapClick?.({ lat, lng });
          }
        }}
      />
      <Circle
        center={[center.lat, center.lng]}
        radius={radius}
        pathOptions={{ color: "#295bec" }}
      />
    </>
  );
}
async function getAddressFromCoords(lat, lng) {
  const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`);
  if (!res.ok) return {};
  return await res.json();
}

const EVENT_TYPES = ["Protest", "Utakmica", "Festival", "Koncert", "Ostalo"];

export default function CreateEvent() {

  const { id } = useParams();

  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    type: "",
    description: "",
    location: "",
    freeEvent: false,
    startDate: "",
    startTime: "",
    endDate: "",
    endTime: "",
    ticketTypes: [{ type: "", price: "", quantity: "" }],
  });

  const [zoneCenter, setZoneCenter] = useState(null);
  const [zoneRadius, setZoneRadius] = useState(300);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [todayISO, setTodayISO] = useState(() => todayLocalISO());
  const [nowTime, setNowTime] = useState(() => nowHHMM());
  const [searchValue, setSearchValue] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const fileInputRef = useRef(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageError, setImageError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (imagePreview?.startsWith("blob:")) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

   useEffect(() => {
    const intId = setInterval(() => {
      setNowTime(nowHHMM());
      setTodayISO(todayLocalISO());
    }, 60 * 1000);
    return () => clearInterval(intId);
  }, []);

  const validateImage = (file) => {
    if (!file) return "No file selected.";
    if (!file.type.startsWith("image/")) return "File must be an image.";
    const maxMB = 7;
    if (file.size > maxMB * 1024 * 1024) return `Image must be ≤ ${maxMB} MB.`;
    return "";
  };

  const applyImageFile = (file) => {
    const err = validateImage(file);
    if (err) {
      setImageError(err);
      setImageFile(null);
      setImagePreview(null);
      return;
    }
    setImageError("");
    setImageFile(file);
    const url = URL.createObjectURL(file);
    setImagePreview(url);
  };

  const handlePrettyImageChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    applyImageFile(f);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (!f) return;
    applyImageFile(f);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const clearImage = () => {
    setImageFile(null);
    if (imagePreview?.startsWith("blob:")) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
    setImageError("");
  };

  const handleMapClick = async ({ lat, lng }) => {
    setZoneCenter({ lat, lng });
    try {
      const result = await getAddressFromCoords(lat, lng);
      const grad = getCityFromAddress(result.address || {});
      setForm(f => ({ ...f, location: grad }));
      setSearchValue(result.display_name || grad);
    } catch {}
  };

  const handleChange = (e) => {
    const { name, value, checked } = e.target;
    setForm((prev) => {
      if (name === "freeEvent") {
        return {
          ...prev,
          freeEvent: checked,
          ticketTypes: checked ? [] : prev.ticketTypes.length ? prev.ticketTypes : [{ type: "", price: "", quantity: "" }],
        };
      }
      return { ...prev, [name]: value };
    });
  };

   const handleTicketChange = (index, e) => {
    const newTickets = form.ticketTypes.map((t, i) =>
      i === index ? { ...t, [e.target.name]: e.target.value } : t
    );
    setForm({ ...form, ticketTypes: newTickets });
  };


  const addTicketType = () =>
    setForm({
      ...form,
      ticketTypes: [...form.ticketTypes, { type: "", price: "", quantity: "" }],
    });

  const removeTicketType = (index) =>
    setForm({
      ...form,
      ticketTypes: form.ticketTypes.filter((_, i) => i !== index),
    });

  const validateFields = () => {
    let errors = {};
    if (!form.name.trim()) errors.name = "Event name is required.";
    if (!form.type.trim()) errors.type = "Event type is required.";
    if (!form.description.trim()) errors.description = "Description is required.";
    if (!form.location.trim()) errors.location = "Location is required.";
    if (!zoneCenter) errors.zone = "You must select the event zone on the map!";
    if (!form.startDate) errors.startDate = "Start date is required.";
    if (!form.startTime) errors.startTime = "Start time is required.";
    if (!form.endDate) errors.endDate = "End date is required.";
    if (!form.endTime) errors.endTime = "End time is required.";

    if (!form.freeEvent) {
      form.ticketTypes.forEach((t, index) => {
        const priceNum = Number(t.price);
        const qtyNum = Number(t.quantity);

        if (!t.type.trim()) {
          errors[`ticket-type-${index}`] = "Type required";
        }

        if (Number.isNaN(priceNum) || priceNum < 0) {
          errors[`ticket-price-${index}`] = "Price must be ≥ 0";
        }

        if (
          Number.isNaN(qtyNum) ||
          qtyNum < 1 ||
          qtyNum > 1_000_000
        ) {
          errors[`ticket-quantity-${index}`] = "Amount must be 1–1,000,000";
        }
      });
    }

    if (form.startDate && form.endDate) {
      const startDate = new Date(form.startDate + "T" + (form.startTime || "00:00"));
      const endDate = new Date(form.endDate + "T" + (form.endTime || "23:59"));

      if (form.startDate === form.endDate) {
        if (form.startTime && form.endTime) {
          const [sh, sm] = form.startTime.split(":").map(Number);
          const [eh, em] = form.endTime.split(":").map(Number);
          const startMinutes = sh * 60 + sm;
          const endMinutes = eh * 60 + em;
          if (endMinutes <= startMinutes) {
            errors.endTime = "End time must be after start time.";
          }
        }
      } 
      else 
      {
        if (endDate < startDate) {
          errors.endDate = "End date cannot be before start date.";
        }
      }
    }

    const startDT = new Date(`${form.startDate}T${form.startTime}`);
    const now = new Date();
    if (startDT < now) {
      errors.startTime = "Start cannot be in the past.";
    }

    return errors;
  };

  const handleSubmit = async (e) => {

    e.preventDefault();
    if (submitting) return;

    const errors = validateFields();

    setFieldErrors(errors);
    
    if (Object.keys(errors).length > 0) {
      setError("Fill all required fields correctly.");
      return;
    }

    setError("");
    setSubmitting(true);
    
    try {
      const fd = new FormData();

      fd.append("OrganizerId", id);
      fd.append("Name", form.name);
      fd.append("Type", form.type);
      fd.append("Description", form.description);
      fd.append("Location", form.location);
      fd.append("Latitude", String(zoneCenter.lat));
      fd.append("Longitude", String(zoneCenter.lng));
      fd.append("ZoneRadius", String(zoneRadius));
      fd.append("StartDate", form.startDate);
      fd.append("StartTime", form.startTime);
      fd.append("EndDate", form.endDate);
      fd.append("EndTime", form.endTime);
      fd.append("IsFree", String(!!form.freeEvent));

      if (imageFile) {
        fd.append("Image", imageFile);
      }

      const eventRes = await api.post("/events", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const newEventId = eventRes.data.eventId;
      if (!form.freeEvent) {
        const ticketPayloads = form.ticketTypes.map((t) => {
          const price = Math.max(0, Number.isFinite(+t.price) ? +t.price : 0);
          let quantity = parseInt(t.quantity, 10);
          if (!Number.isFinite(quantity)) quantity = 1;
          quantity = Math.min(1_000_000, Math.max(1, quantity));
          return {
            eventId: newEventId,
            type: t.type,
            price,
            quantity,
            sold: 0,
          };
        });
        await api.post("/ticket-types", ticketPayloads);
      }
      navigate(`/organizer/${id}`);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create event.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="event-header">
        <button className="icon-btn" onClick={() => navigate(-1)} title="Back">
          <svg width="32" height="25" fill="none"><path d="M22 16H10M10 16l6-6m-6 6 6 6" stroke="#262878" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        <img src={logo} alt="logo" className="main-logo" />
        <span style={{ color: "#0623ed" }}>New event</span>
      </div>

      <div className="create-event-container">
        <form onSubmit={handleSubmit} noValidate>
          <div className="card">
            <div className="section-title">Basic information</div>
            <div className="section-desc">Enter basic information about the event</div>

            <div className="basic-grid">
              <div className="input-group">
                <label className="input-label">Event name</label>
                <input name="name" className="input" value={form.name} onChange={handleChange} autoComplete="off" placeholder="Event name..." />
                {fieldErrors.name && <div className="input-error">{fieldErrors.name}</div>}
              </div>
              <div className="input-group">
                <label className="input-label">Event type</label>
                <select
                  name="type"
                  className="input"
                  value={form.type}
                  onChange={handleChange}
                >
                  <option value="">Choose type…</option>
                  {EVENT_TYPES.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                {fieldErrors.type && <div className="input-error">{fieldErrors.type}</div>}
              </div>
            </div>

            <div className="input-group event-desc-area" style={{ marginTop: 10 }}>
              <label className="input-label">Event description</label>
              <textarea name="description" className="input" value={form.description} onChange={handleChange} maxLength={1000} autoComplete="off" placeholder="Write event description..." />
              {fieldErrors.description && <div className="input-error">{fieldErrors.description}</div>}
            </div>

            <div className="input-group" style={{ marginTop: 10 }}>
              <label className="input-label">Cover image (optional)</label>

              <div
                className={"image-uploader" + (imagePreview ? " has-image" : "")}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onClick={() => {
                  if (!imagePreview) fileInputRef.current?.click();
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (!imagePreview && (e.key === "Enter" || e.key === " ")) {
                    fileInputRef.current?.click();
                  }
                }}
                title={imagePreview ? "Cover preview" : "Drag & drop or click to upload"}
              >
                {!imagePreview ? (
                  <div className="image-uploader__empty">
                    <svg width="36" height="36" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M19 21H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h3l2-2h4l2 2h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2zM8 13l2.5 3 3.5-5 4 6H6l2-4z" fill="#295bec" opacity="0.75"/>
                    </svg>
                    <div className="image-uploader__title">Drop image here or click to upload</div>
                    <div className="image-uploader__hint">JPG, PNG, WEBP • up to 7MB</div>
                  </div>
                ) : (
                  <div className="image-uploader__preview">
                    <img src={imagePreview} alt="cover preview" />
                    <div className="image-uploader__actions">
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={(e) => {
                          e.stopPropagation();      
                          fileInputRef.current?.click(); 
                        }}
                      >
                        Change
                      </button>
                      <button
                        type="button"
                        className="btn-ghost red"
                        onClick={(e) => {
                          e.stopPropagation(); 
                          clearImage();        
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePrettyImageChange}
                style={{ display: "none" }}
              />

              {imageError && <div className="input-error" style={{ marginTop: 8 }}>{imageError}</div>}
              <div className="click" style={{ marginTop: 6 }}>
                Tip: Widescreen (16:9) looks best in event listings.
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 28, marginTop: 14, marginBottom: 14 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div className="input-group">
                  <label className="input-label">Location (search or click on map)</label>
                  <LocationSearchBar
                    value={searchValue}
                    setValue={setSearchValue}
                    onSelect={loc => {
                      const grad = getCityFromAddress(loc.address);
                      setForm(f => ({ ...f, location: grad }));
                      setZoneCenter({ lat: Number(loc.lat), lng: Number(loc.lon) });
                    }}
                  />
                  <input
                    name="location"
                    className="input"
                    value={form.location}
                    onChange={handleChange}
                    autoComplete="off"
                    placeholder="Location..."
                    style={{ marginTop: 7 }}
                  />
                  {fieldErrors.location && <div className="input-error">{fieldErrors.location}</div>}
                </div>
                <div className="date-row" style={{ marginTop: 10, marginBottom: 0 }}>
                  <div className="date-time-col">
                    <label className="input-label">Start date</label>
                    <input
                      name="startDate"
                      className="date-input"
                      type="date"
                      min={todayISO}
                      value={form.startDate}
                      onInput={(e) => {
                        let parts = e.target.value.split("-");
                        if (parts[0] && parts[0].length > 4) {
                          parts[0] = parts[0].slice(0, 4);
                          e.target.value = parts.join("-");
                        }
                      }}
                      onChange={handleChange}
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

                    {fieldErrors.startDate && <div className="input-error">{fieldErrors.startDate}</div>}
                  </div>
                  <div className="date-time-col">
                    <label className="input-label">Start time</label>
                    <input
                      name="startTime"
                      className="time-input"
                      type="time"
                      value={form.startTime}
                      onChange={handleChange}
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

                    {fieldErrors.startTime && <div className="input-error">{fieldErrors.startTime}</div>}
                  </div>
                  <div className="date-time-col">
                    <label className="input-label">End date</label>
                    <input
                      name="endDate"
                      className="date-input"
                      type="date"
                      min={form.startDate || todayISO}
                      value={form.endDate}
                      onInput={(e) => {
                        let parts = e.target.value.split("-");
                        if (parts[0] && parts[0].length > 4) {
                          parts[0] = parts[0].slice(0, 4);
                          e.target.value = parts.join("-");
                        }
                      }}
                      onChange={handleChange}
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

                    {fieldErrors.endDate && <div className="input-error">{fieldErrors.endDate}</div>}
                  </div>
                  <div className="date-time-col">
                    <label className="input-label">End time</label>
                    <input
                      name="endTime"
                      className="time-input"
                      type="time"
                      value={form.endTime}
                      onChange={handleChange}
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

                    {fieldErrors.endTime && <div className="input-error">{fieldErrors.endTime}</div>}
                  </div>
                </div>
                <div className="row-inline" style={{ marginTop: 0, alignItems: "flex-start" }}>
                  <div className="input-group" style={{ marginBottom: 0, marginLeft: 18 }}>
                    <label className="input-label" htmlFor="freeEvent">Pricing</label>

                    <label className="custom-checkbox-wrapper" htmlFor="freeEvent" style={{ marginTop: 4 }}>
                      <span
                        className={"custom-checkbox" + (form.freeEvent ? " custom-checkbox-checked" : "")}
                      >
                        <input
                          id="freeEvent"
                          type="checkbox"
                          name="freeEvent"
                          checked={form.freeEvent}
                          onChange={handleChange}
                          aria-describedby="freeEventHelp"
                        />
                        <svg viewBox="0 0 20 20">
                          <polyline
                            points="4 11 8 15 16 6"
                            fill="none"
                            stroke="white"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>

                      <span className="free-event">Event is free</span>
                    </label>

                    <div id="freeEventHelp" className="free-event-subtext">
                      Check if the event is free (no paid ticket types will be created).
                    </div>
                  </div>
                </div>
              </div>
              <div style={{ minWidth: 290, minHeight: 240, background: "#fff", borderRadius: 10, boxShadow: "0 1px 5px #0001", padding: 0 }}>
                <label className="input-label map-label">
                  Select event zone on map <span style={{ color: "#dc2b0e" }}>*</span>
                </label>

                <div className="map-wrap">
                  <MapContainer
                    className="leaflet-map"
                    center={zoneCenter ? [zoneCenter.lat, zoneCenter.lng] : [44.01, 20.91]}
                    zoom={13}
                  >
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <CircleSelector
                      center={zoneCenter}
                      setCenter={setZoneCenter}
                      radius={zoneRadius}
                      setRadius={setZoneRadius}
                      onMapClick={handleMapClick}
                    />
                    <MapAutoCenter coords={zoneCenter} />
                  </MapContainer>
                </div>
                {zoneCenter && (
                  <div style={{ padding: "10px 0 0 12px", color: "#295bec", fontWeight: 500 }}>
                    Center: {zoneCenter.lat.toFixed(5)}, {zoneCenter.lng.toFixed(5)} | Radius: {zoneRadius} m
                  </div>
                )}
                {zoneCenter && (
                  <div style={{ padding: "6px 12px 2px 12px" }}>
                    <input
                      type="range"
                      min={5}
                      max={2000}
                      step={5}
                      value={zoneRadius}
                      onChange={e => setZoneRadius(Number(e.target.value))}
                      style={{ width: "100%" }}
                    />
                  </div>
                )}
                {fieldErrors.zone && <div className="input-error" style={{ marginLeft: 12 }}>{fieldErrors.zone}</div>}
                <div className="click" style={{ marginLeft: 12, marginTop: 3 }}>Click on the map to select center of event zone.</div>
              </div>
            </div>
          </div>
          {!form.freeEvent && (
            <div className="ticket-card">
              <div className="ticket-types-header">
                <div>
                  <div className="section-title">Ticket types</div>
                  <div className="section-desc">Define different ticket types for your event</div>
                </div>
                <button type="button" className="add-type-btn" onClick={addTicketType}>+ Add type</button>
              </div>
              <table className="ticket-table">
                <thead>
                  <tr>
                    <th>Ticket type</th>
                    <th>Price ($)</th>
                    <th>Available amount</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {form.ticketTypes.map((ticket, index) => (
                    <tr key={index}>
                      <td>
                        <input
                          name="type"
                          placeholder="Type"
                          value={ticket.type}
                          className="input"
                          onChange={e => handleTicketChange(index, e)}
                        />
                        {fieldErrors[`ticket-type-${index}`] && <div className="input-error">{fieldErrors[`ticket-type-${index}`]}</div>}
                      </td>
                      <td>
                        <input
                          name="price"
                          type="text"
                          inputMode="decimal"
                          placeholder="Price"
                          min="0"
                          value={ticket.price}
                          className="input"
                          onChange={e => handleTicketChange(index, e)}
                          onWheel={(e) => e.currentTarget.blur()}
                          onKeyDown={(e) => {
                            if (["e","E","+","-"].includes(e.key)) e.preventDefault();
                          }}
                        />
                        {fieldErrors[`ticket-price-${index}`] && <div className="input-error">{fieldErrors[`ticket-price-${index}`]}</div>}
                      </td>
                      <td>
                        <input
                          name="quantity"
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          placeholder="Amount"
                          min="1"
                          max="1000000"
                          value={ticket.quantity}
                          className="input"
                          onChange={e => handleTicketChange(index, e)}
                          onWheel={(e) => e.currentTarget.blur()}
                        />
                        {fieldErrors[`ticket-quantity-${index}`] && <div className="input-error">{fieldErrors[`ticket-quantity-${index}`]}</div>}
                      </td>
                      <td>
                        {form.ticketTypes.length > 1 && (
                          <button
                            type="button"
                            className="icon-btn red"
                            onClick={() => removeTicketType(index)}
                            title="Remove"
                          >
                            ×
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {error && <div className="error-message">{error}</div>}
          <div className="form-actions">
            <button type="button" className="cancel-btn" onClick={() => navigate(`/organizer/${id}`)}>Cancel</button>
            <button type="submit" className="create-btn" disabled={submitting}>
              {submitting ? "Creating..." : "Create new event"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}