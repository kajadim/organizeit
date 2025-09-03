import React, { useEffect, useMemo, useState } from "react";
import api from "../api";
import "./ManageEventPageUsers.css";

const PAGE_SIZES = [2, 5, 10, 20, 50, 100];

const ManageEventPageUsers = ({ eventId, isFree, eventName }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(total / pageSize)),
    [total, pageSize]
  );

  useEffect(() => {
    setPage(1);
  }, [eventId, pageSize, q]);

  useEffect(() => {
    if (!eventId) {
      setError("Event ID is missing.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    api
      .get(`/user/by-event/${eventId}`, {
        params: { page, pageSize, q: q || undefined },
      })
      .then((res) => {
        const data = res.data || {};
        const items = data.items ?? data.Items ?? [];
        const tot = data.total ?? data.Total ?? items.length;
        setUsers(items);
        setTotal(tot);
      })
      .catch(() => {
        setError("Error loading users.");
        setUsers([]);
        setTotal(0);
      })
      .finally(() => setLoading(false));
  }, [eventId, page, pageSize, q]);

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  return (
    <div className="users-tab-wrapper">
      <div className="event-resources-title-row">
        <div>
          <h3 className="event-resources-title">
            Users registered for this event
          </h3>
          <p className="event-resources-sub">
            Event: <span style={{ fontWeight: 600 }}>{eventName || "-"}</span>
          </p>
        </div>

        <div className="users-toolbar">
          <input
            className="users-search"
            placeholder="Search by name or email..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />

          <label className="users-page-size-label" htmlFor="usersPageSize">
            Show per page:
          </label>
          <select
            id="usersPageSize"
            className="users-page-size"
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
          >
            {PAGE_SIZES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <p className="info-message">Loading users...</p>
      ) : error ? (
        <p className="info-message error-message">{error}</p>
      ) : users.length === 0 ? (
        <p className="info-message">No users for this event.</p>
      ) : (
        <>
          <ul className="user-list">
            {users.map((user) => (
              <li key={user.userId || user.UserId} className="user-card">
                <div className="user-left">
                  <div className="user-name">
                    {(user.name ?? user.Name) || "-"}{" "}
                    {((user.surname ?? user.Surname) === "-" ? "" : (user.surname ?? user.Surname)) || ""}
                  </div>
                  <div className="user-email">{(user.email ?? user.Email) || ""}</div>

                  {(user.resources ?? user.Resources)?.length > 0 && (
                    <div className="user-reservation-row">
                      <div className="user-resources">
                        <span className="label-box">Using resources:</span>
                        {(user.resources ?? user.Resources).map((res, idx) => (
                          <span key={idx} className="resource-box">
                            {(res.amountReserved ?? res.AmountReserved)}x{" "}
                            {(res.resourceName ?? res.ResourceName)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {!isFree && (user.tickets ?? user.Tickets)?.length > 0 && (
                  <div className="user-tickets">
                    <ul>
                      {(user.tickets ?? user.Tickets).map((ticket, idx) => (
                        <li key={idx} className="ticket-box">
                          {(ticket.amountReserved ?? ticket.AmountReserved)}x{" "}
                          {(ticket.ticketName ?? ticket.TicketName)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            ))}
          </ul>

          <div className="users-pagination">
            <div className="users-range">
              Showing {start}–{end} of {total}
            </div>
            <div className="users-pager">
              <button
                className="pager-btn"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                ‹ Prev
              </button>
              <span className="pager-page">
                Page {page} / {totalPages}
              </span>
              <button
                className="pager-btn"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next ›
              </button>
            </div>
          </div>
        </>
      )}

      {isFree && !loading && total > 0 && (
        <p className="info-message free-event-msg">
          This is a free event – users didn't need to buy tickets.
        </p>
      )}
    </div>
  );
};

export default ManageEventPageUsers;