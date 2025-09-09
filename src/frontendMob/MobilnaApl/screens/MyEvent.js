import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Platform,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useLoader } from "../contexts/LoaderContext";
import { API_URL } from "@env";
//import Constants from "expo-constants";
//const { API_URL } = Constants.expoConfig.extra;

import MapLeafletWeb from "./MapLeafletWeb";

const API_URL_EVENTS = `${API_URL}/Events`;

async function getToken() {
  try {
    const raw = await AsyncStorage.getItem("user");
    if (!raw) return null;
    const u = JSON.parse(raw);
    return u?.token ?? u?.accessToken ?? u?.data?.token ?? null;
  } catch {
    return null;
  }
}

export default function EventDetailsScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { setLoading } = useLoader();
  const { id } = route.params;
  const [organizer, setOrganizer] = useState(null);
  const [event, setEvent] = useState(null);

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_URL_EVENTS}/${id}`);
        if (!res.ok) throw new Error("Ne postoji event");
        const data = await res.json();
        setEvent(data);
      } catch (e) {
        setEvent(null);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchEvent();
  }, [id]);

  useEffect(() => {
    if (!event) return;
    (async () => {
      try {
        const inlineName =
          event?.organizer?.name ??
          event?.organizerName ??
          event?.createdBy?.name ??
          null;
        if (inlineName && !event?.organizerId) {
          setOrganizer({ name: inlineName, source: "inline" });
          return;
        }

        if (!event?.organizerId) return;

        const token = await getToken();
        const headers = {
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        };
        const url = `${API_URL}/organizers/${event.organizerId}`;
        const res = await fetch(url, { headers });

        if (res.status === 401 || res.status === 403) {
          setOrganizer({ name: "Organizer", source: "forbidden" });
          return;
        }
        if (!res.ok) {
          setOrganizer(null);
          return;
        }
        const data = await res.json();
        setOrganizer(Array.isArray(data) ? data[0] : data);
      } catch {
        setOrganizer(null);
      }
    })();
  }, [event]);

  const openInMaps = () => {
    if (!event?.latitude || !event?.longitude) return;
    const { latitude, longitude, location } = event;
    const label = encodeURIComponent(location || "Event Location");
    let url = "";
    if (Platform.OS === "ios") {
      url = `http://maps.apple.com/?ll=${latitude},${longitude}&q=${label}`;
    } else {
      url = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}(${label})`;
    }
    Linking.openURL(url);
  };

  function formatDate(str) {
    if (!str) return "";
    const [y, m, d] = str.split("-");
    return `${d}.${m}.${y}`;
  }
  function formatTime(str) {
    if (!str) return "";
    return str.length > 5 ? str.slice(0, 5) : str;
  }

  if (!event)
    return (
      <View style={styles.center}>
        <Text>Event not found</Text>
      </View>
    );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: "#fff" }}>
      {/* MAPA */}
      <View style={styles.mapBox}>
        <TouchableOpacity
          activeOpacity={0.96}
          onPress={openInMaps}
          style={styles.mapTouchable}
        >
          {event?.latitude && event?.longitude ? (
            <MapLeafletWeb
              latitude={event.latitude}
              longitude={event.longitude}
              zoneRadius={event.zoneRadius}
              name={event.name}
              location={event.location}
            />
          ) : (
            <View
              style={[
                styles.fallbackMap,
                { alignItems: "center", justifyContent: "center" },
              ]}
            >
              <Text>Map unavailable</Text>
            </View>
          )}
          <View style={styles.mapOverlayText}>
            <Feather name="map-pin" size={20} color="#fff" />
            <Text style={{ color: "#fff", marginLeft: 6, fontWeight: "bold" }}>
              Open in Maps
            </Text>
          </View>
        </TouchableOpacity>

        {/* HEADER */}
        <View style={styles.headerOverlay}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()} // VRATI SE NAZAD
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.overlayTitle}>Event Details</Text>
        </View>
      </View>

      <View style={{ paddingHorizontal: 24, paddingTop: 18 }}>
        <Text style={styles.bigTitle}>
          {event.name}{" "}
          {event.startDate ? `${formatDate(event.startDate)} ` : ""}.{"\n"}
          {event.location || "City"}
        </Text>
      </View>
      <View style={styles.cardWrap}>
        <InfoCard
          icon={<Feather name="calendar" size={28} color="#564DFE" />}
          label={
            event.startDate && event.endDate
              ? `${formatDate(event.startDate)} - ${formatDate(event.endDate)}`
              : event.startDate
              ? formatDate(event.startDate)
              : ""
          }
          subtitle={
            event.startTime && event.endTime
              ? `${formatTime(event.startTime)} - ${formatTime(event.endTime)}h`
              : event.startTime
              ? `from ${formatTime(event.startTime)}h`
              : event.endTime
              ? `until ${formatTime(event.endTime)}h`
              : ""
          }
        />
        <InfoCard
          icon={<Feather name="map-pin" size={28} color="#564DFE" />}
          label={event.location || "City"}
          subtitle="Location"
        />

        <InfoCard
          icon={<Feather name="user" size={28} color="#564DFE" />}
          label={organizer ? organizer.name : "Organizer"}
          subtitle="Organizer"
        />
        <InfoCard
          icon={<Feather name="calendar" size={28} color="#564DFE" />}
          label="Time table"
          subtitle="Click to see details"
          onPress={() =>
            navigation.navigate("TimeTable", {
              eventId: event.id ?? event._id,
            })
          }
        />

        {!event.isFree && (
          <InfoCard
            icon={
              <MaterialCommunityIcons
                name="ticket-confirmation-outline"
                size={28}
                color="#564DFE"
              />
            }
            label="Ticket type"
            subtitle="Click to see your ticket"
            onPress={() =>
              navigation.navigate("MyTicket", { eventId: event.id })
            }
          />
        )}

        <InfoCard
          icon={<Feather name="archive" size={28} color="#564DFE" />}
          label="Resource list"
          subtitle="Click to see or add resource"
          onPress={() =>
            navigation.navigate("ResourceListScreen", { eventId: event.id })
          }
        />
      </View>

      <View style={{ paddingHorizontal: 24 }}>
        <Text style={styles.sectionTitle}>About Event</Text>
        <Text style={styles.descText}>
          {event.description ||
            "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."}
        </Text>
      </View>
    </ScrollView>
  );
}

function InfoCard({ icon, label, subtitle, onPress }) {
  const content = (
    <View style={styles.infoCard}>
      <View style={styles.infoIcon}>{icon}</View>
      <View>
        <Text style={styles.infoLabel}>{label}</Text>
        {subtitle ? <Text style={styles.infoSubtitle}>{subtitle}</Text> : null}
      </View>
    </View>
  );
  return onPress ? (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress}>
      {content}
    </TouchableOpacity>
  ) : (
    content
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },

  mapBox: {
    width: "100%",
    alignItems: "center",
    backgroundColor: "#f9f9f9",
    marginBottom: 12,
  },

  mapTouchable: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: "hidden",
    backgroundColor: "#e7e8ec",
  },

  fallbackMap: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    backgroundColor: "#e7e8ec",
  },

  mapOverlayText: {
    position: "absolute",
    bottom: 12,
    left: 16,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(60,60,60,0.58)",
    borderRadius: 14,
    paddingVertical: "2.5%",
    paddingHorizontal: "5%",
  },

  headerOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 50,
    paddingHorizontal: 16,
    zIndex: 100,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(30,30,30,0.26)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  overlayTitle: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 21,
    textShadowColor: "rgba(0,0,0,0.2)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
    letterSpacing: 0.3,
  },

  bigTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#222",
    marginBottom: 24,
    fontFamily: "System",
  },

  cardWrap: { paddingHorizontal: 18, marginBottom: 14 },

  infoCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F6FA",
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  infoIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#E5E9FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  infoLabel: { fontSize: 16, fontWeight: "bold", color: "#222" },
  infoSubtitle: { fontSize: 13, color: "#929292" },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 8,
    color: "#222",
  },

  descText: {
    fontSize: 17,
    color: "#444",
    lineHeight: 22,
    marginBottom: 50,
    paddingBottom: 30,
    marginLeft: 15,
  },
});
