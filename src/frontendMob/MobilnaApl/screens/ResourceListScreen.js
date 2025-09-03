// screens/ResourceListScreen.jsx
import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
} from "react-native";

import { useNavigation, useRoute } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { API_URL } from "@env";
//import Constants from "expo-constants";
//const { API_URL } = Constants.expoConfig.extra;

import { Ionicons, Feather, MaterialCommunityIcons } from "@expo/vector-icons";

import MapLeafletWebMarkers from "./MapLeafletWebMarkers";

const PALETTE = [
  "#5B8DEF",
  "#3DD598",
  "#F79034",
  "#F44E4E",
  "#A66BFF",
  "#00C6AE",
  "#FFD166",
  "#EF476F",
  "#06D6A0",
  "#118AB2",
];

export default function ResourceListScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { eventId } = route.params || {};

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [resources, setResources] = useState([]);
  const [event, setEvent] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const userRaw = await AsyncStorage.getItem("user");
      const parsed = userRaw ? JSON.parse(userRaw) : null;
      const userId = parsed?.userId || parsed?._id || parsed?.id;
      if (!userId) throw new Error("User not found");

      const evRes = await axios.get(`${API_URL}/Events/${eventId}`);
      setEvent(evRes.data);

      const resAll = await axios.get(
        `${API_URL}/ResourceReservation/event/${eventId}`
      );
      const allResources = Array.isArray(resAll.data) ? resAll.data : [];

      const resUser = await axios.get(`${API_URL}/User/${userId}`);
      const userData = resUser.data;

      const reservedMap = new Map();
      const targetEventId = String(eventId);
      (userData?.userTicket || []).forEach((ticket) => {
        if (String(ticket.eventId) === targetEventId) {
          (ticket.userResourceSelection || []).forEach((sel) => {
            reservedMap.set(
              String(sel.resourceReservationId),
              sel.amountReserved
            );
          });
        }
      });

      const userResources = allResources
        .filter((r) => reservedMap.has(String(r.reservationId)))
        .map((r, idx) => ({
          ...r,
          amountReserved: reservedMap.get(String(r.reservationId)) || 0,
          color: PALETTE[idx % PALETTE.length],
        }))
        .filter((r) => r.amountReserved > 0);

      setResources(userResources);
    } catch (e) {
      console.log("ResourceList fetch error:", e?.message || e);
      setResources([]);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const getEventStartLocal = (ev) => {
    if (!ev) return null;
    const dateStr = ev.startDate;
    if (!dateStr) return null;
    const timeStr = (ev.startTime && ev.startTime.slice(0, 5)) || "00:00";
    const [y, m, d] = dateStr.split("-").map((n) => parseInt(n, 10));
    const [hh, mm] = timeStr.split(":").map((n) => parseInt(n, 10));
    return new Date(y, m - 1, d, hh, mm);
  };

  const eventStarted = (() => {
    const start = getEventStartLocal(event);
    return start ? Date.now() >= start.getTime() : false;
  })();

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  // pripremi markere za Leaflet
  const leafletMarkers = useMemo(() => {
    return resources
      .filter(
        (r) =>
          typeof r.latitude === "number" &&
          typeof r.longitude === "number" &&
          !Number.isNaN(r.latitude) &&
          !Number.isNaN(r.longitude)
      )
      .map((r) => ({
        id: String(r.reservationId),
        lat: r.latitude,
        lng: r.longitude,
        color: r.color,
        title: r.resourceType,
        desc: r.resourceDescription || "",
      }));
  }, [resources]);

  const goToAddResource = () => {
    if (event) {
      try {
        navigation.navigate("SelectTicket", { event });
      } catch {
        navigation.navigate("SelectTicket", { event });
      }
    } else {
      try {
        navigation.navigate("SelectTicket");
      } catch {
        navigation.navigate("SelectTicket");
      }
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#564DFE" />
        <Text style={{ marginTop: 8, color: "#777" }}>Loading resources…</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#fff" }}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={24} color="#222" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My reserved resources</Text>
      </View>

      {/* MAPA (Leaflet preko WebView) */}
      <View style={styles.mapCard}>
        <MapLeafletWebMarkers
          centerLat={event?.latitude || 0}
          centerLng={event?.longitude || 0}
          zoneRadius={Number(event?.zoneRadius) || 0}
          markers={leafletMarkers}
        />

        {/* NAZIV EVENTA – gore levo */}
        {event?.name && (
          <View style={styles.eventTitleBox}>
            <Text style={styles.eventTitleText} numberOfLines={1}>
              {event.name}
            </Text>
          </View>
        )}

        {/* LEGENDA – gore desno */}
        {resources.length > 0 && (
          <View style={styles.legend}>
            <Text style={styles.legendTitle}>Resources</Text>
            {resources.map((res) => (
              <View key={String(res.reservationId)} style={styles.legendRow}>
                <View
                  style={[styles.legendDot, { backgroundColor: res.color }]}
                />
                <Text style={styles.legendText} numberOfLines={1}>
                  {res.resourceType} · {res.amountReserved}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* CTA: Add new resource */}
      <TouchableOpacity
        style={[styles.addBtn, eventStarted && { opacity: 0.5 }]}
        activeOpacity={0.9}
        onPress={() => {
          if (eventStarted) return;
          goToAddResource();
        }}
        disabled={eventStarted}
      >
        <MaterialCommunityIcons name="plus-circle" size={20} color="#fff" />
        <Text style={styles.addBtnTxt}>
          {eventStarted ? "Event finished" : "Add new resource"}
        </Text>
        <Ionicons name="chevron-forward" size={18} color="#fff" />
      </TouchableOpacity>

      {/* LISTA */}
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={{ padding: 16, paddingTop: 8 }}
      >
        {resources.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="inbox" size={32} color="#888" />
            <Text style={{ color: "#888", marginTop: 6 }}>
              No reserved resources
            </Text>
          </View>
        ) : (
          resources.map((res) => (
            <View key={String(res.reservationId)} style={styles.card}>
              <Text style={styles.title}>{res.resourceType}</Text>
              <Text style={styles.desc}>{res.resourceDescription}</Text>
              <Text style={styles.detail}>
                📅 {res.dateFrom} → {res.dateTo}
              </Text>
              <Text style={styles.detail}>
                ⏰ {res.timeFrom} - {res.timeTo}
              </Text>
              <Text style={styles.detailBold}>
                Amount reserved: {res.amountReserved}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 50,
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: "#fff",
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  headerTitle: { fontSize: 20, fontWeight: "bold", color: "#222" },

  mapCard: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
    backgroundColor: "#F6F7FB",
    borderRadius: 18,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },

  // Overlays na mapi – padding u procentima
  eventTitleBox: {
    position: "absolute",
    left: 0,
    top: 0,
    backgroundColor: "rgba(255,255,255,0.98)",
    borderRightWidth: 2,
    borderBottomWidth: 2,
    paddingHorizontal: "4%",
    paddingVertical: "2.5%",
  },
  eventTitleText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#222",
    maxWidth: 160,
  },

  legend: {
    position: "absolute",
    right: 0,
    top: 0,
    backgroundColor: "rgba(255,255,255,0.98)",
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    paddingHorizontal: "4%",
    paddingVertical: "2.5%",
  },
  legendTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#444",
    marginBottom: 6,
  },
  legendRow: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  legendDot: { width: 10, height: 10, marginRight: 6 },
  legendText: { fontSize: 12, color: "#333", maxWidth: 170 },

  addBtn: {
    marginHorizontal: 16,
    marginBottom: 6,
    marginTop: 2,
    backgroundColor: "#564DFE",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#564DFE",
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  addBtnTxt: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
    flex: 1,
    marginLeft: 8,
  },

  empty: { alignItems: "center", marginTop: 26 },
  card: {
    backgroundColor: "#f6f6fc",
    padding: 14,
    borderRadius: 12,
    marginBottom: 32,
  },
  title: { fontSize: 16, fontWeight: "bold", marginBottom: 4 },
  desc: { fontSize: 14, color: "#555", marginBottom: 6 },
  detail: { fontSize: 13, color: "#444", marginBottom: 2 },
  detailBold: { fontSize: 13, color: "#222", marginTop: 2, fontWeight: "700" },
});
