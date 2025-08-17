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
  return u?.token ?? u?.accessToken ?? null;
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

function shortenMessage(full) {
  if (!full) return "";
  if (/reserved for event/i.test(full)) return full.split(" for event")[0];
  return full.length > 80 ? full.slice(0, 80) + "…" : full;
}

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

  let refundNote = "";
  if (type === "resource_delete" || type === "subevent_delete") {
    const hasRefundWord = /refund/i.test(baseMsg);
    if (!hasRefundWord) {
      if (
        rawRefund !== null &&
        rawRefund !== undefined &&
        !isNaN(Number(rawRefund))
      ) {
        const amount = Number(rawRefund);
        refundNote = ` Refund issued to your balance (${amount.toFixed(2)}$).`;
      } else {
        refundNote = " Refund issued to your balance.";
      }
    }
  }

  const finalShort = shortenMessage(baseMsg);
  const finalFull = baseMsg;

  return {
    id: n.id ?? `tmp_${Date.now()}_${Math.random().toString(36).slice(2)}`,
    userId: n.userId ?? null,
    type,
    eventId: n.eventId ?? null,
    title: meta.title,
    msg: n.message ? shortenMessage(n.message) : meta.title,
    fullMsg: n.message || meta.title,
    color: n.color ?? meta.color,
    icon: meta.icon,
    timestamp: n.timestamp ? new Date(n.timestamp) : new Date(),
    read: Boolean(n.read),
    local: Boolean(n.local),
  };
}

// merge local notifikacije
function mergeById(prev, serverList) {
  const locals = prev.filter((n) => n.local === true);

  // napravi kljuc za prepoznavanje duplikata
  const makeKey = (n) =>
    `${n.type || ""}|${n.eventId || ""}|${(n.msg || "").slice(0, 50)}`;

  const serverKeys = new Set(serverList.map(makeKey));

  // zadrzi samo lokalne koje nisu stigle sa servera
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

  const recalcUnread = (list) =>
    setUnreadCount(list.filter((x) => !x.read).length);

  const fetchNotifications = async () => {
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
  };

  const clearNotifications = async () => {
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
  const startHub = async () => {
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
    //console.log("[NOTIF] hub url:", hubUrl);
    //console.log("[NOTIF] token?", Boolean(token));

    try {
      const connection = new SignalR.HubConnectionBuilder()
        .withUrl(hubUrl, {
          accessTokenFactory: () => token || "",
        })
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
      });

      await connection.start();
      hubRef.current = connection;
      console.log("[NOTIF] hub started");
      await fetchNotifications();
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
        const uid = await getUserId();
        const token = await getToken();
        //console.log("[NOTIF] init uid/token?", uid, Boolean(token));
        if (!uid) return;
        if (token) await startHub();
        else await fetchNotifications();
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
