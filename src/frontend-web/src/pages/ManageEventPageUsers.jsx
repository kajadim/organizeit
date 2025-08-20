import React, { useEffect, useState } from "react";
import api from "../api";
import "./ManageEventPageUsers.css";

const ManageEventPageUsers = ({ eventId, isFreeEvent }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!eventId) {
      setError("Event ID is missing.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    api
      .get(`/user/by-event/${eventId}`)
      .then((res) => {
        if (Array.isArray(res.data)) {
          setUsers(res.data);
        } else {
          setUsers([]);
        }
      })
      .catch(() => {
        setError("Error loading users.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [eventId]);





  return (
    <div className="users-tab-wrapper">
      <div className="event-resources-title-row">
        <div>
          <h3 className="event-resources-title">Users registered for this event</h3>
          <p className="event-resources-sub">All users who registered and their reservations</p>
        </div>
      </div>

      {loading ? (
        <p className="info-message">Loading users...</p>
      ) : error ? (
        <p className="info-message error-message">{error}</p>
      ) : users.length === 0 ? (
        <p className="info-message">No users for this event.</p>
      ) : (
        <ul className="user-list">
          {users.map((user) => (
            <li key={user.userId} className="user-card">
              <div className="user-left">
                <div className="user-name">{user.name} {user.surname == "-" ? "" : user.surname}</div>
                <div className="user-email">{user.email}</div>
                {user.resources && user.resources.length > 0 && (
                  <div className="user-reservation-row">
                    <div className="user-resources">
                      <span className="label-box">Using resources:</span>
                      {user.resources.map((res, idx) => (
                        <span key={idx} className="resource-box">
                          {res.amountReserved}x {res.resourceName}
                        </span>
                      ))}
                    </div>
                  </div>


                )}

              </div>
              {!isFreeEvent && user.tickets && user.tickets.length > 0 && (
                <div className="user-tickets">
                  <ul>
                    {user.tickets.map((ticket, idx) => (
                      <li key={idx} className="ticket-box">
                        {ticket.amountReserved}x {ticket.ticketName}
                      </li>
                    ))}
                  </ul>
                </div>
              )}


            </li>
          ))}
        </ul>
      )}

      {isFreeEvent && !loading && users.length > 0 && (
        <p className="info-message free-event-msg">
          This is a free event – users didn't need to buy tickets.
        </p>
      )}
    </div>
  );
};

export default ManageEventPageUsers;
