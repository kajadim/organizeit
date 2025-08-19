import "./ConfirmSubeventDeleteModal.css";

function formatDate(date, time) {
  if (!date) return "-";
  const d = typeof date === "string" ? date.split("T")[0] : date;
  const [yyyy, mm, dd] = d.split("-");
  return `${dd}.${mm}.${yyyy}.` + (time ? `  -  ${time}` : "");
}

export default function ConfirmSubeventDeleteModal({ open, resources, onConfirm, onCancel }) {
  if (!open) return null;

  const hasResources = Array.isArray(resources) && resources.length > 0;

  return (
    <div className="modal-bg">
      <div className="modal-container">
        <h3>Delete subevent?</h3>

        {hasResources ? (
          <>
            <p>
              If you delete this subevent, the following resources will be transferred to the main event.
            </p>
            <ul className="modal-resource-list">
              {resources.map(r => (
                <li className="modal-resource-item" key={r.reservationId}>
                  <span className="modal-resource-dot"></span>
                  <span>
                    {r.resourceType} <b>({r.resourceDescription})</b><br />
                    {formatDate(r.dateFrom)} - {r.timeFrom}h <b>to</b> {formatDate(r.dateTo)} - {r.timeTo}h
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>
            This subevent has no assigned resources. Deleting it cannot be undone.
          </p>
        )}

        <div style={{ marginTop: 10 }}>
          <button onClick={onConfirm} className="btn btn-danger">Confirm</button>
          <button onClick={onCancel} className="btn">Cancel</button>
        </div>
      </div>
    </div>
  );
}