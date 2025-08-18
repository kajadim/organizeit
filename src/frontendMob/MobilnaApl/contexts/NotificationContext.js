import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import * as SignalR from "@microsoft/signalr";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { API_URL } from "@env";
import { Alert } from "react-native";

const NotificationContext = createContext();

// ---------------- Helpers ----------------

const KEY_USER = "user";

async function getUser() {
  const raw = await AsyncStorage.getItem(KEY_USER);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function getUserId() {
  const u = await getUser();
  return u?.id ?? u?.userId ?? u?._id ?? null;
}

async function getToken() {
  const u = await getUser();
  const t = u?.token ?? u?.accessToken ?? null;
  return t ? String(t).replace(/^Bearer\s+/i, "") : null;
}

// UI meta
const TYPE_META = {
  resource_delete: {
    title: "Resource removed",
    color: "#ef4444",
    icon: "trash",
  },
  resource_edit: {
    title: "Resource updated",
    color: "#f59e0b",
    icon: "create",
  },
  subevent_delete: {
    title: "Subevent removed",
    color: "#40140A",
    icon: "calendar",
  },
  subevent_edit: {
    title: "Subevent updated",
    color: "#f59e0b",
    icon: "calendar",
  },
  event_cancelled: {
    title: "Event canceled",
    color: "#b91c1c",
    icon: "calendar",
  },
  ticket_purchase: {
    title: "Registration successful",
    color: "#16a34a",
    icon: "ticket",
  },
  default: {
    title: "Notification",
    color: "#64748b",
    icon: "notifications-outline",
  },
};

function normalize(n) {
  const type = n.type ?? n.Type ?? null;
  const meta = TYPE_META[type] || TYPE_META.default;

  const rawMsg = (n.message ?? n.Message ?? "").toString().trim();
  const baseMsg = rawMsg || meta.title;

  const rawRefund =
    n.refund ??
    n.refundAmount ??
    n.amountRefunded ??
    n.Refund ??
    n.RefundAmount ??
    n.AmountRefunded ??
    null;

  const fmtAmount = (v) => {
    const num = Number(v);
    return isNaN(num) ? null : `${num.toFixed(2)}$`;
  };

  let refundNote = "";
  const isCancelType =
    type === "resource_delete" ||
    type === "subevent_delete" ||
    type === "event_cancel";
  if (isCancelType && !/refund/i.test(baseMsg)) {
    const amt = fmtAmount(rawRefund);
    refundNote = amt
      ? ` Refund issued to your balance (${amt}).`
      : " Refund issued to your balance.";
  }

  const full = (baseMsg + refundNote).trim();
  const short = full.length > 80 ? full.slice(0, 80) + "…" : full;

  return {
    id:
      n.id ??
      n.Id ??
      `tmp_${Date.now()}_${Math.random().toString(36).slice(2)}`,
    userId: n.userId ?? n.UserId ?? null,
    type,
    eventId: n.eventId ?? n.EventId ?? null,
    title: meta.title,
    msg: short || meta.title,
    fullMsg: full,
    color: n.color ?? meta.color,
    icon: meta.icon,
    timestamp: n.timestamp
      ? new Date(n.timestamp)
      : n.Timestamp
      ? new Date(n.Timestamp)
      : new Date(),
    read: Boolean(n.read ?? n.Read ?? false),
    local: Boolean(n.local ?? false),
  };
}

// merge local notifikacije
function mergeById(prev, serverList) {
  const locals = prev.filter((n) => n.local === true);

  const makeKey = (n) =>
    `${n.type || ""}|${n.eventId || ""}|${(n.fullMsg || n.msg || "").slice(
      0,
      80
    )}`;

  const serverKeys = new Set(serverList.map(makeKey));
  const keepLocals = locals.filter((l) => !serverKeys.has(makeKey(l)));

  const map = new Map();
  [...serverList, ...keepLocals, ...prev.filter((n) => !n.local)].forEach((n) =>
    map.set(n.id, n)
  );

  return Array.from(map.values()).sort(
    (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
  );
}

// ---------------- Provider ----------------

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const hubRef = useRef(null);
  const backupRef = useRef(null);
  const startingRef = useRef(false);
  const connectedRef = useRef(false);
  const retryTimerRef = useRef(null);

  const recalcUnread = (list) =>
    setUnreadCount(list.filter((x) => !x.read).length);

  const fetchNotifications = useCallback(async () => {
    try {
      const uid = await getUserId();
      const token = await getToken();
      if (!uid) {
        console.log("[NOTIF] fetch skipped: no UID");
        return;
      }

      const url = `${API_URL}/notification/user/${uid}`;
      const res = await axios.get(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      const rawList = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.data)
        ? res.data.data
        : [];
      const serverList = rawList.map(normalize);

      setNotifications((prev) => {
        const merged = mergeById(prev, serverList);
        recalcUnread(merged);
        return merged;
      });
    } catch (err) {
      console.error(
        "Greška pri dohvatanju notifikacija",
        err?.response?.status,
        err?.response?.data || err?.message
      );
    }
  }, []);

  const clearNotifications = useCallback(async () => {
    try {
      const uid = await getUserId();
      const token = await getToken();
      if (!uid) {
        Alert.alert("Notifications", "User not identified.");
        return;
      }

      setNotifications((prev) => {
        backupRef.current = prev;
        return [];
      });
      setUnreadCount(0);

      await axios.delete(`${API_URL}/notification/user/${uid}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch (err) {
      console.error(
        "Greška pri brisanju notifikacija",
        err?.response?.data || err?.message
      );
      // rollback
      if (backupRef.current) {
        const prev = backupRef.current;
        backupRef.current = null;
        setNotifications(prev);
        recalcUnread(prev);
      }
      Alert.alert("Notifications", "Delete failed. Please try again.");
    }
  }, []);

  const addLocalNotification = useCallback((payload) => {
    const n = normalize({
      ...payload,
      local: true,
      type: payload.type || "ticket_purchase",
      eventId: payload.eventId ?? null,
      id:
        payload.id ??
        `local_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      timestamp: new Date().toISOString(),
    });

    //console.log("[LOCAL NOTIF ADDED]", n);

    setNotifications((prev) => {
      const next = [n, ...prev];
      recalcUnread(next);
      return next;
    });
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      recalcUnread(next);
      return next;
    });
  }, []);

  // Signalr konekcija
  const startHub = useCallback(async () => {
    const uid = await getUserId();
    const token = await getToken();
    if (!uid) {
      console.log("[NOTIF] startHub: no UID → skip");
      return;
    }

    //sklanjanje /api
    const baseUrl = API_URL.replace(/\/api\/?$/, "").replace(/\/$/, "");
    const hubUrl = `${baseUrl}/hubs/notifications`;

    // LOGOVI pre konekcije
    console.log("[NOTIF] hub url:", hubUrl);
    console.log("[NOTIF] token?", Boolean(token));

    try {
      const connection = new SignalR.HubConnectionBuilder()
        .withUrl(hubUrl, { accessTokenFactory: () => token || "" })
        .withAutomaticReconnect()
        .build();

      connection.on("NotificationCreated", (payload) => {
        addLocalNotification(payload);
      });

      connection.onreconnected(() => {
        console.log("[NOTIF] reconnected → refetch");
        fetchNotifications();
      });

      connection.onclose((err) => {
        console.warn("[NOTIF] hub closed:", err?.message || err);
        connectedRef.current = false;
      });

      await connection.start();
      hubRef.current = connection;
      connectedRef.current = true;
      console.log("[NOTIF] hub started");
      await fetchNotifications();
    } catch (err) {
      console.error("SignalR start error:", err?.message || err);
    }
  }, [addLocalNotification, fetchNotifications]);

  const stopHub = useCallback(async () => {
    try {
      if (hubRef.current) {
        await hubRef.current.stop();
        hubRef.current = null;
      }
    } catch (err) {
      console.error("SignalR stop error:", err?.message || err);
    }
  }, []);

  const ensureHubStarted = useCallback(async () => {
    const uid = await getUserId();
    const token = await getToken();
    if (!uid || !token) {
      await fetchNotifications();
      return false;
    }
    if (startingRef.current || connectedRef.current) return false;

    startingRef.current = true;
    try {
      await startHub();
      connectedRef.current = true;
      return true;
    } catch (e) {
      await fetchNotifications();
      return false;
    } finally {
      startingRef.current = false;
    }
  }, [fetchNotifications, startHub]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const ok = await ensureHubStarted();
      if (cancelled) return;
      if (!ok && !retryTimerRef.current) {
        retryTimerRef.current = setInterval(async () => {
          const uid = await getUserId();
          const token = await getToken();
          if (uid && token && !startingRef.current && !connectedRef.current) {
            const started = await ensureHubStarted();
            if (started) {
              clearInterval(retryTimerRef.current);
              retryTimerRef.current = null;
            }
          }
        }, 1500);
      }
    })();

    return () => {
      cancelled = true;
      if (retryTimerRef.current) {
        clearInterval(retryTimerRef.current);
        retryTimerRef.current = null;
      }
      stopHub();
      connectedRef.current = false;
    };
  }, [ensureHubStarted, stopHub]);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      fetchNotifications,
      clearNotifications,
      addLocalNotification,
      markAllRead,
    }),
    [
      notifications,
      unreadCount,
      fetchNotifications,
      clearNotifications,
      addLocalNotification,
      markAllRead,
    ]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  return useContext(NotificationContext);
}
