import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api";
import "./OrganizerPage.css";
import "./Calendar.css"
import logo from "../photos/logo.png"
import Loader from "./Loader";

function nowBelgradeStrings() {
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

function statusForEvent(ev, now) {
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


export default function OrganizerPage() {

  const { id } = useParams();

  const navigate = useNavigate();

  const [organizer, setOrganizer] = useState(null);
  const [events, setEvents] = useState([]);
  const [filtered, setFiltered] = useState([]);

  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortOrder, setSortOrder] = useState("");

  const [loading, setLoading] = useState(false);

  const [ticketMap, setTicketMap] = useState({});

  const [showCalendar, setShowCalendar] = useState(false);

  const [dayMap, setDayMap] = useState({});

  const nowBg = useMemo(() => nowBelgradeStrings(), []);

  const [totalTicketsSold, setTotalTicketsSold] = useState(0);
  const [totalRevenue, setTotalRevenue] = useState(0);


  const eventNameById = useMemo(() => {
  const m = {};
    for (const e of events) m[e.id] = e.name;
    return m;
  }, [events]);

  function formatEventDateTime(sd, st, ed, et) {
    const fmtOne = (date, time) => {
      if (!date) return "";
      const [y, m, d] = date.slice(0, 10).split("-");
      const hhmm = (time || "").slice(0, 5);
      return `${d}.${m}.${y}.${hhmm ? ` ${hhmm}h` : ""}`.trim();
    };
    const start = fmtOne(sd, st);
    const end = fmtOne(ed, et);

    if (!start && !end) return "";
      if (!end || end === start) return start; 
      return `${start} - ${end}`;
  }

  const dateKey = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const parseLocalDate = (s) => {
    if (!s) return null;
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  };

  function* daysBetween(aStr, bStr) {
    const a = parseLocalDate(aStr);
    const b = parseLocalDate(bStr);
    if (!a || !b) return;
    const start = a <= b ? a : b;
    const end = a <= b ? b : a;
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      yield dateKey(d);
    }
  }

  function isDateOverlap(eventStart, eventEnd, filterStart, filterEnd) {
    return (
      (!filterStart || eventEnd >= filterStart) &&
      (!filterEnd   || eventStart <= filterEnd)
    );
  }
  
  useEffect(() => {
    const token = localStorage.getItem("token");
    const currentId = localStorage.getItem("userId");

    
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    
    if (currentId && id !== currentId) {
      navigate(`/organizer/${currentId}`, { replace: true });
    }
  }, [id, navigate]);

  useEffect(() => {
    let cancelled = false;
    async function fetchOrganizer() {
      setLoading(true)
      try {
        const res = await api.get(`/organizers/${id}`);
        if (!cancelled) setOrganizer(res.data);
      } catch (err) {
        if (!cancelled) setOrganizer({ name: "Unknown" });
      }
      finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchOrganizer();
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    (async function fetchSalesSummary() {
      try {
        const { data } = await api.get(`/organizers/${id}/sales-summary`);

        const tickets = data?.ticketsSold ?? data?.TicketsSold ?? 0;
        const income  = data?.totalIncome ?? data?.TotalIncome ?? 0;

        if (!cancelled) {
          setTotalTicketsSold(tickets);
          setTotalRevenue(income);
        }
      } catch (err) {
        console.error("Failed to load sales summary", err);
        if (!cancelled) {
          setTotalTicketsSold(0);
          setTotalRevenue(0);
        }
      }
    })();

    return () => { cancelled = true; };
  }, [id]);



  useEffect(() => {
    let cancelled = false;
    async function fetchEvents() {
      setLoading(true);
      try {
        const res = await api.get(`/events/organizer/${id}`);
        if (!cancelled) setEvents(res.data);
      } catch (err) {
        alert("Failed to load events.");
      }
      finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchEvents();
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    async function fetchTickets() {
      try {
        const allTickets = await Promise.all(
          events.map(event =>
            api.get(`/ticket-types/event/${event.id}`).then(res => [event.id, res.data])
          )
        );

        const ticketMapObject = Object.fromEntries(allTickets);
        setTicketMap(ticketMapObject);
      } catch (err) {
        console.error("Failed to load ticket types", err);
      }
    }

    if (events.length > 0) {
      fetchTickets();
    }
    else {
      setTicketMap({});
    }
  }, [events]);

  const types = useMemo(
    () => ["All types", ...Array.from(new Set(events.map(e => e.type)))],
    [events]
  );

  const locations = useMemo(
    () => ["All locations", ...Array.from(new Set(events.map(e => e.location)))],
    [events]
  );

  function toMsLocal(dateStr, timeStr) {
    if (!dateStr) return NaN;
    const [y, m, d] = dateStr.slice(0, 10).split("-").map(Number);
    const [hh, mm] = (timeStr || "00:00").slice(0, 5).split(":").map(Number);
    return new Date(y, m - 1, d, hh || 0, mm || 0, 0, 0).getTime();
  }

  useEffect(() => {
    let result = [...events];

    if (search.trim()) {
      result = result.filter(event => event.name.toLowerCase().includes(search.toLowerCase()));
    }

    if (selectedType && selectedType !== "All types") {
      result = result.filter(event => event.type === selectedType);
    }

    if (selectedLocation && selectedLocation !== "All locations") {
      result = result.filter(event => event.location === selectedLocation);
    }

    if (dateFrom || dateTo) {
      result = result.filter(event => {
        const evStart = (event.startDate || "").slice(0, 10);
        const evEnd = ((event.endDate || event.startDate) || "").slice(0, 10);
        return isDateOverlap(evStart, evEnd, dateFrom, dateTo);
      });
    }

    if (sortOrder === "asc") 
    {
      result.sort((a, b) => a.name.localeCompare(b.name));
    } 
    else if (sortOrder === "desc") 
    {
      result.sort((a, b) => b.name.localeCompare(a.name));
    } 
    else if (sortOrder === "dateAsc" || sortOrder === "dateDesc") 
    {
      const dir = sortOrder === "dateAsc" ? 1 : -1;
      result.sort((a, b) => {
        const ta = toMsLocal(a.startDate, a.startTime);
        const tb = toMsLocal(b.startDate, b.startTime);

        if (isNaN(ta) && isNaN(tb)) return a.name.localeCompare(b.name);
        if (isNaN(ta)) return 1;
        if (isNaN(tb)) return -1;

        if (ta === tb) return a.name.localeCompare(b.name);
        return dir * (ta - tb);
      });
    }

    setFiltered(result);
  }, [search, selectedType, selectedLocation, dateFrom, dateTo, sortOrder, events]);

  function resetFilters() {
    setSearch("");
    setSelectedType("");
    setSelectedLocation("");
    setDateFrom("");
    setDateTo("");
    setSortOrder("");
  }

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('userId');
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    async function fetchAllSubevents() {
      if (!events.length) {
        setDayMap({});
        return;
      }
      try {
        const pairs = await Promise.all(
          events.map(async (ev) => {
            const res = await api.get(`/subevent/by-event/${ev.id}`);
            return [ev.id, res.data || []];
          })
        );
        const map = Object.fromEntries(pairs);
      
        const next = {};
        const pushItem = (k, item) => {
          if (!next[k]) next[k] = [];
          next[k].push(item);
        };

        for (const ev of events) {
          const start = ((ev.startDate || "")).slice(0, 10);
          const end = ((ev.endDate || ev.startDate) || "").slice(0, 10);
          for (const d of daysBetween(start, end)) {
            pushItem(d, {
              kind: "event",
              id: ev.id,
              title: ev.name,
              location: ev.location,
              type: ev.type,
              startDate: ev.startDate,
              startTime: ev.startTime,
              endDate: ev.endDate,
              endTime: ev.endTime,
            });
          }
        }
        
        for (const ev of events) {
          const subs = map[ev.id] || [];
          for (const s of subs) {
            const start = ((s.dateFrom || "")).slice(0, 10);
            const end = ((s.dateTo || s.dateFrom) || "").slice(0, 10);
            for (const d of daysBetween(start, end)) {
              pushItem(d, {
                kind: "subevent",
                id: s.id || s._id,
                parentId: ev.id,
                title: s.name,
                location: s.location,
                startDate: s.dateFrom,
                startTime: s.timeFrom,
                endDate: s.dateTo,
                endTime: s.timeTo,
              });
            }
          }
        }

        setDayMap(next);
      } 
      catch (e) {
        console.error("Failed to load subevents for calendar", e);
      }
    }
    fetchAllSubevents();
  }, [events]);

  useEffect(() => {
    document.body.style.overflow = showCalendar ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [showCalendar]);

  const [viewMonthEcp, setViewMonthEcp] = useState(() => {
    const t = new Date();
    return new Date(t.getFullYear(), t.getMonth(), 1);
  });

  const [selectedDateEcp, setSelectedDateEcp] = useState(() => new Date());

  function sameDay(a, b) {
    return dateKey(a) === dateKey(b);
  }

  const daysEcp = useMemo(() => {
    const first = new Date(viewMonthEcp.getFullYear(), viewMonthEcp.getMonth(), 1);
    const start = new Date(first);
    start.setDate(first.getDate() - ((first.getDay() + 6) % 7));
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      cells.push(d);
    }
    return cells;
  }, [viewMonthEcp]);

  const itemsByDayEcp = useMemo(() => {
    const map = new Map();
    const push = (key, it) => {
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(it);
    };
    for (const [key, arr] of Object.entries(dayMap || {})) {
      (arr || []).forEach(it => push(key, it));
    }
    return map;
  }, [dayMap]);

  const selectedKeyEcp = dateKey(selectedDateEcp);
  const selectedItemsEcp = itemsByDayEcp.get(selectedKeyEcp) || [];

  if (loading) return <Loader />;

  return (
    <div>

      <div className="organizer-header">

        <div className="logo">

          <img src={logo} alt="logo" className="main-logo2" />
          <svg width="213" height="61" viewBox="0 0 213 61" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M6.615 52.18C5.535 52.18 4.575 51.745 3.735 50.875C2.895 49.975 2.475 48.715 2.475 47.095C2.475 46.315 2.565 45.43 2.745 44.44C2.925 43.45 3.135 42.445 3.375 41.425C3.615 40.375 3.825 39.4 4.005 38.5C4.185 37.57 4.275 36.805 4.275 36.205C4.275 35.575 4.155 35.08 3.915 34.72C3.705 34.33 3.42 34.135 3.06 34.135C2.49 34.135 1.905 34.525 1.305 35.305L1.035 35.125C1.005 34.645 1.11 34.075 1.35 33.415C1.59 32.755 1.965 32.125 2.475 31.525C2.985 30.895 3.63 30.37 4.41 29.95C5.22 29.53 6.165 29.32 7.245 29.32C8.835 29.32 9.99 29.785 10.71 30.715C11.43 31.615 11.79 32.71 11.79 34C11.79 34.21 11.775 34.435 11.745 34.675C11.745 34.885 11.73 35.095 11.7 35.305C12.78 33.355 13.905 31.87 15.075 30.85C16.275 29.8 17.385 29.275 18.405 29.275C19.365 29.275 20.07 29.65 20.52 30.4C20.97 31.15 21.195 32.05 21.195 33.1C21.195 34.06 21 35.035 20.61 36.025C20.25 37.015 19.695 37.84 18.945 38.5C18.225 39.13 17.34 39.43 16.29 39.4L16.11 39.31C16.08 38.53 15.825 37.915 15.345 37.465C14.865 37.015 14.325 36.79 13.725 36.79C12.915 36.79 12.15 37.195 11.43 38.005C10.74 38.815 10.395 39.985 10.395 41.515C10.395 42.445 10.5 43.45 10.71 44.53C10.92 45.61 11.025 46.525 11.025 47.275C11.025 48.175 10.815 49 10.395 49.75C9.975 50.5 9.435 51.1 8.775 51.55C8.115 51.97 7.395 52.18 6.615 52.18ZM32.9393 61C31.4693 61 30.2543 60.565 29.2943 59.695C28.3343 58.825 27.8543 57.595 27.8543 56.005C27.8543 54.295 28.4543 52.285 29.6543 49.975C29.4443 50.035 29.2343 50.08 29.0243 50.11C28.8143 50.14 28.6043 50.155 28.3943 50.155C26.6543 50.155 25.1843 49.405 23.9843 47.905C22.8143 46.375 22.2293 44.26 22.2293 41.56C22.2293 39.13 22.6943 36.985 23.6243 35.125C24.5843 33.265 25.7993 31.81 27.2693 30.76C28.7393 29.71 30.2693 29.185 31.8593 29.185C32.9693 29.185 33.9743 29.47 34.8743 30.04C35.7743 30.58 36.5093 31.465 37.0793 32.695C37.1093 32.395 37.1243 32.125 37.1243 31.885C37.1243 31.645 37.1243 31.42 37.1243 31.21C37.1243 30.7 37.5143 30.28 38.2943 29.95C39.0743 29.62 39.9443 29.455 40.9043 29.455C41.7743 29.455 42.5843 29.62 43.3343 29.95C44.0843 30.28 44.5793 30.835 44.8193 31.615L44.9093 31.885C44.6393 32.125 44.3993 32.905 44.1893 34.225C44.0093 35.545 43.7843 37.375 43.5143 39.715C43.3343 41.185 43.1093 42.865 42.8393 44.755C42.5693 46.615 42.1943 48.505 41.7143 50.425C41.2643 52.315 40.6643 54.055 39.9143 55.645C39.1643 57.265 38.2193 58.555 37.0793 59.515C35.9393 60.505 34.5593 61 32.9393 61ZM31.4543 44.98C32.3243 44.98 33.2843 44.275 34.3343 42.865C35.4143 41.425 36.2693 39.37 36.8993 36.7C36.3593 35.53 35.8043 34.705 35.2343 34.225C34.6943 33.715 34.1393 33.46 33.5693 33.46C32.8193 33.46 32.1143 33.835 31.4543 34.585C30.7943 35.335 30.2543 36.295 29.8343 37.465C29.4443 38.605 29.2493 39.79 29.2493 41.02C29.2493 42.28 29.4593 43.255 29.8793 43.945C30.2993 44.635 30.8243 44.98 31.4543 44.98ZM30.9143 55.825C31.9343 55.825 32.9693 54.82 34.0193 52.81C35.0993 50.83 35.8493 48.025 36.2693 44.395C33.9893 47.485 32.3993 49.87 31.4993 51.55C30.6293 53.2 30.1943 54.37 30.1943 55.06C30.1943 55.57 30.4343 55.825 30.9143 55.825ZM63.1695 52.225C62.1195 52.225 61.2045 51.88 60.4245 51.19C59.6445 50.5 59.2545 49.375 59.2545 47.815C59.2545 47.665 59.2545 47.515 59.2545 47.365C59.2545 47.215 59.2695 47.065 59.2995 46.915C58.3995 48.715 57.3795 50.05 56.2395 50.92C55.1295 51.76 54.0045 52.18 52.8645 52.18C51.8145 52.18 50.8245 51.82 49.8945 51.1C48.9645 50.35 48.2145 49.255 47.6445 47.815C47.0745 46.375 46.7895 44.635 46.7895 42.595C46.7895 40.495 47.0745 38.62 47.6445 36.97C48.2445 35.32 49.0245 33.925 49.9845 32.785C50.9445 31.645 51.9945 30.79 53.1345 30.22C54.2745 29.62 55.3845 29.32 56.4645 29.32C57.6645 29.32 58.7445 29.695 59.7045 30.445C60.6645 31.165 61.3245 32.32 61.6845 33.91C61.7745 33.4 61.8345 32.935 61.8645 32.515C61.9245 32.095 61.9545 31.81 61.9545 31.66C61.9845 30.85 62.3895 30.25 63.1695 29.86C63.9795 29.47 64.8645 29.275 65.8245 29.275C66.6645 29.275 67.4595 29.44 68.2095 29.77C68.9595 30.1 69.4695 30.655 69.7395 31.435L69.8295 31.705C69.4695 32.515 69.1095 33.49 68.7495 34.63C68.3895 35.77 68.0595 36.97 67.7595 38.23C67.4595 39.46 67.2195 40.675 67.0395 41.875C66.8595 43.045 66.7695 44.08 66.7695 44.98C66.7695 45.97 66.8745 46.66 67.0845 47.05C67.2945 47.41 67.5495 47.59 67.8495 47.59C68.3595 47.59 68.8245 47.23 69.2445 46.51L69.6045 46.69C69.6045 47.71 69.2745 48.64 68.6145 49.48C67.9545 50.32 67.1295 50.995 66.1395 51.505C65.1495 51.985 64.1595 52.225 63.1695 52.225ZM55.8345 46.51C56.6145 46.51 57.4695 45.82 58.3995 44.44C59.3595 43.03 60.1845 41.02 60.8745 38.41C60.9345 38.14 60.9945 37.885 61.0545 37.645C61.1145 37.375 61.1595 37.12 61.1895 36.88C60.7095 35.77 60.1995 34.99 59.6595 34.54C59.1495 34.06 58.6395 33.82 58.1295 33.82C57.3795 33.82 56.6745 34.225 56.0145 35.035C55.3845 35.815 54.8595 36.805 54.4395 38.005C54.0495 39.205 53.8545 40.405 53.8545 41.605C53.8545 43.255 54.0345 44.485 54.3945 45.295C54.7845 46.105 55.2645 46.51 55.8345 46.51ZM77.4548 52.135C76.3448 52.135 75.3398 51.7 74.4398 50.83C73.5398 49.93 73.0898 48.685 73.0898 47.095C73.0898 46.315 73.1948 45.43 73.4048 44.44C73.6148 43.45 73.8398 42.445 74.0798 41.425C74.3498 40.405 74.5898 39.445 74.7998 38.545C75.0098 37.645 75.1148 36.91 75.1148 36.34C75.1148 35.74 74.9948 35.275 74.7548 34.945C74.5148 34.585 74.1998 34.405 73.8098 34.405C73.2998 34.405 72.7448 34.705 72.1448 35.305L71.8748 35.125C71.8448 34.645 71.9498 34.075 72.1898 33.415C72.4298 32.755 72.7898 32.125 73.2698 31.525C73.7798 30.895 74.4248 30.37 75.2048 29.95C75.9848 29.53 76.9148 29.32 77.9948 29.32C79.5848 29.32 80.7548 29.785 81.5048 30.715C82.2848 31.615 82.6748 32.725 82.6748 34.045C82.6748 34.525 82.6298 34.99 82.5398 35.44C83.1698 34.51 83.9498 33.58 84.8798 32.65C85.8098 31.69 86.8298 30.895 87.9398 30.265C89.0798 29.635 90.2498 29.32 91.4498 29.32C92.8598 29.32 93.8198 29.77 94.3298 30.67C94.8398 31.57 95.0948 32.695 95.0948 34.045C95.0948 35.305 94.9598 36.655 94.6898 38.095C94.4198 39.535 94.1498 40.93 93.8798 42.28C93.6098 43.6 93.4748 44.71 93.4748 45.61C93.4748 46.81 93.8198 47.41 94.5098 47.41C94.8698 47.41 95.1848 47.305 95.4548 47.095C95.7248 46.855 95.9048 46.63 95.9948 46.42L96.3098 46.555C96.3098 47.665 95.9948 48.64 95.3648 49.48C94.7648 50.32 93.9998 50.98 93.0698 51.46C92.1398 51.91 91.1948 52.135 90.2348 52.135C89.0648 52.135 88.0298 51.73 87.1298 50.92C86.2298 50.11 85.7798 48.79 85.7798 46.96C85.7798 45.88 85.9148 44.71 86.1848 43.45C86.4848 42.19 86.7698 40.975 87.0398 39.805C87.3098 38.635 87.4448 37.675 87.4448 36.925C87.4448 36.475 87.3548 36.13 87.1748 35.89C87.0248 35.62 86.7398 35.485 86.3198 35.485C85.6298 35.485 84.8648 35.8 84.0248 36.43C83.2148 37.06 82.5098 37.9 81.9098 38.95C81.3398 40 81.0548 41.155 81.0548 42.415C81.0548 43.225 81.1448 44.005 81.3248 44.755C81.5348 45.505 81.6398 46.315 81.6398 47.185C81.6398 48.805 81.2198 50.035 80.3798 50.875C79.5398 51.715 78.5648 52.135 77.4548 52.135ZM107.149 27.925C105.949 27.925 104.959 27.565 104.179 26.845C103.429 26.095 103.054 25.165 103.054 24.055C103.054 22.855 103.504 21.82 104.404 20.95C105.304 20.08 106.399 19.645 107.689 19.645C108.889 19.645 109.864 20.02 110.614 20.77C111.394 21.52 111.784 22.45 111.784 23.56C111.784 24.76 111.334 25.795 110.434 26.665C109.534 27.505 108.439 27.925 107.149 27.925ZM103.999 52.18C102.829 52.18 101.779 51.775 100.849 50.965C99.9189 50.125 99.4539 48.79 99.4539 46.96C99.4539 45.91 99.5889 44.935 99.8589 44.035C100.159 43.105 100.489 42.205 100.849 41.335C101.239 40.465 101.569 39.625 101.839 38.815C102.139 37.975 102.289 37.15 102.289 36.34C102.289 35.62 102.169 35.11 101.929 34.81C101.689 34.48 101.404 34.315 101.074 34.315C100.564 34.315 100.069 34.645 99.5889 35.305L99.2739 35.125C99.3939 33.925 99.7689 32.905 100.399 32.065C101.059 31.195 101.854 30.52 102.784 30.04C103.744 29.56 104.689 29.32 105.619 29.32C106.759 29.32 107.749 29.695 108.589 30.445C109.429 31.165 109.849 32.35 109.849 34C109.849 34.99 109.699 36.04 109.399 37.15C109.129 38.23 108.799 39.31 108.409 40.39C108.049 41.47 107.719 42.475 107.419 43.405C107.149 44.335 107.014 45.13 107.014 45.79C107.014 46.36 107.119 46.765 107.329 47.005C107.569 47.245 107.824 47.365 108.094 47.365C108.364 47.365 108.619 47.29 108.859 47.14C109.129 46.96 109.324 46.765 109.444 46.555L109.759 46.645C109.759 47.755 109.459 48.73 108.859 49.57C108.289 50.38 107.569 51.025 106.699 51.505C105.829 51.955 104.929 52.18 103.999 52.18ZM117.698 52.315C116.528 52.255 115.508 51.85 114.638 51.1C113.798 50.32 113.213 48.97 112.883 47.05C114.323 46.6 115.748 45.76 117.158 44.53C118.598 43.27 120.008 41.83 121.388 40.21C122.798 38.56 124.178 36.955 125.528 35.395C125.048 35.095 124.583 34.885 124.133 34.765C123.683 34.645 123.263 34.585 122.873 34.585C122.063 34.585 121.403 34.81 120.893 35.26C120.413 35.68 120.173 36.25 120.173 36.97C120.173 37.63 120.413 38.38 120.893 39.22C120.533 39.28 120.188 39.325 119.858 39.355C119.528 39.385 119.228 39.4 118.958 39.4C117.068 39.4 115.673 38.905 114.773 37.915C113.873 36.925 113.423 35.83 113.423 34.63C113.423 33.76 113.633 32.92 114.053 32.11C114.503 31.27 115.163 30.595 116.033 30.085C116.903 29.545 117.953 29.275 119.183 29.275C120.323 29.275 121.598 29.56 123.008 30.13C124.448 30.67 126.023 31.6 127.733 32.92C128.603 31.99 129.443 31.165 130.253 30.445C131.093 29.725 131.933 29.17 132.773 28.78C134.423 29.05 135.593 29.635 136.283 30.535C137.003 31.405 137.363 32.335 137.363 33.325C137.363 33.505 137.348 33.67 137.318 33.82C137.318 33.97 137.303 34.12 137.273 34.27C135.443 35.02 133.868 36.025 132.548 37.285C131.258 38.515 130.058 39.88 128.948 41.38C127.838 42.85 126.623 44.35 125.303 45.88C125.843 46.33 126.368 46.66 126.878 46.87C127.388 47.05 127.853 47.14 128.273 47.14C129.083 47.14 129.743 46.87 130.253 46.33C130.763 45.76 131.018 45.1 131.018 44.35C131.018 44.11 130.988 43.87 130.928 43.63C130.898 43.39 130.808 43.15 130.658 42.91C131.018 42.85 131.363 42.805 131.693 42.775C132.053 42.715 132.398 42.685 132.728 42.685C134.408 42.685 135.638 43.12 136.418 43.99C137.198 44.83 137.588 45.805 137.588 46.915C137.588 47.755 137.363 48.595 136.913 49.435C136.463 50.275 135.803 50.965 134.933 51.505C134.063 52.045 133.013 52.315 131.783 52.315C130.643 52.315 129.338 52 127.868 51.37C126.428 50.74 124.853 49.69 123.143 48.22C122.393 48.97 121.568 49.69 120.668 50.38C119.768 51.07 118.778 51.715 117.698 52.315ZM149.497 52.315C147.307 52.315 145.492 51.88 144.052 51.01C142.612 50.11 141.532 48.94 140.812 47.5C140.092 46.03 139.732 44.455 139.732 42.775C139.732 41.185 140.032 39.595 140.632 38.005C141.262 36.385 142.162 34.915 143.332 33.595C144.532 32.275 145.972 31.21 147.652 30.4C149.362 29.59 151.282 29.185 153.412 29.185C156.052 29.185 157.972 29.785 159.172 30.985C160.402 32.155 161.017 33.58 161.017 35.26C161.017 36.7 160.627 38.035 159.847 39.265C159.097 40.465 158.092 41.44 156.832 42.19C155.572 42.91 154.192 43.27 152.692 43.27C151.912 43.27 151.117 43.15 150.307 42.91C149.497 42.67 148.702 42.295 147.922 41.785C148.072 43.645 148.612 44.995 149.542 45.835C150.472 46.675 151.582 47.095 152.872 47.095C153.772 47.095 154.672 46.93 155.572 46.6C156.472 46.24 157.297 45.79 158.047 45.25C158.827 44.68 159.427 44.08 159.847 43.45L160.162 43.675C160.162 45.235 159.832 46.57 159.172 47.68C158.542 48.76 157.702 49.645 156.652 50.335C155.602 51.025 154.447 51.535 153.187 51.865C151.957 52.165 150.727 52.315 149.497 52.315ZM150.532 40.165C151.492 40.165 152.272 39.895 152.872 39.355C153.472 38.785 153.922 38.125 154.222 37.375C154.522 36.625 154.672 35.965 154.672 35.395C154.672 34.705 154.477 34.135 154.087 33.685C153.697 33.205 153.157 32.965 152.467 32.965C151.927 32.965 151.327 33.16 150.667 33.55C150.037 33.94 149.467 34.615 148.957 35.575C148.447 36.505 148.117 37.81 147.967 39.49C148.927 39.94 149.782 40.165 150.532 40.165ZM167.011 52.225C166.171 52.225 165.421 51.88 164.761 51.19C164.131 50.47 163.816 49.15 163.816 47.23C163.816 46.9 163.816 46.615 163.816 46.375C163.846 46.105 163.861 45.91 163.861 45.79C163.981 44.59 164.146 43.105 164.356 41.335C164.596 39.535 164.866 37.66 165.166 35.71C165.466 33.73 165.766 31.825 166.066 29.995C166.396 28.165 166.696 26.575 166.966 25.225C167.236 23.845 167.461 22.9 167.641 22.39C167.971 21.49 168.556 20.785 169.396 20.275C170.266 19.735 171.151 19.465 172.051 19.465C172.831 19.465 173.536 19.69 174.166 20.14C174.826 20.59 175.276 21.355 175.516 22.435C175.336 23.035 175.051 24.1 174.661 25.63C174.271 27.13 173.851 28.975 173.401 31.165C172.951 33.355 172.516 35.77 172.096 38.41C171.706 41.05 171.391 43.81 171.151 46.69C171.121 47.2 171.076 47.8 171.016 48.49C170.956 49.15 170.911 49.825 170.881 50.515C170.521 50.905 169.981 51.295 169.261 51.685C168.541 52.045 167.791 52.225 167.011 52.225ZM184.4 52.18C183.44 52.18 182.525 51.97 181.655 51.55C180.815 51.1 180.125 50.41 179.585 49.48C179.075 48.55 178.82 47.365 178.82 45.925C178.82 45.145 178.895 44.125 179.045 42.865C179.195 41.605 179.39 40.225 179.63 38.725C179.9 37.225 180.17 35.725 180.44 34.225C179.84 34.255 179.255 34.315 178.685 34.405C178.145 34.495 177.605 34.6 177.065 34.72L176.975 34.405C177.575 33.685 178.205 33.07 178.865 32.56C179.525 32.05 180.215 31.63 180.935 31.3C181.325 29.32 181.655 27.61 181.925 26.17C182.195 24.7 182.33 23.83 182.33 23.56C182.33 23.05 182.72 22.63 183.5 22.3C184.31 21.97 185.21 21.805 186.2 21.805C187.07 21.805 187.88 21.97 188.63 22.3C189.41 22.63 189.935 23.185 190.205 23.965C190.025 24.145 189.77 24.82 189.44 25.99C189.11 27.13 188.765 28.525 188.405 30.175C188.975 30.205 189.56 30.235 190.16 30.265C190.76 30.295 191.375 30.34 192.005 30.4C192.065 30.58 192.11 30.775 192.14 30.985C192.17 31.195 192.185 31.42 192.185 31.66C192.185 32.11 192.11 32.605 191.96 33.145C191.84 33.655 191.69 34.12 191.51 34.54C190.79 34.48 190.115 34.42 189.485 34.36C188.855 34.27 188.24 34.21 187.64 34.18C187.4 35.47 187.175 36.76 186.965 38.05C186.785 39.34 186.635 40.51 186.515 41.56C186.425 42.61 186.38 43.435 186.38 44.035C186.38 45.295 186.605 46.135 187.055 46.555C187.535 46.975 188.105 47.185 188.765 47.185C189.365 47.185 189.905 47.065 190.385 46.825C190.865 46.585 191.21 46.3 191.42 45.97L191.87 46.105C191.69 47.335 191.21 48.415 190.43 49.345C189.65 50.245 188.72 50.95 187.64 51.46C186.56 51.94 185.48 52.18 184.4 52.18Z" fill="#000A5C"/>
          </svg>

        </div>

        <button className="logout-btn" onClick={handleLogout}>Log out</button>

      </div>

      <div className="organizer-content">

        <div className="organizer-title-bar">
          <div>
            <h2>My events</h2>
            <div style={{ color: "#2340d3", fontWeight: 500, marginTop: 3 }}>
              Manage your events
            </div>
          </div>
          
          <div className="title-actions">
            <button className="calendar-btn" onClick={() => setShowCalendar(true)}>
              📆 Calendar
            </button>
            <button
              className="add-event-btn"
              onClick={() => navigate(`/organizer/${id}/create-event`)}
            >
              + Add new event
            </button>
          </div>
        </div>

        <div className="stats-row">

          <div className="stat-card">
            <div className="stat-label">Name:</div>
            <div className="stat-value">{organizer ? organizer.name : "Loading..."}</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Total events:</div>
            <div className="stat-value">{events.length}</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Total tickets sold:</div>
            <div className="stat-value">{totalTicketsSold ?? 0}</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Total income:</div>
            <div className="stat-value">{totalRevenue ?? 0} $</div>
          </div>

        </div>

        <div className="filters-bar">

          <div className="filters-row1">

              <input
                type="text"
                placeholder="🔍 Search event..."
                className="search-input"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              <select
                className="sort-btn"
                value={sortOrder}
                onChange={e => setSortOrder(e.target.value)}
              >
                <option value="">Choose sort</option>
                <option value="asc">Name A-Z</option>
                <option value="desc">Name Z-A</option>
                <option value="dateAsc">Start date ↑</option>
                <option value="dateDesc">Start date ↓</option>
              </select>

            </div>

            <div className="filters-row2">

              <select
                value={selectedType}
                onChange={e => setSelectedType(e.target.value)}
              >
                {types.map((type, index) => (
                  <option key={index} value={type === "All types" ? "" : type}>{type}</option>
                ))}
              </select>
              <select
                value={selectedLocation}
                onChange={e => setSelectedLocation(e.target.value)}
              >
                {locations.map((loc, index) => (
                  <option key={index} value={loc === "All locations" ? "" : loc}>{loc}</option>
                ))}
              </select>
              <input
                type="date"
                value={dateFrom}
                onChange={e => setDateFrom(e.target.value)}
                placeholder="Date from"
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

              <input
                type="date"
                value={dateTo}
                onChange={e => setDateTo(e.target.value)}
                placeholder="Date to"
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

            <div className="filters-row3">
              <button className="delete-filters-btn" onClick={resetFilters}>🗑️ Delete filters and sort</button>
            </div>

        </div>

        {filtered.length === 0 && <p>No events yet.</p>}
        {filtered.map(event => {
          const status = statusForEvent(event, nowBg); // koristi memo-izračunato vreme

          return (
            <div
              key={event.id}
              className="event-list-card"
              role="button"
              tabIndex={0}
              onClick={() => navigate(`/organizer/${id}/event/${event.id}`)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  navigate(`/organizer/${id}/event/${event.id}`);
                }
              }}
            >


              <div className="event-name-row">
                <span className="event-title with-badge">
                  {event.name}
                  <span className={status.cls}>{status.text}</span>
                </span>
              </div>

              <div className="event-meta">
                <span>📅 {formatEventDateTime(event.startDate, event.startTime, event.endDate, event.endTime)}</span>
                <span>🏙️ {event.location}</span>
                <span>
                  👤 {event.isFree ? "Free event" :
                    `${ticketMap[event.id]?.reduce((sum, t) => sum + t.sold, 0) ?? 0}/${ticketMap[event.id]?.reduce((sum, t) => sum + t.quantity, 0) ?? 0}`}
                </span>

                <span>🅣 {event.type}</span>
                <button className="manage-btn" onClick={() => navigate(`/organizer/${id}/event/${event.id}`)}>
                  Manage event
                </button>
              </div>

            </div>
          );
        })}

      </div>

      {showCalendar && (
        <div
          className="cal-backdrop"
          onClick={(e) => {
            if (e.target.classList.contains("cal-backdrop")) setShowCalendar(false);
          }}
        >
          <div className="cal-modal">
            <div className="ecp-header">
              <button className="ecp-back" onClick={() => setShowCalendar(false)}>✕ Close</button>
              <div className="ecp-title">
                <div className="ecp-title-line">
                  <span className="ecp-name">{organizer?.name || "My events"}</span>
                </div>
                <div className="ecp-sub">
                  {viewMonthEcp.toLocaleString(undefined, { month: "long", year: "numeric" })}
                </div>
              </div>
              <div className="ecp-month-nav">
                <button
                  onClick={() =>
                    setViewMonthEcp(new Date(viewMonthEcp.getFullYear(), viewMonthEcp.getMonth() - 1, 1))
                  }
                >
                  ‹
                </button>
                <span>{viewMonthEcp.toLocaleString(undefined, { month: "long", year: "numeric" })}</span>
                <button
                  onClick={() =>
                    setViewMonthEcp(new Date(viewMonthEcp.getFullYear(), viewMonthEcp.getMonth() + 1, 1))
                  }
                >
                  ›
                </button>
              </div>
            </div>

            <div className="ecp-grid-layout">
              <div className="ecp-calendar">
                <div className="ecp-weekdays">
                  <div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div><div>Sun</div>
                </div>

                <div className="ecp-days">
                  {daysEcp.map((d, i) => {
                    const key = dateKey(d);
                    const inThisMonth = d.getMonth() === viewMonthEcp.getMonth();
                    const isSel = sameDay(d, selectedDateEcp);
                    const items = itemsByDayEcp.get(key) || [];
                    const evCount = items.filter(x => x.kind === "event").length;
                    const subCount = items.filter(x => x.kind === "subevent").length;

                    return (
                      <button
                        key={i}
                        className={`ecp-day ${inThisMonth ? "" : "ecp-fade"} ${isSel ? "ecp-selected" : ""}`}
                        onClick={() => setSelectedDateEcp(new Date(d))}
                        title={`${evCount} events, ${subCount} subevents`}
                      >
                        <div className="ecp-day-num">{d.getDate()}</div>
                        {(evCount > 0 || subCount > 0) && (
                          <div className="ecp-badges">
                            {evCount > 0 && <span className="b b-blue">{evCount}</span>}
                            {subCount > 0 && <span className="b b-green">{subCount}</span>}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="ecp-legend">
                  <span className="b b-blue" /> Events
                  <span className="b b-green" style={{ marginLeft: 14 }} /> Subevents
                </div>
              </div>

              <div className="ecp-side ecp-cap-3">
                <div className="ecp-side-title">
                  {selectedDateEcp.toLocaleDateString(undefined, {
                    weekday: "long", day: "numeric", month: "long", year: "numeric",
                  })}
                </div>

                {selectedItemsEcp.length === 0 ? (
                  <div className="ecp-empty">No items for this day.</div>
                ) : (
                  <div className="ecp-list">
                    {selectedItemsEcp.map((it, idx) => {
                      const isEvent = it.kind === "event";

                      return (
                        <div key={idx} className={`ecp-card ${isEvent ? "ecp-event" : "ecp-subevent"}`}>
                          <div className="ecp-card-title">
                            {isEvent ? "Event" : "Subevent"}: <b>{it.title}</b>
                          </div>

                          {!isEvent && (
                            <div className="ecp-card-row">
                              🎫 Event: <b>{eventNameById[it.parentId] || "—"}</b>
                            </div>
                          )}

                          <div className="ecp-card-row">📍 {it.location || "-"}</div>

                          <button
                            className="cal-open"
                            onClick={() =>
                              isEvent
                                ? navigate(`/organizer/${id}/event/${it.id}`)
                                : navigate(`/organizer/${id}/event/${it.parentId}/subevent/${it.id}`)
                            }
                          >
                            {isEvent ? "Open event" : "Open subevent"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}