import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api";

export default function OrganizerPage() {

  const { id } = useParams();

  const navigate = useNavigate();

  const handleLogout = () => {

    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('userId');
    window.location.href = '/login';

  };

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 30 }}>

      <h2 style={{ marginBottom: 24 }}>My Events</h2>
      <button onClick={handleLogout}>Logout</button>
      <button style={{ marginBottom: 24 }} onClick={() => navigate(`/organizer/${id}/create-event`)}>Create Event</button>
      
    </div>
  );
}