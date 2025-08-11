import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api";
import L from "leaflet";
import "./EventMapPage.css";
import { Circle, MapContainer, Marker, TileLayer } from "react-leaflet";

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

export default function EventMapPage()
{

    const { orgId, eventId } = useParams();
    const navigate = useNavigate();
    const [event, setEvent] = useState(null);
    const [subevents, setSubevents] = useState([]);
    const [resources, setResources] = useState([]);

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
                            />
            
                            {subevents.map(s => (
                            <Marker
                                key={s.id || s._id}
                                position={[s.latitude, s.longitude]}
                                icon={subeventIcon}
                            />
                            ))}
            
                            {resources
                            .filter(r => !r.subeventId)
                            .map(r => (
                                <Marker
                                    key={r.reservationId || r._id}
                                    position={getResourcePin(r)}
                                    icon={resourceIcon}
                                />
                            ))}
                        </MapContainer>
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