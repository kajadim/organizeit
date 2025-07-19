import { useNavigate, useParams } from "react-router-dom";
import { useEffect, useState, useMemo } from "react";
import api from "../api";
import logo from "../photos/logo.png";
import AddResourceModal from "./AddResourceModal";
import "./ManageEventPage.css";
import { FaArrowLeft, FaTrash, FaEdit } from "react-icons/fa";
import EditReservationModal from "./EditReservationModal";
import Loader from "./Loader";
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
  const [loading, setLoading] = useState(false);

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
        const [eventRes, reservationsRes, supplierRes, ticketRes] = await Promise.all([
          api.get(`/events/${eventId}`),
          api.get(`/resourcereservation/event/${eventId}`),
          api.get(`/resourcereservation/suppliers-with-available-resources`),
          // api.get(`/subevent/by-event/${eventId}`),
          // kad bude odradjen deo za subevents onda ce se ovako pozivati
          api.get(`/ticket-types/event/${eventId}`)
        ]);
        setEvent(eventRes.data);
        setResources(reservationsRes.data);
        setSuppliers(supplierRes.data);
        setSubevents([]); // za sad ovako
        setTicketTypes(ticketRes.data);
      } catch (err) {
        console.error("API ERROR: ", err?.response?.config?.url, err?.response?.status, err?.response?.data);
        setApiError("Failed to load data.");
      }
      finally 
      {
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

  async function handleAddResource({ resourceId, amount, location, timeFrom, timeTo, subeventId, dateFrom, dateTo }) {
    setApiError("");
    try {
      await api.post("/resourcereservation/reserve", {
        eventId,
        resourceId,
        amount,
        location: subeventId ? undefined : location,
        timeFrom,
        timeTo,
        subeventId: subeventId || null,
        dateFrom,
        dateTo
      });
      setShowModal(false);
      await fetchSuppliers();
      const res = await api.get(`/resourcereservation/event/${eventId}`);
      setResources(res.data);
    } catch (err) {
      setApiError(err.response?.data?.title || "Failed to reserve resource.");
    }
  }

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

  const handleUpdateReservation = async (updatedReservation) => {
    try {
      if (
        updatedReservation.location === editReservation.location &&
        updatedReservation.timeFrom === editReservation.timeFrom &&
        updatedReservation.timeTo === editReservation.timeTo &&
        updatedReservation.subeventId === editReservation.subeventId &&
        updatedReservation.dateFrom === editReservation.dateFrom &&
        updatedReservation.dateTo === editReservation.dateTo
      ) {

      return;
      }
      await api.put(`/resourcereservation/reservation`, updatedReservation);
      setEditModalOpen(false);
      setEditReservation(null);
      const res = await api.get(`/resourcereservation/event/${eventId}`);
      setResources(res.data);
    } catch {
      alert("Failed to update reservation");
    }
  };
  
  const handleConfirm = () => {
    navigate(`/organizer/${orgId}`);
  };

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
          <button className={tab==="resources" ? "tab-active" : ""} onClick={() => setTab("resources")}>Resources</button>
          <button className={tab==="tickets" ? "tab-active" : ""} onClick={() => setTab("tickets")}>Tickets</button>
          <button className={tab==="schedule" ? "tab-active" : ""} onClick={() => setTab("schedule")}>Schedule</button>
          <button className={tab==="users" ? "tab-active" : ""} onClick={() => setTab("users")}>Users</button>
        </div>

        {apiError && <div style={{color: "red", margin: 10}}>{apiError}</div>}

        <div className="tab-content">
       
          {tab === "resources" && (
            <div>

              <div className="event-resources-title-row">

                <div>

                  <div className="event-resources-title">Event resources</div>
                  <div className="event-resources-sub">Manage the resources needed for your event</div>
                
                </div>

                <button className="add-resource-btn" onClick={() => setShowModal(true)}>Add resources</button>
              
              </div>

              <div>
                {resources.length === 0 && (
                  <div style={{color:"#888"}}>No resources for this event.</div>
                )}
                {resources.map((r, i) => (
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
                        Location: {
                          r.subeventId
                            ? (getSubeventLocation(r.subeventId) || "-")
                            : (r.location || "-")
                        }
                      </span>
                      <span>
                        Start: {r.dateFrom ? formatDate(r.dateFrom) : "-"} - {r.timeFrom ? (r.timeFrom) + "h" : "-"}
                      </span>
                      <span>
                        End: {r.dateTo ? formatDate(r.dateTo) : "-"} - {r.timeTo ? (r.timeTo) + "h" : "-"}
                      </span>
                    </div>

                    <div className="resource-actions">
                      <button className="edit-btn" onClick={() => handleEditReservation(r)}><FaEdit /></button>
                      <button className="delete-btn" onClick={() => handleDeleteReservation(r)}><FaTrash /></button>
                    </div>

                  </div>
                ))}
              </div>
            </div>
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
                  subevents.map(s => (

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
                          {s.location}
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
                      
                    </div>
                  ))
                )}
              </div>
              {/* pop up meni za dodavanje subeventova ce biti ovde */}
            </div>
          )}
          {tab !== "resources" && tab !== "schedule" && (
            <div style={{padding: 40, textAlign: "center", color: "#6b7280"}}>Coming soon...</div>
          )}
        </div>
        <AddResourceModal
          open={showModal}
          onClose={() => setShowModal(false)}
          onAdd={handleAddResource}
          resourceTypes={resourceTypes}
          suppliers={suppliers}
          eventId={eventId}
          subevents={subevents}
          eventName={event?.name || "This event"}
          eventStartDate={event?.startDate}
          eventEndDate={event?.endDate} 
        />

        <EditReservationModal
          open={editModalOpen}
          reservation={{ ...editReservation, eventId }}
          onClose={() => setEditModalOpen(false)}
          onUpdate={handleUpdateReservation}
          subevents={subevents}
          eventStartDate={event?.startDate}
          eventEndDate={event?.endDate}
        />

      </div>
    </>
  );
}