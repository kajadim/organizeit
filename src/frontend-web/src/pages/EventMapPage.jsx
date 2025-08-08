import React from "react";
import { useNavigate } from "react-router-dom";
import "./EventMapPage.css";

export default function EventMapPage()
{
    const navigate = useNavigate();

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
        </div>
            
    )
}