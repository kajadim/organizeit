const KEY_USER = "user";
const KEY_USERID = "userId";
const KEY_TOKEN = "token";
const KEY_ACCESS = "accessToken";

async function resolveUserId(fallbackStateId) {
  if (fallbackStateId) return fallbackStateId;
  let uid = await AsyncStorage.getItem(KEY_USERID);
  if (uid) return uid;

  // fallback: izvuci iz 'user' objekta
  const raw = await AsyncStorage.getItem(KEY_USER);
  if (raw) {
    try {
      const u = JSON.parse(raw);
      uid = u?.userId || u?._id || u?.id || u?.sub || null;
      if (uid) {
        await AsyncStorage.setItem(KEY_USERID, String(uid)); // backfill
        return String(uid);
      }
    } catch {}
  }
  return null;
}

async function resolveToken() {
  return (
    (await AsyncStorage.getItem(KEY_TOKEN)) ||
    (await AsyncStorage.getItem(KEY_ACCESS)) ||
    null
  );
}

function shortenMessage(full) {
  if (!full) return "";

  if (/reserved for event/i.test(full) || /deleted/i.test(full)) {
    return full.split(" for event")[0] || full.slice(0, 50) + "...";
  }

  return full.length > 50 ? full.slice(0, 50) + "..." : full;
}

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

const NotificationContext = createContext();

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [userId, setUserId] = useState(null);
  const hubRef = useRef(null);

  // normalizacija modela sa backenda
  const normalize = (n) => ({
    id: n.id || n._id || String(Date.now()),
    userId: n.userId,
    msg: shortenMessage(n.message || n.msg || ""),
    type: n.type || null,
    eventId: n.eventId || null,
    timestamp: n.timestamp ? new Date(n.timestamp) : new Date(),
    read: Boolean(n.read) || false,
  });

  const recalcUnread = (list) =>
    setUnreadCount(list.filter((x) => !x.read).length);

  //fetchNotifications
  const fetchNotifications = async (uidParam) => {
    try {
      const uid = uidParam || (await resolveUserId(userId));
      console.log("fetchNotifications -> UID:", uid);
      if (!uid) return;

      const url = `${API_URL.replace(/\/$/, "")}/notification/user/${uid}`;
      const token = await resolveToken();
      console.log("fetchNotifications -> URL:", url);

      const res = await axios.get(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      const list = Array.isArray(res.data) ? res.data.map(normalize) : [];
      setNotifications(list);
      recalcUnread(list);
    } catch (err) {
      console.error(
        "Greška pri dohvatanju notifikacija",
        err?.response?.data || err?.message
      );
    }
  };

  //clearNotifications
  const clearNotifications = async () => {
    try {
      const uid = await resolveUserId(userId);
      if (!uid) return;

      const url = `${API_URL.replace(/\/$/, "")}/notification/user/${uid}`;
      const token = await resolveToken();

      await axios.delete(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      setNotifications([]);
      setUnreadCount(0);
    } catch (err) {
      console.error(
        "Greška pri brisanju notifikacija",
        err?.response?.data || err?.message
      );
    }
  };

  const addLocalNotification = (messageOrObj) => {
    const payload =
      typeof messageOrObj === "string"
        ? { message: messageOrObj }
        : messageOrObj;
    const n = normalize(payload);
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

  // inicijalizacija korisnika + hub
  useEffect(() => {
    (async () => {
      try {
        const [uid0, token0] = await Promise.all([
          AsyncStorage.getItem("userId"),
          AsyncStorage.getItem("token").then(
            (t) => t || AsyncStorage.getItem("accessToken")
          ),
        ]);

        if (!uid0 || !token0) {
          console.log("Waiting for login – no uid/token yet");
          return;
        }

        setUserId(uid0);
        await startHub(uid0, token0);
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
