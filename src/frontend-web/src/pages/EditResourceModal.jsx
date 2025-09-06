import React, { useState, useEffect, useMemo } from "react";

export default function EditResourceModal({
  open,
  onClose,
  resource,
  onUpdate,
  subevent
}) {
  const [dateFrom, setDateFrom] = useState(resource?.dateFrom || "");
  const [dateTo, setDateTo] = useState(resource?.dateTo || "");
  const [timeFrom, setTimeFrom] = useState(resource?.timeFrom || "");
  const [timeTo, setTimeTo] = useState(resource?.timeTo || "");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setDateFrom(resource?.dateFrom || "");
      setDateTo(resource?.dateTo || "");
      setTimeFrom(resource?.timeFrom || "");
      setTimeTo(resource?.timeTo || "");
      setError("");
    }
  }, [open, resource]);

  const isChanged = useMemo(() =>
    dateFrom !== (resource?.dateFrom || "") ||
    dateTo !== (resource?.dateTo || "") ||
    timeFrom !== (resource?.timeFrom || "") ||
    timeTo !== (resource?.timeTo || ""), [dateFrom, dateTo, timeFrom, timeTo, resource]
  );

  function validate() {
    if (!dateFrom || !dateTo) return "Pick dates.";
    if (dateFrom < subevent.dateFrom) return "Start date can't be before subevent start date!";
    if (dateTo > subevent.dateTo) return "End date can't be after subevent end date!";
    if (dateFrom > dateTo) return "Start date can't be after end date!";
    if (!timeFrom || !timeTo) return "Pick time!";
    if (dateFrom === subevent.dateFrom && timeFrom < subevent.timeFrom) return "Start time can't be before subevent start time!";
    if (dateTo === subevent.dateTo && timeTo > subevent.timeTo) return "End time can't be after subevent end time!";
    if (dateFrom === dateTo && timeFrom >= timeTo) return "End time must be after start time!";
    return "";
  }

  function handleSubmit(e) {
    e.preventDefault();
    const msg = validate();
    if (msg) { setError(msg); return; }
    onUpdate({
      ...resource,
      dateFrom, dateTo, timeFrom, timeTo
    });
  }

  if (!open) return null;

  return (
    <div className="modal-bg">
      <div className="modal">
        <h3>Edit resource time</h3>
        <form onSubmit={handleSubmit}>
          <div>
            <span style={{ display: "flex", alignItems: "center", marginBottom: 10 }}>
              <span className="resource-name">{resource?.resourceType}</span>
              <span className="resource-type">{resource?.resourceDescription}</span>
            </span>
          </div>
          <div>
            <label>Date from</label>
            <input
              type="date"
              value={dateFrom}
              min={subevent.dateFrom}
              max={subevent.dateTo}
              onChange={e => setDateFrom(e.target.value)}
              onMouseDown={(e) => {
                  try {
                    e.currentTarget.showPicker?.();
                    e.preventDefault();
                  } catch (err) {
                    if (err?.name !== "NotAllowedError") {
                      console.error("showPicker failed:", err);
                    }
                  }
                }}
            />

          </div>
          <div>
            <label>Date to</label>
            <input
              type="date"
              value={dateTo}
              min={dateFrom || subevent.dateFrom}
              max={subevent.dateTo}
              onChange={e => setDateTo(e.target.value)}
              onMouseDown={(e) => {
                  try {
                    e.currentTarget.showPicker?.();
                    e.preventDefault();
                  } catch (err) {
                    if (err?.name !== "NotAllowedError") {
                      console.error("showPicker failed:", err);
                    }
                  }
                }}
            />

          </div>
          <div>
            <label>Time from</label>
            <input
              type="time"
              value={timeFrom}
              onChange={e => setTimeFrom(e.target.value)}
              onMouseDown={(e) => {
                  try {
                    e.currentTarget.showPicker?.();
                    e.preventDefault();
                  } catch (err) {
                    if (err?.name !== "NotAllowedError") {
                      console.error("showPicker failed:", err);
                    }
                  }
                }}
            />

          </div>
          <div>
            <label>Time to</label>
            <input
              type="time"
              value={timeTo}
              onChange={e => setTimeTo(e.target.value)}
              onMouseDown={(e) => {
                  try {
                    e.currentTarget.showPicker?.();
                    e.preventDefault();
                  } catch (err) {
                    if (err?.name !== "NotAllowedError") {
                      console.error("showPicker failed:", err);
                    }
                  }
                }}
            />

          </div>
                    {error && <div className="input-error">{error}</div>}
          <div className="modal-actions">
            <button type="button" onClick={onClose}>Cancel</button>
            <button type="submit" disabled={!isChanged}>Save</button>
          </div>
        </form>
      </div>
    </div>
  );
}