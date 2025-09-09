import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api";
import { FaArrowLeft, FaTrash, FaEdit } from "react-icons/fa";
import Loader from "./Loader";
import EditResourceModal from "./EditResourceModal";
import "./ManageSubeventResourcePage.css"
import ConfirmReservationDeleteModal from "./ConfirmReservationDeleteModal";
import ResourceReservationPage from "./ResourceReservationPage";
import { nowBelgradeStrings, isEventLocked } from "./EventStatus";

function formatDate(dateStr) {
  if (!dateStr) return "-";
  let parts = typeof dateStr === "string" ? dateStr.split("T")[0].split("-") : [];
  if (parts.length === 3) return `${parts[2]}.${parts[1]}.${parts[0]}.`;
  return dateStr;
}

function getSupplierNameForResource(supplierId, suppliers) {
  if (!supplierId) return "-";
  const found = suppliers.find(s => s.supplierId === supplierId || s.id === supplierId);
  return found ? found.name : "-";
}
const rid = (r) => r.reservationId || r.ReservationId || r._id || r.id || r.Id;

const withSold = (listBySubevent, soldMap) =>
  (listBySubevent || []).map(r => {
    const id = rid(r);
    return {
      ...r,
      reservationId: id,
      sold: soldMap.get(id) ?? r.sold ?? r.Sold ?? 0, // prioritet iz /event
    };
  });

export default function ManageSubeventResourcePage() {
  const { orgId, eventId, subeventId } = useParams();
  const navigate = useNavigate();

  const [subevent, setSubevent] = useState(null);
  const [suppliers, setSuppliers] = useState([]);
  const [resources, setResources] = useState([]);
  const [editResource, setEditResource] = useState(null);
  const [loading, setLoading] = useState(true);

  const [pendingDelete, setPendingDelete] = useState(null);
  const [userReservationCount, setUserReservationCount] = useState(0);

  const [showAddResource, setShowAddResource] = useState(false);

  const [parentEvent, setParentEvent] = useState(null);
  const nowBg = useMemo(() => nowBelgradeStrings(), []);
  const locked = useMemo(() => isEventLocked(parentEvent, nowBg), [parentEvent, nowBg]);

  const resourceTypes = useMemo(() => {
    const set = new Set();
    (suppliers || []).forEach(s => {
      // u zavisnosti kako API vraća polja:
      const list = s.resources || s.Resources || [];
      list.forEach(r => {
        const t = r?.type ?? r?.Type ?? r?.resourceType ?? r?.ResourceType;
        if (t) set.add(t);
      });
    });
    return Array.from(set);
  }, [suppliers]);

  useEffect(() => {
    async function fetchAll() {
      setLoading(true);
      try {
        const [evtRes, subRes, supRes, subeventRes, eventRes] = await Promise.all([
          api.get(`/events/${eventId}`),                              
          api.get(`/subevent/${subeventId}`),                        
          api.get(`/resourcereservation/suppliers-with-available-resources`),
          api.get(`/resourcereservation/by-subevent/${subeventId}`),  
          api.get(`/resourcereservation/event/${eventId}`),           
        ]);

        setParentEvent(evtRes.data);
        setSubevent(subRes.data);
        setSuppliers(supRes.data);

        
        const soldMap = new Map(
          (eventRes.data || []).map(r => [rid(r), r.sold ?? r.Sold ?? 0])
        );

        setResources(withSold(subeventRes.data, soldMap));
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    }
    fetchAll();
  }, [eventId, subeventId]);


  async function handleAddResource({
    resourceId, amount, location, latitude, longitude,
    timeFrom, timeTo, subeventId: fixedSubId, dateFrom, dateTo,
    isForPurchase, isFree, price
  }) {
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
        subeventId: fixedSubId || null,
        dateFrom,
        dateTo,
        isForPurchase,
        isFree,
        price
      });
      setShowAddResource(false);
      const [supplierRes, subeventRes, eventRes] = await Promise.all([
        api.get(`/resourcereservation/suppliers-with-available-resources`),
        api.get(`/resourcereservation/by-subevent/${subeventId}`),
        api.get(`/resourcereservation/event/${eventId}`)
      ]);
      setSuppliers(supplierRes.data);
      const soldMap = new Map((eventRes.data || []).map(r => [rid(r), r.sold ?? r.Sold ?? 0]));
      setResources(withSold(subeventRes.data, soldMap));
    } catch (err) {
      alert(err.response?.data?.title || "Failed to reserve resource.");
    }
  }

  async function handleUpdateResource(updated) {
    await api.put(`/resourcereservation/reservation`, {
      ReservationId: updated.reservationId,
      Location: updated.location,
      Latitude: updated.latitude,
      Longitude: updated.longitude,
      Sold: updated.sold,
      DateFrom: updated.dateFrom,
      DateTo: updated.dateTo,
      TimeFrom: updated.timeFrom,
      TimeTo: updated.timeTo,
      SubeventId: updated.subeventId,
    });
    setEditResource(null);
    const [subeventRes, eventRes] = await Promise.all([
      api.get(`/resourcereservation/by-subevent/${subeventId}`),
      api.get(`/resourcereservation/event/${eventId}`),
    ]);
    const soldMap = new Map((eventRes.data || []).map(r => [rid(r), r.sold ?? r.Sold ?? 0]));
    setResources(withSold(subeventRes.data, soldMap));
  }

  const handleAskDelete = async (r) => {
    setPendingDelete(r);
    try {
      const res = await api.get(`/user/user-reservation-count/${r.reservationId}`);
      setUserReservationCount(res.data || 0);
    } catch {
      setUserReservationCount(0);
    }
  };

  async function handleDeleteResource(r) {
    await api.delete(`/resourcereservation/${r.reservationId}`);
    const [subeventRes, eventRes] = await Promise.all([
      api.get(`/resourcereservation/by-subevent/${subeventId}`),
      api.get(`/resourcereservation/event/${eventId}`),
    ]);
    const soldMap = new Map((eventRes.data || []).map(r => [rid(r), r.sold ?? r.Sold ?? 0]));
    setResources(withSold(subeventRes.data, soldMap));
  }

  if (loading) return <Loader />;

  if (!subevent) return <div style={{ padding: 48, color: "red" }}>Subevent not found</div>;

  if (showAddResource && subevent) {

    return (
      <ResourceReservationPage
        open={true}
        onClose={() => setShowAddResource(false)}
        onAdd={handleAddResource}
        resourceTypes={resourceTypes}
        suppliers={suppliers}
        eventId={eventId}
        subevents={[]}

        eventName={subevent.name}
        eventStartDate={subevent.dateFrom}
        eventEndDate={subevent.dateTo}
        eventStartTime={subevent.timeFrom}
        eventEndTime={subevent.timeTo}

        eventZoneCenter={{ lat: subevent.latitude, lng: subevent.longitude }}
        eventZoneRadius={0}

        lockedSubeventId={subevent.id || subevent._id}
        lockedSubevent={{
          id: subevent.id || subevent._id,
          name: subevent.name,
          latitude: subevent.latitude,
          longitude: subevent.longitude,
          location: subevent.location,
          dateFrom: subevent.dateFrom,
          dateTo: subevent.dateTo,
          timeFrom: subevent.timeFrom,
          timeTo: subevent.timeTo
        }}
      />
    );
}

  return (
    <div className="parent-wrapper">
      <div className="subevent-resource-header">
        <button
          className="subevent-back-btn"
          onClick={() => navigate(`/organizer/${orgId}/event/${eventId}`)}
          title="Back"
        >
          <FaArrowLeft />
        </button>
        <div className="subevent-header-info">
          <span className="subevent-name-title">Subevent: {subevent.name}</span>
          <span className="subevent-header-location">Location: {subevent.location}</span>
        </div>
        <button
          className="add-resource-btn"
          style={{ marginLeft: "auto" }}
          onClick={() => setShowAddResource(true)}
          disabled={locked}
        >
          Add resource
        </button>
      </div>
      <div className="subevent-resources-container">
        <div className="event-resources-title">Resources on subevent</div>
        <div className="event-resources-sub" style={{ marginBottom: 16 }}>
          Manage the resources needed for your subevent
        </div>
        {resources.length === 0 ? (
          <div style={{ color: "#888" }}>No resources for this subevent.</div>
        ) : (
          resources.map(r => (
            <div key={r.reservationId} className="resource-card">
              <div className="resource-main">
                <span className="resource-name">{r.resourceType}</span>
                <span className="resource-type">{r.resourceDescription}</span>
              </div>
              <div className="resource-info">
                <span>Amount: {r.amount}</span>
                <span>
                  Supplier: {getSupplierNameForResource(r.supplierId, suppliers)}
                </span>
                <span>Start date: {formatDate(r.dateFrom)} - {r.timeFrom}h</span>
                <span>End date: {formatDate(r.dateTo)} - {r.timeTo}h</span>
              </div>
              <div className="resource-actions2">
                <button className="resource-edit-btn" disabled={locked} onClick={() => !locked && setEditResource(r)}><FaEdit /></button>
                <button className="resource-delete-btn" disabled={locked} onClick={() => !locked && handleAskDelete(r)}><FaTrash /></button>

              </div>
            </div>
          ))
        )}
      </div>
      <EditResourceModal
        open={!!editResource}
        onClose={() => setEditResource(null)}
        resource={editResource}
        subevent={subevent}
        onUpdate={handleUpdateResource}
      />
      <ConfirmReservationDeleteModal
        reservation={pendingDelete}
        userReservationCount={userReservationCount}
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          await handleDeleteResource(pendingDelete);
          setPendingDelete(null);
          setUserReservationCount(0);
        }}
      />
    </div>
    
  );
}