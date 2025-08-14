// NotificationContext.js
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as SignalR from "@microsoft/signalr";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { API_URL } from "@env";
import { Alert } from "react-native";

const NotificationContext = createContext();

// ---------------- Helpers ----------------

// Izvuci niz iz {data}/{result}/{items} ili direktnog niza
function unwrapList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.result)) return payload.result;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
}

function pick(obj, ...keys) {
  for (const k of keys) {
    if (obj?.[k] !== undefined && obj?.[k] !== null) return obj[k];
  }
  return undefined;
}

const KEY_USER = "user";
const KEY_USERID = "userId";
const KEY_TOKEN = "token";
const KEY_ACCESS = "accessToken";

async function resolveUserObj() {
  const raw = await AsyncStorage.getItem(KEY_USER);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function resolveUserId(stateId) {
  if (stateId) return stateId;
  // 1) iz user objekta
  const u = await resolveUserObj();
  const fromUser =
    u?.userId || u?._id || u?.id || u?.sub || u?.UserId || u?.Id || null;
  if (fromUser) return String(fromUser);
  // 2) fallback kljucevi iz starijih verzija
  const uid = (await AsyncStorage.getItem(KEY_USERID)) || null;
  return uid ? String(uid) : null;
}

async function resolveToken() {
  // 1) iz user objekta
  const u = await resolveUserObj();
  const fromUser = u?.token || u?.accessToken || u?.Token || null;
  if (fromUser) return String(fromUser);
  // 2) fallback kljucevi
  const t =
    (await AsyncStorage.getItem(KEY_TOKEN)) ||
    (await AsyncStorage.getItem(KEY_ACCESS)) ||
    null;
  return t ? String(t) : null;
}

// Tipovi → naslov, boja, ikonica (UI meta)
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
    color: "#ef4444",
    icon: "calendar",
  },
  subevent_edit: {
    title: "Subevent updated",
    color: "#f59e0b",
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

// Skrati poruke
function shortenMessage(full) {
  if (!full) return "";
  if (/reserved for event/i.test(full)) return full.split(" for event")[0];
  return full.length > 80 ? full.slice(0, 80) + "…" : full;
}

// Normalizacija + meta po tipu
const normalize = (n) => {
  const type = pick(n, "type", "Type", "notificationType");
  const msgRaw = pick(n, "message", "Message", "msg", "Text");
  const evtId = pick(n, "eventId", "EventId");
  const uid = pick(n, "userId", "UserId", "userID");
  const ts = pick(n, "timestamp", "Timestamp", "createdAt", "CreatedAt");
  const meta = TYPE_META[type] || TYPE_META.default;

  return {
    id:
      pick(n, "id", "_id", "Id", "notificationId") ||
      `tmp_${Date.now()}_${Math.random().toString(36).slice(2)}`,
    userId: uid || null,
    type: type || null,
    eventId: evtId || null,
    title: meta.title,
    msg: msgRaw ? shortenMessage(msgRaw) : meta.title,
    color: meta.color,
    icon: meta.icon,
    timestamp: ts ? new Date(ts) : new Date(),
    read: Boolean(n.read) || false,
    local: Boolean(n.local) || false,
  };
};

function mergeByServerAndLocals(prev, serverList) {
  const locals = prev.filter((n) => n.local === true);
  const dedupedLocals = locals.filter(
    (l) =>
      !serverList.some(
        (s) =>
          (s.id && l.id && s.id === l.id) ||
          ((s.type || null) === (l.type || null) &&
            (s.eventId || null) === (l.eventId || null) &&
            ((s.msg || "").trim() === (l.msg || "").trim() ||
              (l.msg || "") === (TYPE_META[l.type || ""]?.title || "")))
      )
  );
  return [...dedupedLocals, ...serverList];
}

// ---------------- Provider ----------------

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [userId, setUserId] = useState(null);
  const hubRef = useRef(null);
  const backupRef = useRef(null); // optimistic clear backup

  const recalcUnread = (list) =>
    setUnreadCount(list.filter((x) => !x.read).length);

  const fetchNotifications = async (uidParam) => {
    try {
      const uid = uidParam || (await resolveUserId(userId));
      const token = await resolveToken();
      if (!uid) {
        console.log("[NOTIF] fetch skipped: no UID");
        return;
      }

      const url = `${API_URL}/notification/user/${uid}`;
      console.log("[NOTIF] GET", url, "token?", Boolean(token));

      const res = await axios.get(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      console.log(
        "[NOTIF] status:",
        res.status,
        "| head:",
        JSON.stringify(res.data).slice(0, 200)
      );

      const rawList = unwrapList(res.data);
      const serverList = rawList.map(normalize);

      if (!Array.isArray(serverList)) return;

      setNotifications((prev) => {
        const merged = mergeByServerAndLocals(prev, serverList);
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
  };

  const clearNotifications = async () => {
    try {
      const uid = await resolveUserId(userId);
      const token = await resolveToken();
      if (!uid) {
        Alert.alert("Notifications", "User not identified.");
        return;
      }

      // optimistic UI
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
  };

  const addLocalNotification = (messageOrObj) => {
    const payload =
      typeof messageOrObj === "string"
        ? { message: messageOrObj }
        : messageOrObj;
    const n = normalize({ ...payload, local: true });
    setNotifications((prev) => {
      const next = [n, ...prev];
      recalcUnread(next);
      return next;
    });
  };

  const markAllRead = () => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      recalcUnread(next);
      return next;
    });
  };

  // Signalr konekcija
  const startHub = async (uid, token) => {
    if (!uid || !token) return;
    try {
      const connection = new SignalR.HubConnectionBuilder()
        .withUrl(
          `${API_URL.replace(
            /\/$/,
            ""
          )}/hubs/notifications?access_token=${encodeURIComponent(token)}`,
          {
            transport: SignalR.HttpTransportType.WebSockets,
            skipNegotiation: true,
          }
        )
        .withAutomaticReconnect({ nextRetryDelayInMilliseconds: () => 3000 })
        .build();

      connection.on("NotificationCreated", (payload) => {
        addLocalNotification(payload);
      });

      connection.onreconnected(() => {
        fetchNotifications(uid);
      });

      await connection.start();
      hubRef.current = connection;
      fetchNotifications(uid);
    } catch (err) {
      console.error("SignalR start error:", err?.message || err);
    }
  };

  const stopHub = async () => {
    try {
      if (hubRef.current) {
        await hubRef.current.stop();
        hubRef.current = null;
      }
    } catch (err) {
      console.error("SignalR stop error:", err?.message || err);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const u = await resolveUserObj();
        const uid = await resolveUserId(null);
        const token = await resolveToken();
        console.log("[NOTIF] init uid/token?", uid, Boolean(token));
        if (!uid) return; // login
        setUserId(uid);
        if (token) await startHub(uid, token);
        else await fetchNotifications(uid); // bar rest
      } catch (err) {
        console.error("Init notification error", err?.message || err);
      }
    })();

    return () => {
      stopHub();
    };
  }, []);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      fetchNotifications,
      clearNotifications,
      addLocalNotification,
      markAllRead,
    }),
    [notifications, unreadCount]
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
