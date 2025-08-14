import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api";
import L from "leaflet";
import "./EventMapPage.css";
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

function ResizeWatcher({ trigger }) {
  const map = useMap();
  useEffect(() => {
    map.invalidateSize();
  }, [trigger, map]);
  return null;
}

export default function EventMapPage()
{

    const { orgId, eventId } = useParams();
    const navigate = useNavigate();
    const [event, setEvent] = useState(null);
    const [subevents, setSubevents] = useState([]);
    const [resources, setResources] = useState([]);
    const [selected, setSelected] = useState(null);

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
            </div>

            <div className="eventmap-content">
                <div className="eventmap-map-wrap">
                    {!event ? (
                    <div style={{ padding: 40, color: "#888", textAlign: "center" }}>Loading map...</div>
                    ) : (
                        <MapContainer
                            center={eventCenter}
                            zoom={15}
                            className="map"
                        >
                            <ResizeWatcher trigger={selected} />
                            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

                            {event.zoneRadius > 0 && (
                            <Circle
                                center={eventCenter}
                                radius={event.zoneRadius}
                                pathOptions={{ color: "#295bec", fillOpacity: 0.18 }}
                            />
                            )}
            
                            <Marker
                                position={eventCenter}
                                icon={eventIcon}
                                eventHandlers={{
                                    click: () => handleMarkerClick('event', event)
                                }}
                            />
            
                            {subevents.map(s => (
                            <Marker
                                key={s.id || s._id}
                                position={[s.latitude, s.longitude]}
                                icon={subeventIcon}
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
                            <div className="eventmap-info-section"><b>Date:</b> {formatDate(selected.data.startDate)} – {formatDate(selected.data.endDate)}</div>
                            <div className="eventmap-info-section"><b>Zone radius:</b> {eventRadius}m</div>
                        </div>
                        ) : selected.type === "subevent" ? (
                        <div>
                            <h2>Subevent</h2>
                            <div className="eventmap-info-section"><b>Name:</b> {selected.data.name}</div>
                            <div className="eventmap-info-section"><b>Location:</b> {selected.data.location}</div>
                            <div className="eventmap-info-section"><b>Date:</b> {formatDate(selected.data.dateFrom)} – {formatDate(selected.data.dateTo)}</div>
                            <div className="eventmap-info-section"><b>Time:</b> {selected.data.timeFrom} – {selected.data.timeTo}</div>

                            {getResourcesForSubevent(selected.data.id || selected.data._id).length > 0 && (
                            <>
                                <div className="eventmap-info-section" style={{marginTop: 10}}><b>Resources:</b></div>
                                <ul>
                                {getResourcesForSubevent(selected.data.id || selected.data._id).map(r => (
                                    <li key={r.reservationId || r._id}>
                                    <b>{r.resourceType}:</b> {r.resourceDescription} (<b>{r.amount}</b>)
                                    </li>
                                ))}
                                </ul>
                            </>
                            )}
                        </div>
                        ) : (
                        <div>
                            <h2>Resource</h2>
                            <div className="eventmap-info-section"><b>Type:</b> {selected.data.resourceType}</div>
                            <div className="eventmap-info-section"><b>Description:</b> {selected.data.resourceDescription}</div>
                            <div className="eventmap-info-section"><b>Amount:</b> {selected.data.amount}</div>
                            <div className="eventmap-info-section"><b>Location:</b> {selected.data.location}</div>
                            <div className="eventmap-info-section"><b>Date:</b> {formatDate(selected.data.dateFrom)} – {formatDate(selected.data.dateTo)}</div>
                            <div className="eventmap-info-section"><b>Time:</b> {selected.data.timeFrom} – {selected.data.timeTo}</div>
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