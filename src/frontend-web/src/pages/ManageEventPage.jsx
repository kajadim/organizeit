import { useNavigate, useParams, useSearchParams } from "react-router-dom";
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
import ConfirmReservationDeleteModal from "./ConfirmReservationDeleteModal";
import ManageEventPageUsers from "./ManageEventPageUsers";
import { nowBelgradeStrings, isEventLocked, statusForEvent } from "./EventStatus";
import ConfirmActionModal from "./ConfirmActionModal";
import AddTicketTypeModal from "./AddTicketTypeModal";
import EditTicketTypeModal from "./EditTicketTypeModal";

function formatDate(dateStr) {
  if (!dateStr) return "-";
  let parts = typeof dateStr === "string" ? dateStr.split("T")[0].split("-") : [];
  if (parts.length === 3) return `${parts[2]}.${parts[1]}.${parts[0]}.`;
  return dateStr;
}

export default function ManageEventPage() {
  const { orgId, eventId } = useParams();
  const navigate = useNavigate();

  const redirectToOrg = () => navigate(`/organizer/${orgId}`, { replace: true });

  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get("tab");
  const savedTab = typeof window !== "undefined" ? localStorage.getItem(`eventTab:${eventId}`) : null;
  const initialTab = urlTab || savedTab || "resources";

  const [event, setEvent] = useState(null);
  const [resources, setResources] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [subevents, setSubevents] = useState([]);
  const [showResourcePage, setShowResourcePage] = useState(false);
  const [showAddSubeventModal, setShowAddSubeventModal] = useState(false);
  const [tab, setTab] = useState(initialTab);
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

  const nowBg = useMemo(() => nowBelgradeStrings(), []);
  const locked = useMemo(() => isEventLocked(event, nowBg), [event, nowBg]);

  const [canceling, setCanceling] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [showAddTicketModal, setShowAddTicketModal] = useState(false);
  const [showEditTicketModal, setShowEditTicketModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);

  const canDelete = useMemo(() => {
    if (!event) return false;
    const s = statusForEvent(event, nowBg).text; // "Upcoming" | "Ongoing" | "Ended" | "Canceled"
    return event.isCanceled || s === "Ended";
  }, [event, nowBg]);

  const disableDelete = deleting || !canDelete;
  const disableCancel = canceling || locked;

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
        const status = err?.response?.status;
        if (status === 404 || status === 410) {
          redirectToOrg();
          return;
        }
        setApiError("Failed to load data.");
      } finally {
        setLoading(false);
      }
    }
    fetchAll();
  }, [eventId]);
  useEffect(() => {
    const revalidateIfNeeded = async () => {
      try {
        
        await api.get(`/events/${eventId}`);
        
      } catch (err) {
        const status = err?.response?.status;
        if (status === 404 || status === 410) {
          redirectToOrg();
        }
      }
    };

    const onPageShow = (e) => {
      if (e.persisted) {
        
        revalidateIfNeeded();
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        revalidateIfNeeded();
      }
    };

  window.addEventListener("pageshow", onPageShow);
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    window.removeEventListener("pageshow", onPageShow);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}, [eventId, orgId, navigate]);


  useEffect(() => {
    if (event?.isFree && tab === "tickets") {
      switchTab("resources");
    }
  }, [event, tab]);

  useEffect(() => {
    if ( confirmDeleteReservation?.reservationId  && confirmDeleteReservation.isForPurchase) {
      api
        .get(`/user/user-reservation-count/${confirmDeleteReservation.reservationId }`)
        .then((res) => setUserReservationCount(res.data))
        .catch(() => setUserReservationCount(0));        
    } else {
      setUserReservationCount(0);
    }
  }, [confirmDeleteReservation]);

  async function handleCancelEvent() {
    if (!event) return;
    try {
      setApiError("");
      setCanceling(true);
      await api.post(`/events/${eventId}/cancel`);
      
      setEvent(prev => (prev ? { ...prev, isCanceled: true } : prev));

      const [supplierRes, reservationsRes, ticketRes, ticketStatsRes] = await Promise.all([
        api.get(`/resourcereservation/suppliers-with-available-resources`),
        api.get(`/resourcereservation/event/${eventId}`),
        api.get(`/ticket-types/event/${eventId}`),
        api.get(`/ticket-types/stats/${eventId}`)
      ]);
      setSuppliers(supplierRes.data);
      setResources(reservationsRes.data);
      setTicketTypes(ticketRes.data);
      setTicketStats(ticketStatsRes.data);
    } catch (err) {
      setApiError(err.response?.data || "Failed to cancel event.");
    } finally {
      setCanceling(false);
    }
  }

  async function handleDeleteEvent() {
    if (!event) return;
    try {
      setApiError("");
      setDeleting(true);
      await api.delete(`/events/${eventId}`);
      navigate(`/organizer/${orgId}`, { replace: true });
    } catch (err) {
      setApiError(err.response?.data || "Failed to delete event.");
    } finally {
      setDeleting(false);
    }
  }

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

  const handleDeleteSubevent = (subeventId) => {
    setPendingSubeventId(subeventId);
    setShowDeleteSubeventModal(true);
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

  function switchTab(next) {
    setTab(next);
    const current = new URLSearchParams(searchParams);
    current.set("tab", next);
    setSearchParams(current, { replace: true });
    localStorage.setItem(`eventTab:${eventId}`, next);
  }

  // ADD TICKET TYPE
  async function handleAddTicketType({ type, price, quantity }) {
    const payload = [{
      EventId: eventId,
      Type: type,
      Price: price,
      Quantity: quantity,
      Sold: 0
    }];
    await api.post(`/ticket-types`, payload);
    const [ticketRes, ticketStatsRes] = await Promise.all([
      api.get(`/ticket-types/event/${eventId}`),
      api.get(`/ticket-types/stats/${eventId}`)
    ]);
    setTicketTypes(ticketRes.data);
    setTicketStats(ticketStatsRes.data);
  }

  // EDIT TICKET TYPE (type & quantity)
  async function handleSaveTicketType({ id, type, quantity }) {
    try {
    await api.put(`/ticket-types/${id}`, { type, quantity });
  } catch (err) {
    const msg = err?.response?.data?.message || "Update failed.";
    // važno: bacamo Error da modal može da ga prikaže ispod polja
    throw new Error(msg);
  }
    const [ticketRes, ticketStatsRes] = await Promise.all([
      api.get(`/ticket-types/event/${eventId}`),
      api.get(`/ticket-types/stats/${eventId}`)
    ]);
    setTicketTypes(ticketRes.data);
    setTicketStats(ticketStatsRes.data);
  }

  if (loading) return <Loader />;

  if (showResourcePage) {

    if (!event) return <Loader />;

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
        eventStartTime={event?.startTime}
        eventEndTime={event?.endTime}  
        eventZoneCenter={{ lat: event?.latitude, lng: event?.longitude }}
        eventZoneRadius={event?.zoneRadius}
      />
    );
  }

  return (
    <>
      <div className="manageevent-header">
        <button className="back-btn" onClick={() => navigate(`/organizer/${orgId}`, { replace: true })}>
          <FaArrowLeft />
        </button>
        <img src={logo} className="main-logo2" alt="logo" />
        <div className="manageevent-title">Manage event</div>
      </div>

      <div className="manageevent-container">
        <div className="event-main-info">
          <div>
            <div className="event-title-row">
              <div className="event-name">{event?.name || <Loader />}
                 <button
                  className="map-btn"
                  onClick={() => navigate(`/organizer/${orgId}/event/${eventId}/map`)}
                >
                  🧭 Event map
                </button>
              </div>
              <div>
              <button
                className="cancel-btn"
                disabled={disableCancel}
                onClick={() => setShowCancelConfirm(true)}
                title={event?.isCanceled ? "Event is canceled" : "Cancel event"}
              >
                {canceling ? "Cancelling..." : "Cancel event"}
              </button>

              <button
                className="event-trash-btn"
                disabled={disableDelete}
                onClick={() => setShowDeleteConfirm(true)}
                title={
                  canDelete
                    ? "Delete event"
                    : "Have to be Canceled or Ended to delete!"
                }
              >
                {deleting ? "..." : <FaTrash />}
              </button>
            </div>
            </div>

            <div className="event-meta-row">
              <span className="icon blue">📅</span> <span>{event?.startDate === event?.endDate ? formatDate(event?.startDate) : `${formatDate(event?.startDate)} - ${formatDate(event?.endDate)}`}</span>
              <span className="icon blue">🏙️</span> <span>{event?.location}</span>
              <span className="icon blue">👤</span>
              <span>
                {event?.isFree
                  ? "Free event"
                  : `${ticketTypes.reduce((sum, t) => sum + (t.sold || 0), 0)}/${ticketTypes.reduce((sum, t) => sum + (t.quantity || 0), 0)}`}
              </span>

              <span className="icon blue">🅣</span> <span>{event?.type}</span>
            </div>
          </div>
        </div>

        <div className="tab-bar">
          <button className={tab === "resources" ? "tab-active" : ""} onClick={() => switchTab("resources")}>Resources</button>
          {!event?.isFree && (<button className={tab === "tickets" ? "tab-active" : ""} onClick={() => switchTab("tickets")}>Tickets</button>)}
          <button className={tab === "schedule" ? "tab-active" : ""} onClick={() => switchTab("schedule")}>Schedule</button>
          <button className={tab === "users" ? "tab-active" : ""} onClick={() => switchTab("users")}>Users</button>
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
                <button className="add-resource-btn" onClick={() => setShowResourcePage(true)} disabled={locked} >Add resources</button>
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
                        { r.isForPurchase && ( !r.isFree ? <span> Price: { r.price}$ </span> : <span> Free </span> ) }
                        <span>Reserved: {r.sold} </span> 
                        { r.isForPurchase &&  <span>Reserved by users: {r.sold - r.amount}</span> }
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
                        <button className="edit-btn" disabled={locked} onClick={() => !locked && handleEditReservation(r)}><FaEdit /></button>
                        <button className="delete-btn" disabled={locked} onClick={() => !locked && setConfirmDeleteReservation(r)}><FaTrash /></button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
          {tab === "tickets" && !event?.isFree && (
            <>
              <div className="event-resources-title-row" style={{marginTop: "-8px"}}>
                <div>
                  <div className="event-resources-title">Tickets</div>
                  <div className="event-resources-sub">Manage ticket types for this event</div>
                </div>
                <button
                  className="add-resource-btn"
                  onClick={() => setShowAddTicketModal(true)}
                  disabled={locked}
                >
                  Add ticket type
                </button>
              </div>

              <ManageEventPageTickets
                ticketTypes={ticketTypes}
                isFree={event?.isFree}
                ticketStats={ticketStats}
                freeEventAttendees={freeEventAttendees}
                maxPeople={event?.maxPeople}
                onEditTicket={(t) => { setSelectedTicket(t); setShowEditTicketModal(true); }}
                locked={locked}  
              />

              <AddTicketTypeModal
                open={showAddTicketModal}
                onClose={() => setShowAddTicketModal(false)}
                onAdd={handleAddTicketType}
                eventName={event?.name}
              />

              <EditTicketTypeModal
                open={showEditTicketModal}
                onClose={() => setShowEditTicketModal(false)}
                ticket={selectedTicket}
                onSave={handleSaveTicketType}
                eventName={event?.name}
              />
            </>
          )}
          {tab === "schedule" && (
            <div>
              <div className="event-resources-title-row">
                <div>
                  <div className="event-resources-title">Subevents schedule</div>
                  <div className="event-resources-sub">All subevents for this event</div>
                </div>
                <button className="add-resource-btn" onClick={() => setShowAddSubeventModal(true)} disabled={locked}>Add subevent</button>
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
                            <button className="edit-btn" disabled={locked} onClick={() => !locked && handleEditSubevent(s)}>
                              <FaEdit />
                            </button>
                            <button
                              className="delete-btn"
                              disabled={locked}
                              onClick={() => !locked && handleDeleteSubevent(s.id || s._id)}
                              title={isUsed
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
              {event && (<AddSubeventModal
                open={showAddSubeventModal}
                onClose={() => setShowAddSubeventModal(false)}
                eventId={eventId}
                onAdd={handleAddSubevent}
                eventZoneCenter={{ lat: event.latitude, lng: event.longitude }}
                eventZoneRadius={event.zoneRadius}
                eventStartDate={event.startDate}
                eventEndDate={event.endDate}
                eventStartTime={event.startTime}
                eventEndTime={event.endTime}
              />
              )}

              {event && (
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
              )}
            </div>
          )}
          {tab === "users" && (
            <ManageEventPageUsers 
              eventId={eventId} 
              isFree={event?.isFree}
              eventName={event?.name} 
            />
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
            eventName={event?.name}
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
            try {
              const affected = resources.filter(r => r.subeventId === pendingSubeventId);
              setShowDeleteSubeventModal(false);
              if (affected.length > 0) {
                await api.post('/resourcereservation/merge-and-delete-subevent', {
                  eventId,
                  subeventId: pendingSubeventId
                });
              } else {
                await api.delete(`/subevent/${pendingSubeventId}`);
              }
              setPendingSubeventId(null);
              await fetchSubevents();
              const res = await api.get(`/resourcereservation/event/${eventId}`);
              setResources(res.data);
            } catch (e) {
                alert("Failed to delete subevent");
            }
          }}
          onCancel={() => {
            setShowDeleteSubeventModal(false);
            setPendingSubeventId(null);
          }}
        />

        <ConfirmReservationDeleteModal
          reservation={confirmDeleteReservation}
          userReservationCount={userReservationCount}
          onCancel={() => setConfirmDeleteReservation(null)}
          onConfirm={() => {
            handleDeleteReservation(confirmDeleteReservation);
            setConfirmDeleteReservation(null);
          }}
        />

        <ConfirmActionModal
          open={showCancelConfirm}
          title="Cancel this event?"
          message={"You are canceling this event — attendees will be notified, and any purchases will be refunded."}
          confirmText="Yes"
          cancelText="Back"
          loading={canceling}
          variant="primary"
          onCancel={() => setShowCancelConfirm(false)}
          onConfirm={async () => { await handleCancelEvent(); setShowCancelConfirm(false); }}
        />

        <ConfirmActionModal
          open={showDeleteConfirm}
          title="Delete this event?"
          message={"This action cannot be undone."}
          confirmText="Yes"
          cancelText="Back"
          loading={deleting}
          variant="danger"
          onCancel={() => setShowDeleteConfirm(false)}
          onConfirm={async () => { await handleDeleteEvent(); setShowDeleteConfirm(false); }}
        />
      </div>
    </>
  );
}
