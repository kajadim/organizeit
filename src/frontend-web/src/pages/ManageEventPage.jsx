import { useNavigate, useParams } from "react-router-dom";
import { useEffect, useState, useMemo } from "react";
import api from "../api";
import logo from "../photos/logo.png";
import ManageEventPageTickets from "./ManageEventPageTickets";
import "./ManageEventPage.css";
import { FaArrowLeft, FaTrash, FaEdit } from "react-icons/fa";
import Loader from "./Loader";
import { Calendar, MapPin } from "lucide-react";
import ResourceReservationPage from "./ResourceReservationPage";
import AddSubeventModal from "./AddSubeventModal";
import EditSubeventModal from "./EditSubeventModal";
import EditReservationModal from "./EditReservationModal";
import ConfirmSubeventDeleteModal from "./ConfirmSubeventDeleteModal";

function formatDate(dateStr) {
  if (!dateStr) return "-";
  let parts = typeof dateStr === "string" ? dateStr.split("T")[0].split("-") : [];
  if (parts.length === 3) return `${parts[2]}.${parts[1]}.${parts[0]}.`;
  return dateStr;
}

export default function ManageEventPage() {
  const { orgId, eventId } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [resources, setResources] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [subevents, setSubevents] = useState([]);
  const [showResourcePage, setShowResourcePage] = useState(false);
  const [showAddSubeventModal, setShowAddSubeventModal] = useState(false);
  const [tab, setTab] = useState("resources");
  const [apiError, setApiError] = useState("");
  const [ticketTypes, setTicketTypes] = useState([]);
  const [ticketStats, setTicketStats] = useState({
    totalSold: 0,
    totalRemaining: 0,
    totalRevenue: 0
  });
  const [freeEventAttendees, setFreeEventAttendees] = useState(0);
  const [loading, setLoading] = useState(false);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editReservation, setEditReservation] = useState(null);

  const [editSubeventModalOpen, setEditSubeventModalOpen] = useState(false);
  const [editSubevent, setEditSubevent] = useState(null);

  const [showDeleteSubeventModal, setShowDeleteSubeventModal] = useState(false);
  const [pendingSubeventId, setPendingSubeventId] = useState(null);
  const [confirmDeleteReservation, setConfirmDeleteReservation] = useState(null);
  const [userReservationCount, setUserReservationCount] = useState(0);

  const resourceTypes = useMemo(() => {
    const set = new Set();
    suppliers.forEach(s =>
      (s.resources || []).forEach(r => set.add(r.type))
    );
    return Array.from(set);
  }, [suppliers]);

  useEffect(() => {
    async function fetchAll() {
      setLoading(true);
      try {
        const [
          eventRes,
          reservationsRes,
          supplierRes,
          subeventsRes,
          ticketRes,
          ticketStatsRes
        ] = await Promise.all([
          api.get(`/events/${eventId}`),
          api.get(`/resourcereservation/event/${eventId}`),
          api.get(`/resourcereservation/suppliers-with-available-resources`),
          api.get(`/subevent/by-event/${eventId}`),
          api.get(`/ticket-types/event/${eventId}`),
          api.get(`/ticket-types/stats/${eventId}`)
        ]);
        setEvent(eventRes.data);
        setResources(reservationsRes.data);
        setSuppliers(supplierRes.data);
        setSubevents(subeventsRes.data);
        setTicketTypes(ticketRes.data);
        setTicketStats(ticketStatsRes.data);

        if (eventRes.data?.isFree) {
          const freeCountRes = await api.get(`/user/user/count/free-event/${eventId}`);
          setFreeEventAttendees(freeCountRes.data.attendees || 0);
        } else {
          setFreeEventAttendees(0);
        }
      } catch (err) {
        setApiError("Failed to load data.");
      } finally {
        setLoading(false);
      }
    }
    fetchAll();
  }, [eventId]);

  useEffect(() => {
    if (event?.isFree && tab === "tickets") {
      setTab("resources");
    }
    }, [event, tab]);

  useEffect(() => {
    console.log("confirmDeleteReservation:", confirmDeleteReservation);
  console.log("confirmDeleteReservation?._id:", confirmDeleteReservation?._id);
  console.log("confirmDeleteReservation?.isForPurchase:", confirmDeleteReservation?.isForPurchase);
  if ( confirmDeleteReservation?.reservationId  && confirmDeleteReservation.isForPurchase) {
    api
      .get(`/user/user-reservation-count/${confirmDeleteReservation.reservationId }`)
      .then((res) => setUserReservationCount(res.data))
      .catch(() => setUserReservationCount(0));

      console.log(confirmDeleteReservation.reservationId);
      
  } else {
    setUserReservationCount(0);
  }
}, [confirmDeleteReservation]);

  async function handleAddResource({
    resourceId, amount, location, latitude, longitude, timeFrom, timeTo, subeventId, dateFrom, dateTo, isForPurchase, isFree, price
  }) {
    setApiError("");
    try {
      await api.post("/resourcereservation/reserve", {
        eventId,
        resourceId,
        amount,
        location,
        latitude,
        longitude,
        timeFrom,
        timeTo,
        subeventId: subeventId || null,
        dateFrom,
        dateTo,
        isForPurchase,
        isFree,
        price
      });
      setShowResourcePage(false);
      const [supplierRes, reservationsRes] = await Promise.all([
        api.get(`/resourcereservation/suppliers-with-available-resources`),
        api.get(`/resourcereservation/event/${eventId}`)
      ]);
      setSuppliers(supplierRes.data);
      setResources(reservationsRes.data);
    } catch (err) {
      setApiError(err.response?.data?.title || "Failed to reserve resource.");
    }
  }

  const getSubeventName = (subeventId) => {
    if (!subeventId) return "Main event";
    const s = subevents.find(sub => (sub.id === subeventId || sub._id === subeventId));
    return s ? s.name : "-";
  };

  const fetchSuppliers = async () => {
    const supplierRes = await api.get(`/resourcereservation/suppliers-with-available-resources`);
    setSuppliers(supplierRes.data);
  };


  const fetchSubevents = async () => {
    const res = await api.get(`/subevent/by-event/${eventId}`);
    setSubevents(res.data || []);
  };

  const handleAddSubevent = async (subeventData) => {
    try {
      await api.post("/subevent", subeventData);
      await fetchSubevents();
      setShowAddSubeventModal(false);
    } catch {
      alert("Failed to add subevent");
    }
  };

  const handleEditReservation = (reservation) => {
    setEditReservation(reservation);
    setEditModalOpen(true);
  };

  const handleEditSubevent = (subevent) => {
    setEditSubevent(subevent);
    setEditSubeventModalOpen(true);
  };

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

  const handleDeleteSubevent = async (subeventId) => {
    const hasResources = resources.some(r => r.subeventId === subeventId);
    if (hasResources) {
      setPendingSubeventId(subeventId);
      setShowDeleteSubeventModal(true);
      return;
    }
    await api.delete(`/subevent/${subeventId}`);
    await fetchSubevents();
    const res = await api.get(`/resourcereservation/event/${eventId}`);
    setResources(res.data);
  };

  function camelToPascal(obj) {
    if (Array.isArray(obj)) return obj.map(camelToPascal);
    if (obj === null || typeof obj !== "object") return obj;
    return Object.fromEntries(
      Object.entries(obj).map(([k, v]) => [
        k.charAt(0).toUpperCase() + k.slice(1),
        camelToPascal(v)
      ])
    );
  }

  if (loading) return <Loader />;

  if (showResourcePage) {
    return (
      <ResourceReservationPage
        open={true}
        onClose={() => setShowResourcePage(false)}
        onAdd={handleAddResource}
        resourceTypes={resourceTypes}
        suppliers={suppliers}
        eventId={eventId}
        subevents={subevents}
        eventName={event?.name || "This event"}
        eventStartDate={event?.startDate}
        eventEndDate={event?.endDate}
        eventZoneCenter={{ lat: event?.latitude, lng: event?.longitude }}
        eventZoneRadius={event?.zoneRadius}
      />
    );
  }

  return (
    <>
      <div className="manageevent-header">
        <button className="back-btn" onClick={() => navigate(-1)}>
          <FaArrowLeft />
        </button>
        <img src={logo} className="main-logo2" alt="logo" />
        <div className="manageevent-title">Manage event</div>
        <button className="confirm-btn" onClick={() => navigate(`/organizer/${orgId}`)}>Confirm</button>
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
          {!event?.isFree && (<button className={tab === "tickets" ? "tab-active" : ""} onClick={() => setTab("tickets")}>Tickets</button>)}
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
                {resources.length === 0 ? (
                  <div style={{ color: "#888" }}>No resources for this event.</div>
                ) : (
                  resources.map((r, i) => (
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
                          Start: {r.dateFrom ? formatDate(r.dateFrom) : "-"} - {r.timeFrom ? `${r.timeFrom}h` : "-"}
                        </span>
                        <span>
                          End: {r.dateTo ? formatDate(r.dateTo) : "-"} - {r.timeTo ? `${r.timeTo}h` : "-"}
                        </span>
                        <span>
                          <MapPin size={16} style={{ marginRight: 5, verticalAlign: "-2px" }}/>
                          {r.location || "-"}
                        </span>
                      </div>
                      <div className="resource-actions-horizontal">
                        <button className="edit-btn" onClick={() => handleEditReservation(r)}><FaEdit /></button>
                        <button className="delete-btn" onClick={() => setConfirmDeleteReservation(r)}><FaTrash /></button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
          {tab === "tickets" && !event?.isFree &&(
            <ManageEventPageTickets
              ticketTypes={ticketTypes}
              isFree={event?.isFree}
              ticketStats={ticketStats}
              freeEventAttendees={freeEventAttendees}
              maxPeople={event?.maxPeople}
            />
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
                          <span style={{ flexBasis: "100%", width: "100%" }}>
                            <MapPin size={16} style={{ marginRight: 5, verticalAlign: "-2px" }}/>
                            {s.location || "-"}
                          </span>
                          <span className="resource-type">
                            <Calendar size={16} style={{ marginRight: 6, verticalAlign: "-2px" }}/>
                            {formatDate(s.dateFrom)} - {s.timeFrom}h
                          </span>
                          <span className="resource-type">
                            <Calendar size={16} style={{ marginRight: 6, verticalAlign: "-2px" }}/>
                            {formatDate(s.dateTo)} - {s.timeTo}h
                          </span>
                        </div>
                        <div className="resource-actions">
                          <div className="resource-actions-row">
                            <button className="edit-btn" onClick={() => handleEditSubevent(s)}>
                              <FaEdit />
                            </button>
                            <button
                              className="delete-btn"
                              onClick={() => handleDeleteSubevent(s.id || s._id)}
                              title={
                                isUsed
                                  ? "This subevent has assigned resources and they will be transferred to the main event."
                                  : "Delete subevent"
                              }
                            >
                              <FaTrash />
                            </button>
                          </div>
                          <button
                            className="manage-subevent-btn"
                            onClick={() => navigate(`/organizer/${orgId}/event/${eventId}/subevent/${s.id || s._id}`)}
                          >
                            Manage resource
                          </button>
                        </div>  
                      </div>
                    )
                  })
                )}
              </div>
              <AddSubeventModal
                open={showAddSubeventModal}
                onClose={() => setShowAddSubeventModal(false)}
                eventId={eventId}
                onAdd={handleAddSubevent}
                eventZoneCenter={{ lat: event.latitude, lng: event.longitude }}
                eventZoneRadius={event.zoneRadius}
                eventStartDate={event.startDate}
                eventEndDate={event.endDate}
              />
              <EditSubeventModal
                open={editSubeventModalOpen}
                onClose={() => setEditSubeventModalOpen(false)}
                subevent={editSubevent}
                onUpdate={async (updated) => {
                  try {
                    await api.put("/subevent", updated);
                    setEditSubeventModalOpen(false);
                    await fetchSubevents();
                    const res = await api.get(`/resourcereservation/event/${eventId}`);
                    setResources(res.data);
                  } catch {
                    alert("Failed to edit subevent.");
                  }
                }}
                eventZoneCenter={{ lat: event?.latitude, lng: event?.longitude }}
                eventZoneRadius={event?.zoneRadius}
                eventStartDate={event?.startDate}
                eventEndDate={event?.endDate}
                eventStartTime={event?.startTime}
                eventEndTime={event?.endTime}
                resources={resources.filter(r => r.subeventId === editSubevent?.id || r.subeventId === editSubevent?._id)}
              />
            </div>
          )}
          {tab === "users" && (
            <div style={{ padding: 40, textAlign: "center", color: "#6b7280" }}>Coming soon...</div>
          )}
        </div>
          {editModalOpen && (
            <EditReservationModal
              open={editModalOpen}
              onClose={() => setEditModalOpen(false)}
              reservation={editReservation}
              onUpdate={async (updatedReservation) => {
                try {
                  await api.put(
                    `/resourcereservation/reservation`,
                    camelToPascal(updatedReservation)
                  );
                  setEditModalOpen(false);
                  setEditReservation(null);
                  const res = await api.get(`/resourcereservation/event/${eventId}`);
                  setResources(res.data);
                } catch {
                  alert("Failed to update reservation");
                }
              }}
              subevents={subevents}
              eventStartDate={event?.startDate}
              eventEndDate={event?.endDate}
              eventZoneCenter={{ lat: event?.latitude, lng: event?.longitude }}
              eventZoneRadius={event?.zoneRadius}
              eventStartTime={event?.startTime}
              eventEndTime={event?.endTime}
              resources={resources}
            />
          )}
      <ConfirmSubeventDeleteModal
            open={showDeleteSubeventModal}
            resources={resources.filter(r => r.subeventId === pendingSubeventId)}
            onConfirm={async () => {
              setShowDeleteSubeventModal(false);
              await api.post('/resourcereservation/merge-and-delete-subevent', {
                eventId,
                subeventId: pendingSubeventId
              });
              setPendingSubeventId(null);
              await fetchSubevents();
              const res = await api.get(`/resourcereservation/event/${eventId}`);
              setResources(res.data);
            }}
            onCancel={() => {
              setShowDeleteSubeventModal(false);
              setPendingSubeventId(null);
            }}
          />
      {confirmDeleteReservation && (
          <div className="modal-bg">
            <div className="modal">
              <h3 style={{ marginBottom: "16px" }}>Confirm Deletion</h3>

              <p style={{ marginBottom: "12px" }}>
                Are you sure you want to delete this reservation?
              </p>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  marginBottom: "20px",
                  lineHeight: "1.6"
                }}
              >
                <div>
                  <b>{confirmDeleteReservation.resourceType}</b> – {confirmDeleteReservation.resourceDescription}
                </div>

                {confirmDeleteReservation.location && (
                  <div>
                    <span style={{ fontWeight: "bold" }}>Location:</span><br />
                    <span style={{ whiteSpace: "pre-wrap" }}>
                      {confirmDeleteReservation.location}
                    </span>
                  </div>
                )}

                <div>
                  <span style={{ fontWeight: "bold" }}>From:</span>{" "}
                  {formatDate(confirmDeleteReservation.dateFrom)} –{" "}
                  {confirmDeleteReservation.timeFrom || "-"}h
                </div>

                <div>
                  <span style={{ fontWeight: "bold" }}>To:</span>{" "}
                  {formatDate(confirmDeleteReservation.dateTo)} –{" "}
                  {confirmDeleteReservation.timeTo || "-"}h
                </div>

                {confirmDeleteReservation.isForPurchase && (
                  <div style={{ marginTop: "12px", fontWeight: "bold" }}>
                    {userReservationCount === 0 ? (
                      <span style={{ color: "#15803d" }}>
                        No user reserved this resource.
                      </span>
                    ) : confirmDeleteReservation.isFree ? (
                      <span style={{ color: "#b91c1c" }}>
                        There {userReservationCount === 1 ? "is" : "are"} {userReservationCount} user reservation{userReservationCount !== 1 && "s"} for this free resource.<br />
                        {userReservationCount === 1 ? "This reservation" : "These reservations"} will be canceled.
                      </span>
                    ) : (
                      <span style={{ color: "#b91c1c" }}>
                        There are {userReservationCount} unit{userReservationCount !== 1 && "s"} purchased by users.
                        <br />
                        Refund will be processed for a total of{" "}
                        <span style={{ fontWeight: "bold" }}>
                          {(userReservationCount * confirmDeleteReservation.price).toFixed(2)}€
                        </span>.
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="modal-actions">
                <button onClick={() => setConfirmDeleteReservation(null)}>Cancel</button>
                <button
                  className="delete-btn"
                  onClick={() => {
                    handleDeleteReservation(confirmDeleteReservation);
                    setConfirmDeleteReservation(null);
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}



      </div>
    </>
  );
}
