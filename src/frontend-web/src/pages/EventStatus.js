export function nowBelgradeStrings() {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Belgrade",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false
  });
  const parts = fmt.formatToParts(new Date());
  const get = (t) => parts.find(p => p.type === t)?.value || "00";
  const yyyy = get("year");
  const mm = get("month");
  const dd = get("day");
  const HH = get("hour");
  const MM = get("minute");
  return { date: `${yyyy}-${mm}-${dd}`, time: `${HH}:${MM}` };
}

function cmpDate(a, b) { if (a === b) return 0; return a < b ? -1 : 1; }
function cmpTime(a, b) { if (a === b) return 0; return a < b ? -1 : 1; }

export function statusForEvent(ev, now) {
  if (!ev) return { text: "Upcoming", cls: "badge blue" };
  if (ev.isCanceled) return { text: "Canceled", cls: "badge red" };

  const sDate = (ev.startDate || "").slice(0, 10);
  const sTime = (ev.startTime || "00:00").slice(0, 5);
  const eDate = (ev.endDate || ev.startDate || "").slice(0, 10);
  const eTime = (ev.endTime || "23:59").slice(0, 5);

  if (cmpDate(now.date, sDate) < 0 ||
     (cmpDate(now.date, sDate) === 0 && cmpTime(now.time, sTime) < 0)) {
    return { text: "Upcoming", cls: "badge blue" };
  }
  if (cmpDate(now.date, eDate) > 0 ||
     (cmpDate(now.date, eDate) === 0 && cmpTime(now.time, eTime) > 0)) {
    return { text: "Ended", cls: "badge gray" };
  }
  return { text: "Ongoing", cls: "badge green" };
}

/** Zaključano = ništa ne sme da se menja */
export function isEventLocked(ev, now) {
  if (!ev) return false;
  if (ev.isCanceled) return true;
  const s = statusForEvent(ev, now).text;
  return s === "Ongoing" || s === "Ended";
}
