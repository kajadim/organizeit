import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api";
import "./CreateEvent.css"
import logo from "../photos/logo.png"
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "/photos/marker-icon-2x.png",
  iconUrl: "/photos/marker-icon.png",
  shadowUrl: "/photos/marker-shadow.png",
});

function LocationSelector({ value, onChange }) {
  useMapEvents({
    click(e) {
      onChange({ lat: e.latlng.lat, lng: e.latlng.lng });
    }
  });
  return value ? <Marker position={[value.lat, value.lng]} /> : null;
}

export default function CreateEvent() {

  const { id } = useParams();

  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    type: "",
    description: "",
    location: "",
    maxPeople: "",
    freeEvent: false,
    startDate: "",
    startTime: "",
    endDate: "",
    endTime: "",
    ticketTypes: [{ type: "", price: "", quantity: "" }],
  });

  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [success, setSuccess] = useState("");
  const [coords, setCoords] = useState(null);  

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => {
      if (name === "freeEvent") {
        return {
          ...prev,
          freeEvent: checked,
          maxPeople: checked ? "" : prev.maxPeople,
          ticketTypes: checked ? [] : prev.ticketTypes.length ? prev.ticketTypes : [{ type: "", price: "", quantity: "" }]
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


  const addTicketType = () => setForm({ ...form, ticketTypes: [...form.ticketTypes, { type: "", price: "", quantity: "" }]});

  const removeTicketType = index => setForm({ ...form, ticketTypes: form.ticketTypes.filter((_, i) => i !== index)});

  const validateFields = () => {
    let errors = {};

    if (!form.name.trim()) errors.name = "Event name is required.";
    if (!form.type.trim()) errors.type = "Event type is required.";
    if (!form.location.trim()) errors.location = "Location is required.";
    if (!coords) errors.coords = "Click on the map to set the location!";
    if (!form.freeEvent && (!form.maxPeople || form.maxPeople <= 0)) errors.maxPeople = "Max people must be greater than zero.";
    if (!form.startDate) errors.startDate = "Start date is required.";
    if (!form.startTime) errors.startTime = "Start time is required.";
    if (!form.endDate) errors.endDate = "End date is required.";
    if (!form.endTime) errors.endTime = "End time is required.";

    if (!form.freeEvent) {
      form.ticketTypes.forEach((t, index) => {
        if (!t.type.trim()) errors[`ticket-type-${index}`] = "Type required";
        if (!t.price || Number(t.price) <= 0) errors[`ticket-price-${index}`] = "Price must be > 0";
        if (!t.quantity || Number(t.quantity) <= 0) errors[`ticket-quantity-${index}`] = "Amount must be > 0";
      });

      const totalTickets = form.ticketTypes.reduce((sum, t) => sum + Number(t.quantity || 0), 0);

      if (form.maxPeople && totalTickets > Number(form.maxPeople)) {
        errors.ticketTotal = `Total number of tickets (${totalTickets}) exceeds max participants (${form.maxPeople}).`;
      }

    }

    return errors;
  };

  const handleSubmit = async e => {
  e.preventDefault();

  const errors = validateFields();
  setFieldErrors(errors);

  if (Object.keys(errors).length > 0) {
    setError("Fill all required fields correctly.");
    return;
  }

  setError("");

  try {
    const eventPayload = {
      organizerId: id,
      name: form.name,
      type: form.type,
      description: form.description,
      location: form.location,
        latitude: coords.lat,
        longitude: coords.lng,
      maxPeople: form.freeEvent ? 0 : parseInt(form.maxPeople),
      startDate: form.startDate,
      startTime: form.startTime,
      endDate: form.endDate,
      endTime: form.endTime,
      isFree: form.freeEvent
    };

    const eventRes = await api.post("/events", eventPayload);
    const newEventId = eventRes.data.eventId;

    if (!form.freeEvent) {
      const ticketPayloads = form.ticketTypes.map((t) => ({
        eventId: newEventId,
        type: t.type,
        price: parseFloat(t.price),
        quantity: parseInt(t.quantity),
        sold: 0
      }));

      await api.post("/ticket-types", ticketPayloads);
    }

    setSuccess("Event created!");
    setTimeout(() => navigate(`/organizer/${id}`), 1200);

  } catch (err) {
    setError(err.response?.data?.message || "Failed to create event.");
  }
};

  return (
    <>
      <div className="event-header">

          <button className="icon-btn" onClick={() => navigate(-1)} title="Back">
              <svg width="32" height="25" fill="none"><path d="M22 16H10M10 16l6-6m-6 6 6 6" stroke="#262878" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>

          <img src={logo} alt="logo" className="main-logo" />
          <span style={{color: "#0623ed"}}>New event</span>
      
      </div>

      <div className="create-event-container">

        <form onSubmit={handleSubmit}>

          <div className="card">

            <div className="section-title">Basic information</div>
            <div className="section-desc">Enter basic information about the event</div>

            {error && <div className="error-message">{error}</div>}
            {success && <div className="success-msg">{success}</div>}

            <div className="basic-grid">

              <div className="input-group">

                <label className="input-label">Event name</label>
                <input
                  name="name"
                  className="input"
                  value={form.name}
                  onChange={handleChange}
                  autoComplete="off"
                />
                {fieldErrors.name && <div className="input-error">{fieldErrors.name}</div>}

              </div>

              <div className="input-group">

                <label className="input-label">Event type</label>
                <input
                  name="type"
                  className="input"
                  value={form.type}
                  onChange={handleChange}
                  autoComplete="off"
                />
                {fieldErrors.type && <div className="input-error">{fieldErrors.type}</div>}

              </div>
            
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1.1fr 1fr",
                gap: "34px",
                alignItems: "flex-start",
                marginBottom: 24,
                marginTop: 8
              }}
            >

              <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>

                <div className="input-group event-desc-area" style={{ gridColumn: "auto", marginBottom: 4 }}>

                  <label className="input-label">Event description</label>
                  <textarea
                    name="description"
                    className="input"
                    value={form.description}
                    onChange={handleChange}
                    maxLength={250}
                    autoComplete="off"
                    placeholder="Write event description..."
                  />

                </div>

                <div className="input-group" style={{ marginBottom: 0 }}>

                  <label className="input-label">Location</label>
                  <input
                    name="location"
                    className="input"
                    value={form.location}
                    onChange={handleChange}
                    autoComplete="off"
                  />

                  {fieldErrors.location && <div className="input-error">{fieldErrors.location}</div>}

                </div>

              </div>

              <div className="input-group" style={{ minWidth: 340, flex: 1, marginBottom: 0 }}>

                <label className="input-label">
                  Select on map <span style={{ color: "#dc2b0e" }}>*</span>
                </label>

                <MapContainer
                  center={coords ? [coords.lat, coords.lng] : [44.01, 20.91]}
                  zoom={8}
                  style={{
                    height: 196,
                    width: "100%",
                    borderRadius: 10,
                    border: "1.5px solid #cfd8dc"
                  }}
                >
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <LocationSelector value={coords} onChange={setCoords} />
                </MapContainer>

                {coords && (
                  <div style={{ color: "#2340d3", fontWeight: 500, marginTop: 6 }}>
                    Selected: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                  </div>
                )}

                {fieldErrors.coords && <div className="input-error">{fieldErrors.coords}</div>}
                
                <div style={{ fontSize: 13, color: "#666", marginTop: 4 }}>Click on the map to pin event location.</div>

              </div>
              
            </div>

            <div className="row-inline">
              {!form.freeEvent && (
                <div className="input-group">

                  <label className="input-label">Maximum number of participants</label>
                  <input
                    name="maxPeople"
                    className="input"
                    type="number"
                    min="1"
                    value={form.maxPeople}
                    onChange={handleChange}
                  />
                  {fieldErrors.maxPeople && <div className="input-error">{fieldErrors.maxPeople}</div>}

                </div>
              )}

              <div className="input-group">
                
                <label className="custom-checkbox-wrapper">

                  <span
                    className={
                      "custom-checkbox" +
                      (form.freeEvent ? " custom-checkbox-checked" : "")
                    }
                  >
                    <input
                      type="checkbox"
                      name="freeEvent"
                      checked={form.freeEvent}
                      onChange={handleChange}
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
                  <span style={{ fontWeight: 500, fontSize: 16, color: "#262878" }}>Free event</span>

                </label>

              </div>

            </div>

              <div className="date-row">

                <div className="date-time-col">

                  <label className="input-label">Start date</label>
                  <input
                    name="startDate"
                    className="date-input"
                    type="date"
                    value={form.startDate}
                    onChange={handleChange}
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
                  />
                  {fieldErrors.startTime && <div className="input-error">{fieldErrors.startTime}</div>}

                </div>

                <div className="date-time-col">

                  <label className="input-label">End date</label>
                  <input
                    name="endDate"
                    className="date-input"
                    type="date"
                    value={form.endDate}
                    onChange={handleChange}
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
                  />
                  {fieldErrors.endTime && <div className="input-error">{fieldErrors.endTime}</div>}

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

              {fieldErrors.ticketTotal && (
                <div className="input-error" style={{ marginTop: "12px" }}>
                  {fieldErrors.ticketTotal}
                </div>
              )}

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
                          type="number"
                          placeholder="Price"
                          min="0"
                          value={ticket.price}
                          className="input"
                          onChange={e => handleTicketChange(index, e)}
                        />
                        {fieldErrors[`ticket-price-${index}`] && <div className="input-error">{fieldErrors[`ticket-price-${index}`]}</div>}
                      </td>
                      <td>
                        <input
                          name="quantity"
                          type="number"
                          placeholder="Amount"
                          min="1"
                          value={ticket.quantity}
                          className="input"
                          onChange={e => handleTicketChange(index, e)}
                        />
                        {fieldErrors[`ticket-quantity-${index}`] && <div className="input-error">{fieldErrors[`ticket-quantity-${index}`]}</div>}
                      </td>
                      <td>
                        {form.ticketTypes.length > 1 && (
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ color: "red", fontSize: "22px", fontWeight: 900 }}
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

          <div className="form-actions">
            
            <button type="button" className="cancel-btn" onClick={() => navigate(`/organizer/${id}`)}>Cancel</button>
            <button type="submit" className="create-btn">Create new event</button>

          </div>

        </form>

      </div>
    </> 
  );
}