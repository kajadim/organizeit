import React, { useEffect, useState } from "react";
import api from "../api";

const ManageEventPageUsers = ({ eventId, isFreeEvent }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    console.log("📌 Primljen eventId:", eventId);
    console.log("📌 Da li je event besplatan:", isFreeEvent);

    if (!eventId) {
      setError("Nije prosleđen event ID.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    api
      .get(`/user/by-event/${eventId}`)
      .then((res) => {
        console.log("📌 API response:", res.data);
        if (Array.isArray(res.data)) {
          setUsers(res.data);
        } else {
          setUsers([]);
        }
      })
      .catch((err) => {
        console.error("❌ Greška prilikom učitavanja korisnika:", err);
        setError("Greška prilikom učitavanja korisnika.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [eventId]);

  if (loading) return <p>Učitavanje korisnika...</p>;
  if (error) return <p style={{ color: "red" }}>{error}</p>;
  if (users.length === 0) return <p>Nema prijavljenih korisnika za ovaj događaj.</p>;

  return (
    <div>
      <h3>Korisnici prijavljeni na događaj</h3>
      <ul>
        {users.map((user) => (
          <li key={user.userId} style={{ marginBottom: "16px" }}>
            <strong>{user.name} {user.surname}</strong> ({user.email})

            {user.tickets && user.tickets.length > 0 && (
              <div style={{ marginLeft: "10px" }}>
                <p><u>Karte:</u></p>
                <ul>
                  {user.tickets.map((ticket, idx) => (
                    <li key={idx}>
                      {ticket.ticketName} - {ticket.amountReserved} kom
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {user.resources && user.resources.length > 0 && (
              <div style={{ marginLeft: "10px" }}>
                <p><u>Resursi:</u></p>
                <ul>
                  {user.resources.map((res, idx) => (
                    <li key={idx}>
                      {res.resourceName} - {res.amountReserved} kom
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        ))}
      </ul>

      {isFreeEvent && (
        <p style={{ marginTop: "20px", color: "green" }}>
          ⚠️ Ovaj događaj je besplatan – korisnici nisu morali da kupe karte.
        </p>
      )}
    </div>
  );
};

export default ManageEventPageUsers;
