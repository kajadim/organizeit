import React from "react";

function formatDate(dateStr) {
  if (!dateStr) return "-";
  const parts = typeof dateStr === "string" ? dateStr.split("T")[0].split("-") : [];
  return parts.length === 3 ? `${parts[2]}.${parts[1]}.${parts[0]}.` : dateStr;
}

export default function ConfirmReservationDeleteModal({
  reservation,
  userReservationCount,
  onCancel,
  onConfirm
}) {
  if (!reservation) return null;

  return (
    <div className="modal-bg">
      <div className="modal">
        <h3 style={{ marginBottom: "16px" }}>Confirm Deletion</h3>

        <p style={{ marginBottom: "12px" }}>
          Are you sure you want to delete this reservation?
        </p>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            marginBottom: "20px",
            lineHeight: "1.6"
          }}
        >
          <div>
            <b>{reservation.resourceType}</b> – {reservation.resourceDescription}
          </div>

          {reservation.location && (
            <div>
              <span style={{ fontWeight: "bold" }}>Location:</span><br />
              <span style={{ whiteSpace: "pre-wrap" }}>
                {reservation.location}
              </span>
            </div>
          )}

          <div>
            <span style={{ fontWeight: "bold" }}>From:</span>{" "}
            {formatDate(reservation.dateFrom)} – {reservation.timeFrom || "-"}h
          </div>

          <div>
            <span style={{ fontWeight: "bold" }}>To:</span>{" "}
            {formatDate(reservation.dateTo)} – {reservation.timeTo || "-"}h
          </div>

          {reservation.isForPurchase && (
            <div style={{ marginTop: "12px", fontWeight: "bold" }}>
              {userReservationCount === 0 ? (
                <span style={{ color: "#15803d" }}>
                  No user reserved this resource.
                </span>
              ) : reservation.isFree ? (
                <span style={{ color: "#b91c1c" }}>
                  There {userReservationCount === 1 ? "is" : "are"} {userReservationCount} user reservation{userReservationCount !== 1 && "s"} for this free resource.<br />
                  {userReservationCount === 1 ? "This reservation" : "These reservations"} will be canceled.
                </span>
              ) : (
                <span style={{ color: "#b91c1c" }}>
                  There are {userReservationCount} unit{userReservationCount !== 1 && "s"} purchased by users.<br />
                  Refund will be processed for a total of{" "}
                  <b>{(userReservationCount * reservation.price).toFixed(2)}€</b>.
                </span>
              )}
            </div>
          )}
        </div>

        <div className="modal-actions">
          <button onClick={onCancel}>Cancel</button>
          <button className="delete-btn" onClick={onConfirm}>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
