import { useNavigate, useParams } from "react-router-dom";
import { useEffect, useState, useMemo } from "react";
import api from "../api";
import logo from "../photos/logo.png";
import ManageEventPageTickets from "./ManageEventPageTickets";
import "./ManageEventPage.css";
import { FaArrowLeft, FaTrash, FaEdit } from "react-icons/fa";
import Loader from "./Loader";
import { useReverseGeocode } from "./UseReverseGeocode";
import { Calendar, MapPin } from "lucide-react";

export default function ManageEventPage() {
  const { orgId, eventId } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [resources, setResources] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [subevents, setSubevents] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editReservation, setEditReservation] = useState(null);
  const [showAddSubeventModal, setShowAddSubeventModal] = useState(false);
  const [tab, setTab] = useState("resources");
  const [apiError, setApiError] = useState("");
  const [ticketTypes, setTicketTypes] = useState([]);
  const [showResourcePage, setShowResourcePage] = useState(false);
  const [loading, setLoading] = useState(false)


  const { getAddress, addresses } = useReverseGeocode();
  const [addressMap, setAddressMap] = useState({});

  const [editSubeventModalOpen, setEditSubeventModalOpen] = useState(false);
  const [editSubevent, setEditSubevent] = useState(null);

  const [addressLoading, setAddressLoading] = useState(false);

  const handleEditSubevent = (subevent) => {
    setEditSubevent(subevent);
    setEditSubeventModalOpen(true);
  };

  const handleDeleteSubevent = async (subeventId) => {
    if (!window.confirm("Are you sure you want to delete this subevent?")) return;
    try {
      await api.delete(`/subevent/${subeventId}`);
      await fetchSubevents();
    } catch {
      alert("Failed to delete subevent. (Maybe it's in use?)");
    }
  };

  function formatDate(dateStr) {
    if (!dateStr) return "-";
    let parts = typeof dateStr === "string" ? dateStr.split("T")[0].split("-") : [];
    if (parts.length === 3) return `${parts[2]}.${parts[1]}.${parts[0]}.`;
    return dateStr;
  }

  const getSubeventName = (subeventId) => {
    if (!subeventId) return "Main event";
    const s = subevents.find(sub => (sub.id === subeventId || sub._id === subeventId));
    return s ? s.name : "-";
  };

  const getSubeventLocation = (subeventId) => {
    if (!subeventId) return "";
    const s = subevents.find(sub => (sub.id === subeventId || sub._id === subeventId));
    return s ? s.location : "";
  };

  useEffect(() => {
    async function fetchAll() {
      setLoading(true);
      try {
        const [eventRes, reservationsRes, supplierRes, subeventsRes, ticketRes] = await Promise.all([
          api.get(`/events/${eventId}`),
          api.get(`/resourcereservation/event/${eventId}`),
          api.get(`/resourcereservation/suppliers-with-available-resources`),
          api.get(`/subevent/by-event/${eventId}`),
          api.get(`/ticket-types/event/${eventId}`)
        ]);
        setEvent(eventRes.data);
        setResources(reservationsRes.data);
        setSuppliers(supplierRes.data);
        setSubevents(subeventsRes.data);
        setTicketTypes(ticketRes.data);
      } catch (err) {
        console.error("API ERROR: ", err?.response?.config?.url, err?.response?.status, err?.response?.data);
        setApiError("Failed to load data.");
      } finally {
        setLoading(false);
      }
    }
    fetchAll();
  }, [eventId]);

  const fetchSuppliers = async () => {
    const supplierRes = await api.get(`/resourcereservation/suppliers-with-available-resources`);
    setSuppliers(supplierRes.data);
  };

  const resourceTypes = useMemo(() => {
    const set = new Set();
    suppliers.forEach(s =>
      (s.resources || []).forEach(r => set.add(r.type))
    );
    return Array.from(set);
  }, [suppliers]);

  const handleDeleteReservation = async (reservation) => {
    try {
      await api.delete(`/resourcereservation/${reservation.reservationId}`);
      await fetchSuppliers();
      const res = await api.get(`/resourcereservation/event/${eventId}`);
      setResources(res.data);
    } catch (err) {
      alert("Failed to delete reservation");
    }
  };

  const handleEditReservation = (reservation) => {
    setEditReservation(reservation);
    setEditModalOpen(true);
  };

  const fetchSubevents = async () => {
    const res = await api.get(`/subevent/by-event/${eventId}`);
    setSubevents(res.data || []);
  };

  const handleConfirm = () => {
    navigate(`/organizer/${orgId}`);
  };

  useEffect(() => {
    async function fetchAddresses() {
      let requests = [];
      let used = {};

      resources.forEach(r => {
        let lat = null, lng = null;
        if (r.subeventId) {
          const sub = subevents.find(s => (s.id === r.subeventId || s._id === r.subeventId));
          if (sub && sub.latitude && sub.longitude) {
            lat = sub.latitude;
            lng = sub.longitude;
          }
        } else if (event?.latitude && event?.longitude) {
          lat = event.latitude;
          lng = event.longitude;
        }

        if (lat && lng) {
          const key = `${lat},${lng}`;
          if (!used[key] && !addressMap[key]) {
            used[key] = true;
            requests.push(getAddress(lat, lng).then(addr => [key, addr]));
          }
        }
      });

      subevents.forEach(s => {
        if (s.latitude && s.longitude) {
          const key = `${s.latitude},${s.longitude}`;
          if (!used[key] && !addressMap[key]) {
            used[key] = true;
            requests.push(getAddress(s.latitude, s.longitude).then(addr => [key, addr]));
          }
        }
      });

      if (requests.length) {
        setAddressLoading(true); 
        const results = await Promise.all(requests);
        const map = {};
        results.forEach(([key, addr]) => map[key] = addr);
        setAddressMap(prev => ({ ...prev, ...map }));
        setAddressLoading(false);
      }
    }
    fetchAddresses();

  }, [resources, subevents, event]);

  if (showResourcePage) {
    // return (
    //   <ResourceReservationPage
    //     open={true}
    //     onClose={() => setShowResourcePage(false)}
    //     onAdd={handleAddResource}
    //     resourceTypes={resourceTypes}
    //     suppliers={suppliers}
    //     eventId={eventId}
    //     subevents={subevents}
    //     eventName={event?.name || "This event"}
    //     eventStartDate={event?.startDate}
    //     eventEndDate={event?.endDate}
    //     eventZoneCenter={{ lat: event?.latitude, lng: event?.longitude }}
    //     eventZoneRadius={event?.zoneRadius}
    //   />
    // );
    // ovde vise nece biti modala vec ce biti posebna stranica za dodavanje resursa
  }

  if (loading) return <Loader />;

  return (
    <>
      <div className="manageevent-header">
        <button className="back-btn" onClick={() => navigate(-1)}>
          <FaArrowLeft />
        </button>
        <img src={logo} className="main-logo2" alt="logo" />
        <div className="manageevent-title">Manage event</div>
        <button className="confirm-btn" onClick={handleConfirm}>Confirm</button>
      </div>

      <div className="manageevent-container">
        <div className="event-main-info">
          <div>
            <div className="event-title-row">
              <div className="event-name">{event?.name || "Loading..."}</div>
              <div>
                <button className="cancel-btn">Cancel event</button>
                <button className="event-trash-btn"><FaTrash /></button>
              </div>
            </div>

            <div className="event-meta-row">
              <span className="icon blue">📅</span> <span>{event?.startDate === event?.endDate ? formatDate(event?.startDate) : `${formatDate(event?.startDate)} - ${formatDate(event?.endDate)}`}</span>
              <span className="icon blue">🏙️</span> <span>{event?.location}</span>
              <span className="icon blue">👤</span> <span>sold tickets/{ticketTypes.reduce((sum, t) => sum + t.quantity, 0)}</span>
              <span className="icon blue">🅣</span> <span>{event?.type}</span>
            </div>
          </div>
        </div>

        <div className="tab-bar">
          <button className={tab === "resources" ? "tab-active" : ""} onClick={() => setTab("resources")}>Resources</button>
          <button className={tab === "tickets" ? "tab-active" : ""} onClick={() => setTab("tickets")}>Tickets</button>
          <button className={tab === "schedule" ? "tab-active" : ""} onClick={() => setTab("schedule")}>Schedule</button>
          <button className={tab === "users" ? "tab-active" : ""} onClick={() => setTab("users")}>Users</button>
        </div>

        {apiError && <div style={{ color: "red", margin: 10 }}>{apiError}</div>}

        <div className="tab-content">
          {tab === "resources" && (
            <div>
              <div className="event-resources-title-row">
                <div>
                  <div className="event-resources-title">Event resources</div>
                  <div className="event-resources-sub">Manage the resources needed for your event</div>
                </div>
                <button className="add-resource-btn" onClick={() => setShowResourcePage(true)}>Add resources</button>
              </div>
              <div>
                {addressLoading ? (
                <div style={{ textAlign: "center", margin: "20px 0" }}>Loading locations...</div>
                ) : (
                  resources.length === 0 ? (
                    <div style={{color:"#888"}}>No resources for this event.</div>
                  ) : (
                  resources.map((r, i) => {

                  let lat = null, lng = null;
                  if (r.subeventId) {
                    const sub = subevents.find(s => (s.id === r.subeventId || s._id === r.subeventId));
                    lat = sub?.latitude;
                    lng = sub?.longitude;
                  } else if (event?.latitude && event?.longitude) {
                    lat = event.latitude;
                    lng = event.longitude;
                  }
                  const key = (lat && lng) ? `${lat},${lng}` : null;
                  return (
                    <div key={r.resourceId + "-" + (r.subeventId || "main") + "-" + r.timeFrom + "-" + r.timeTo + "-" + i} className="resource-card">
                      <div className="resource-main">
                        <span className="resource-name">{r.resourceType}</span>
                        <span className="resource-type">{r.resourceDescription}</span>
                      </div>
                      <div className="resource-info">
                        <span>Reserved: {r.amount}</span>
                        <span>Supplier: {suppliers.find(s => s.supplierId === r.supplierId)?.name || "-"}</span>
                        <span>
                          Subevent: {
                            r.subeventId
                              ? (getSubeventName(r.subeventId) || "-")
                              : <span style={{ color: "#2a33b8", fontWeight: 500 }}>Main event</span>
                          }
                        </span>
                        <span>
                          Date: {r.dateFrom ? formatDate(r.dateFrom) : "-"} - {r.dateTo ? formatDate(r.dateTo) : "-"}
                        </span>
                        <span>Time: {(r.timeFrom && r.timeTo) ? `${r.timeFrom} - ${r.timeTo}` : "-"}</span>
                          <span>
                          Location: {key && addressMap[key] ? addressMap[key] : "-"}
                        </span>
                      </div>
                      <div className="resource-actions">
                        <button className="edit-btn" onClick={() => handleEditReservation(r)}><FaEdit /></button>
                        <button className="delete-btn" onClick={() => handleDeleteReservation(r)}><FaTrash /></button>
                      </div>
                    </div>
                  );
                }) 
                )
              )}
              </div>
            </div>
          )}
          {tab === "tickets" && (
            <ManageEventPageTickets ticketTypes={ticketTypes} />
          )}
          {tab === "schedule" && (
            <div>
              <div className="event-resources-title-row">
                <div>
                  <div className="event-resources-title">Subevents schedule</div>
                  <div className="event-resources-sub">All subevents for this event</div>
                </div>
                <button className="add-resource-btn" onClick={() => setShowAddSubeventModal(true)}>Add subevent</button>
              </div>
              <div>
                {subevents.length === 0 ? (
                <div style={{ color: "#888" }}>No subevents for this event.</div>
              ) : (
                subevents.map(s => {
                  const key = s.latitude && s.longitude ? `${s.latitude},${s.longitude}` : null;

                  const isUsed = resources.some(r => r.subeventId === (s.id || s._id));
                  return (
                    <div className="resource-card" key={s.id || s._id}>
                      <div className="resource-main">
                        <span className="resource-name">{s.name}</span>
                        <span className="resource-type">
                          <Calendar size={16} style={{ marginRight: 6, verticalAlign: "-2px" }}/>
                          {formatDate(s.dateFrom)} - {formatDate(s.dateTo)}
                        </span>
                      </div>
                      <div className="resource-info">
                        <span>
                          <MapPin size={16} style={{ marginRight: 5, verticalAlign: "-2px" }}/>
                          {key && addressMap[key] ? addressMap[key] : "-"}
                        </span>
                        <span className="resource-type">
                          <Calendar size={16} style={{ marginRight: 6, verticalAlign: "-2px" }}/>
                          {formatDate(s.dateFrom)} - {s.timeFrom}
                        </span>
                        <span className="resource-type">
                          <Calendar size={16} style={{ marginRight: 6, verticalAlign: "-2px" }}/>
                          {formatDate(s.dateTo)} - {s.timeTo}
                        </span>
                      </div>
                      <div className="resource-actions">
                        <button className="edit-btn" onClick={() => handleEditSubevent(s)}>
                          <FaEdit />
                        </button>
                        <button
                          className="delete-btn"
                          disabled={isUsed}
                          style={isUsed ? { opacity: 0.5, cursor: "not-allowed" } : {}}
                          onClick={() => !isUsed && handleDeleteSubevent(s.id || s._id)}
                          title={isUsed ? "Can't delete subevent with assigned resources!" : "Delete subevent"}
                        >
                          <FaTrash />
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
              </div>
            </div>
          )}
          {tab === "users" && (
            <div style={{ padding: 40, textAlign: "center", color: "#6b7280" }}>Coming soon...</div>
          )}
        </div>
      </div>
    </>
  );
}
