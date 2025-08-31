import React, { useEffect, useState, useMemo, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api";
import L from "leaflet";
import "./EventMapPage.css";
import { nowBelgradeStrings, statusForEvent } from "./EventStatus";
import { Circle, MapContainer, Marker, TileLayer, useMap } from "react-leaflet";

const eventIcon = new L.Icon({
  iconUrl: "/photos/marker-icon.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const subeventIcon = new L.Icon({
  iconUrl: "/photos/marker-icon-green.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const resourceIcon = new L.Icon({
  iconUrl: "/photos/marker-icon-yellow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

function formatDate(dateStr) {
  if (!dateStr) return "-";
  let parts = typeof dateStr === "string" ? dateStr.split("T")[0].split("-") : [];
  if (parts.length === 3) return `${parts[2]}.${parts[1]}.${parts[0]}.`;
  return dateStr;
}

function MapAutoResize({ depsKey, observeEl }) {
  const map = useMap();

  useEffect(() => {
    map.whenReady(() => setTimeout(() => map.invalidateSize(), 0));
  }, [map]);

  useEffect(() => { map.invalidateSize(); }, [map, depsKey]);

  useEffect(() => {
    const onResize = () => map.invalidateSize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [map]);

  useEffect(() => {
    if (!observeEl?.current) return;
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(observeEl.current);
    return () => ro.disconnect();
  }, [map, observeEl]);

  return null;
}

function FitCircleOnEdit({ editZone, draftCenter, draftRadius }) {
  const map = useMap();

  useEffect(() => {
    if (!editZone) return;
    if (!draftCenter || !Number.isFinite(draftRadius) || draftRadius <= 0) return;

    map.whenReady(() => {
      requestAnimationFrame(() => {
        const bounds = L
          .latLng(draftCenter.lat, draftCenter.lng)
          .toBounds(Math.max(1, draftRadius));

        map.invalidateSize();
        map.fitBounds(bounds, { padding: [32, 32], maxZoom: 17, animate: true });
      });
    });
  }, [editZone, draftCenter?.lat, draftCenter?.lng, draftRadius, map]);

  return null;
}

function distanceMeters(a, b) {
  const toRad = (x) => (x * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function collectConstraintPins(subevents, resources) {
  const arr = [];
  for (const s of subevents) {
    if (Number.isFinite(s.latitude) && Number.isFinite(s.longitude)) {
      arr.push({ lat: s.latitude, lng: s.longitude, kind: "subevent", id: s.id || s._id });
    }
  }
  for (const r of resources) {
    if (!r.subeventId && Number.isFinite(r.latitude) && Number.isFinite(r.longitude)) {
      arr.push({ lat: r.latitude, lng: r.longitude, kind: "resource", id: r.reservationId || r._id });
    }
  }
  return arr;
}

function minRadiusToCoverAll(center, pins) {
  if (!center || !pins?.length) return 0;
  let maxD = 0;
  for (const p of pins) maxD = Math.max(maxD, distanceMeters(center, p));
  return Math.ceil(maxD);
}

export default function EventMapPage()
{

    const { orgId, eventId } = useParams();
    const navigate = useNavigate();
    const [event, setEvent] = useState(null);
    const [subevents, setSubevents] = useState([]);
    const [resources, setResources] = useState([]);
    const [selected, setSelected] = useState(null);
    const [resIndex, setResIndex] = useState(0);

    const nowBg = useMemo(() => nowBelgradeStrings(), []);

    const [editZone, setEditZone] = useState(false);  
    const [draftCenter, setDraftCenter] = useState(null);
    const [draftRadius, setDraftRadius] = useState(0); 

    const mapWrapRef = useRef(null);

    const isUpcoming = useMemo(() => {
        if (!event) return false;
        const s = statusForEvent(event, nowBg).text;
        return s === "Upcoming" && !event.isCanceled;
    }, [event, nowBg]);

    useEffect(() => {
        if (event) {
            setDraftCenter({ lat: event.latitude, lng: event.longitude });
            setDraftRadius(event.zoneRadius ?? 0);
        }
    }, [event]);

    const pins = useMemo(() => collectConstraintPins(subevents, resources), [subevents, resources]);

    const minNeeded = useMemo(
        () => (draftCenter ? minRadiusToCoverAll(draftCenter, pins) : 0),
        [draftCenter, pins]
    );

    const isZoneValid = useMemo(() => draftRadius >= minNeeded, [draftRadius, minNeeded]);

    const formatDateTime = (dateStr, timeStr) => {
        if (!dateStr) return "-";
        const d = formatDate(dateStr);

        if (!timeStr) return d;

        const t = timeStr.length >= 5 ? timeStr.slice(0, 5) : timeStr;
        return `${d} ${t}h`;
    };

    useEffect(() => {
        if (selected?.type === "subevent") setResIndex(0);
    }, [selected?.type, selected?.data?.id, selected?.data?._id]);

    useEffect(() => {
        async function fetchAll() {
            const [eventRes, subRes, resRes] = await Promise.all([
                api.get(`/events/${eventId}`),
                api.get(`/subevent/by-event/${eventId}`),
                api.get(`/resourcereservation/event/${eventId}`)
            ]);
            setEvent(eventRes.data);
            setSubevents(subRes.data);
            setResources(resRes.data);
        }
        fetchAll();
    }, [eventId]);

    const eventCenter = event ? [event.latitude, event.longitude] : [44.01, 20.91];
    const eventRadius = event?.zoneRadius ?? 0;

    const handleMarkerClick = (type, data) => setSelected({ type, data });

    const getResourcesForSubevent = (subeventId) =>
    resources.filter(r => r.subeventId === subeventId);


    function getResourcePin(r) {
        if (r.subeventId) {
        const s = subevents.find(su => su.id === r.subeventId || su._id === r.subeventId);
        if (s) return [s.latitude, s.longitude];
        }
        return [r.latitude, r.longitude];
    }

    return (

         <div className="eventmap-main">

            <div className="eventmap-legend-bar">
                <button className="eventmap-back-btn" onClick={() => navigate(-1)}>
                    ← Back
                </button>
                <div className="eventmap-legend-center">
                    <div className="eventmap-legend-title">Legend</div>
                        <div className="eventmap-legend">
                            <div>
                            <img src="/photos/marker-icon.png" alt="Main" className="legend-pin" /> Main event
                            </div>
                            <div>
                            <img src="/photos/marker-icon-green.png" alt="Subevent" className="legend-pin" /> Subevent
                            </div>
                            <div>
                            <img src="/photos/marker-icon-yellow.png" alt="Resource" className="legend-pin" /> Resource
                            </div>
                        </div>
                </div>
                <div className="eventmap-legend-actions">
                    <button
                        className={`zone-edit-btn ${editZone ? 'on' : ''}`}
                        onClick={() => setEditZone(v => !v)}
                        disabled={!isUpcoming}
                        title={isUpcoming ? "" : "Zone can be edited only for Upcoming events"}
                    >
                        {editZone ? "Done editing" : "Edit zone"}
                    </button>
                </div>
            </div>

            <div className="eventmap-content">
                <div className="eventmap-map-wrap" ref={mapWrapRef}>
                    {!event ? (
                    <div style={{ padding: 40, color: "#888", textAlign: "center" }}>Loading map...</div>
                    ) : (
                        <MapContainer
                            center={eventCenter}
                            zoom={15}
                            className="map"
                        >
                            <MapAutoResize depsKey={`${editZone}-${selected?.type ?? ''}-${resIndex}-${subevents.length}-${resources.length}`} observeEl={mapWrapRef}/>
                            <FitCircleOnEdit editZone={editZone} draftCenter={draftCenter} draftRadius={draftRadius} />
                            <TileLayer
                                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> contributors'
                            />

                            {editZone
                                ? (draftCenter && draftRadius > 0 && (
                                    <Circle
                                        center={[draftCenter.lat, draftCenter.lng]}
                                        radius={draftRadius}
                                        pathOptions={{ color: isZoneValid ? "#295bec" : "#e11d48", fillOpacity: 0.18 }}
                                        interactive={false}
                                    />
                                ))
                                : (event && event.zoneRadius > 0 && (
                                    <Circle
                                        center={[event.latitude, event.longitude]}
                                        radius={event.zoneRadius}
                                        pathOptions={{ color: "#295bec", fillOpacity: 0.18 }}
                                        interactive={false}
                                    />
                                ))
                            }
            
                            <Marker
                                position={draftCenter ? [draftCenter.lat, draftCenter.lng] : eventCenter}
                                icon={eventIcon}
                                draggable={isUpcoming && editZone}
                                autoPanOnFocus={false}
                                eventHandlers={{
                                    dragend: (e) => {
                                    if (!(isUpcoming && editZone)) return;
                                    const { lat, lng } = e.target.getLatLng();
                                    setDraftCenter({ lat, lng });
                                    },
                                    click: () => !editZone && handleMarkerClick('event', event)
                                }}
                            />
            
                            {subevents.map(s => (
                            <Marker
                                key={s.id || s._id}
                                position={[s.latitude, s.longitude]}
                                icon={subeventIcon}
                                autoPanOnFocus={false}
                                eventHandlers={{
                                    click: () => handleMarkerClick('subevent', s)
                                }}
                            />
                            ))}
            
                            {resources
                            .filter(r => !r.subeventId)
                            .map(r => (
                                <Marker
                                    key={r.reservationId || r._id}
                                    position={getResourcePin(r)}
                                    icon={resourceIcon}
                                    autoPanOnFocus={false}
                                    eventHandlers={{
                                        click: () => handleMarkerClick('resource', r)
                                    }}
                                />
                            ))}
                        </MapContainer>
                    )}
                </div>  



                <div className="eventmap-info-card">
                    {selected ? (
                        selected.type === "event" ? (
                        <div>
                            <h2>Main Event</h2>
                            <div className="eventmap-info-section"><b>Name:</b> {selected.data.name}</div>
                            <div className="eventmap-info-section"><b>Location:</b> {selected.data.location}</div>
                            <div className="eventmap-info-section"><b>Start:</b> {formatDateTime(selected.data.startDate, selected.data.startTime)}</div>
                            <div className="eventmap-info-section"><b>End:</b> {formatDateTime(selected.data.endDate, selected.data.endTime)}</div>
                            <div className="eventmap-info-section"><b>Zone radius:</b> {eventRadius}m</div>
                        </div>
                        ) : selected.type === "subevent" ? (
                            <div>
                                <h2>Subevent</h2>
                                <div className="eventmap-info-section"><b>Name:</b> {selected.data.name}</div>
                                <div className="eventmap-info-section"><b>Location:</b> {selected.data.location}</div>
                                <div className="eventmap-info-section"><b>Start:</b> {formatDateTime(selected.data.dateFrom, selected.data.timeFrom)}</div>
                                <div className="eventmap-info-section"><b>End:</b> {formatDateTime(selected.data.dateTo, selected.data.timeTo)}</div>

                                {(() => {
                                const list = getResourcesForSubevent(selected.data.id || selected.data._id);
                                
                                if (!list.length) return null;

                                const r = list[Math.min(resIndex, list.length - 1)];
                                const showPager = list.length > 1;

                                return (
                                <div>
                                    <div className="eventmap-info-section" style={{ marginTop: 10, marginBottom: 8 }}>
                                    <b>Resources:</b>
                                    </div>

                                    {showPager && (
                                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                                        <button
                                        type="button"
                                        onClick={() => setResIndex(i => (i > 0 ? i - 1 : list.length - 1))}
                                        style={{
                                            padding: "6px 10px",
                                            fontSize: 14,
                                            background: "#e5e8fa",
                                            color: "#2a33b8",
                                            border: "1px solid #d7def5",
                                            borderRadius: 8,
                                            fontWeight: 600,
                                            cursor: "pointer"
                                        }}
                                        >
                                        ‹ Prev
                                        </button>

                                        <div style={{ fontWeight: 700, color: "#294bbd" }}>
                                        {resIndex + 1} / {list.length}
                                        </div>

                                        <button
                                        type="button"
                                        onClick={() => setResIndex(i => (i + 1) % list.length)}
                                        style={{
                                            padding: "6px 10px",
                                            fontSize: 14,
                                            background: "#e5e8fa",
                                            color: "#2a33b8",
                                            border: "1px solid #d7def5",
                                            borderRadius: 8,
                                            fontWeight: 600,
                                            cursor: "pointer"
                                        }}
                                        >
                                        Next ›
                                        </button>
                                    </div>
                                    )}

                                    <div className="resource-list-item">
                                    <div className="res-line">
                                        <span className="res-type">{r.resourceType}</span>
                                        <span className="res-desc"> — {r.resourceDescription}</span>
                                        <span className="res-amt"> (<b>{r.amount}</b>)</span>
                                    </div>
                                    <div className="res-meta">
                                        <span><b>Start:</b> {formatDateTime(r.dateFrom, r.timeFrom)}</span>
                                        <span><b>End:</b> {formatDateTime(r.dateTo, r.timeTo)}</span>
                                    </div>
                                    </div>
                                </div>
                                );
                                })()}
                            </div>
                            ) : (
                                                    <div>
                                                        <div>
                            <h2>Resource</h2>
                            <div className="eventmap-info-section"><b>Type:</b> {selected.data.resourceType}</div>
                            <div className="eventmap-info-section"><b>Description:</b> {selected.data.resourceDescription}</div>
                            <div className="eventmap-info-section"><b>Amount:</b> {selected.data.amount}</div>
                            <div className="eventmap-info-section"><b>Location:</b> {selected.data.location}</div>
                            <div className="eventmap-info-section"><b>Start:</b> {formatDateTime(selected.data.dateFrom, selected.data.timeFrom)}</div>
                            <div className="eventmap-info-section"><b>End:</b> {formatDateTime(selected.data.dateTo, selected.data.timeTo)}</div>
                            </div>
                        </div>
                        )
                    ) : (
                        <div className="eventmap-empty-info-flex">
                        <span className="eventmap-empty-big-emoji" role="img" aria-label="pin">📌</span>
                        <span className="eventmap-empty-message">
                            Select a pin on the map to see details
                        </span>
                        </div>
                    )}
                </div>
                {editZone && isUpcoming && (
                    <div className="eventmap-zone-card">
                        <h3>Zone settings</h3>

                        <div className="z-row">
                        <b>Center:</b>{" "}
                        {draftCenter ? `${draftCenter.lat.toFixed(6)}, ${draftCenter.lng.toFixed(6)}` : "-"}
                        </div>

                        <div className="z-row">
                        <label>Radius (m):</label>
                        <input
                            type="number"
                            min="0"
                            step="1"
                            value={draftRadius}
                            onChange={e => setDraftRadius(Math.max(0, Number(e.target.value) || 0))}
                            style={{ width: 120, marginLeft: 10 }}
                        />
                        </div>

                        <input
                        className="z-range"
                        type="range"
                        min={0}
                        max={Math.max(5000, minNeeded + 200)}
                        value={draftRadius}
                        onChange={e => setDraftRadius(Number(e.target.value))}
                        />

                        <div className="z-row">
                        <small>Min needed to cover all pins: <b>{minNeeded} m</b></small>
                        </div>

                        
                        <div className={`z-error ${!isZoneValid ? 'show' : ''}`}>
                            ❗ Current radius does not cover all subevents/resources.
                        </div>

                        <div className="z-actions">
                        <button
                            type="button"
                            onClick={() => setDraftRadius(minNeeded)}
                            className="z-btn"
                        >
                            Snap to cover all
                        </button>

                        <button
                            type="button"
                            className="z-btn primary"
                            disabled={!isZoneValid}
                            onClick={async () => {
                            try {
                                await api.put(`/events/${eventId}/zone`, {
                                latitude: draftCenter.lat,
                                longitude: draftCenter.lng,
                                zoneRadius: draftRadius
                                });
                                setEvent(prev => prev ? ({
                                ...prev,
                                latitude: draftCenter.lat,
                                longitude: draftCenter.lng,
                                zoneRadius: draftRadius
                                }) : prev);
                                setEditZone(false);
                            } catch (e) {
                                alert("Failed to save zone.");
                            }
                            }}
                        >
                            Save zone
                        </button>
                        </div>

                        <div className="z-tip">
                        Tip: drag the blue marker to move center while editing.
                        </div>
                    </div>
                )}
            </div>
            
            <div className="eventmap-footer">
              <div className="eventmap-footer-row">
                <div className="eventmap-stats">
                  <span className="eventmap-stat"><span style={{ fontSize: 28 }}>🟦</span> Main event: <b>{event?.name || "-"}</b></span>
                  <span className="eventmap-stat"><span style={{ fontSize: 26 }}>🟩</span> Subevents: <b>{subevents.length}</b></span>
                  <span className="eventmap-stat"><span style={{ fontSize: 26 }}>🟨</span> Resources: <b>{resources.length}</b></span>
                </div>
                <div className="eventmap-footer-tip">
                  <span className="footer-span">💡</span>
                  Tip: Click any marker to explore details. Use the legend above for marker meaning.
                </div>
              </div>
            </div>       

        </div>
            
    )
}