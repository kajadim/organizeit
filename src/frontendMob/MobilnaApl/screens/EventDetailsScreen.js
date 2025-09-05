import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  Platform,
  Dimensions,
  ActivityIndicator,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import { Feather, Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";

import { useLoader } from "../contexts/LoaderContext";
import { API_URL } from "@env";
//import Constants from "expo-constants";
//const { API_URL } = Constants.expoConfig.extra;
import MapLeafletWeb from "./MapLeafletWeb";

const API_URL_EVENTS = `${API_URL}/Events`;
const API_URL_USER = `${API_URL}/User`;

const MAP_HEIGHT = 256;
const MAP_WIDTH = Dimensions.get("window").width;

export default function EventDetailsScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { setLoading } = useLoader();
  const { id } = route.params;

  const [organizer, setOrganizer] = useState(null);
  const [event, setEvent] = useState(null);
  const [checking, setChecking] = useState(true);

  // proverava da li user već ima kartu za event
  const checkIfJoined = async (eventId) => {
    try {
      const userJson = await AsyncStorage.getItem("user");
      if (!userJson) return false;

      const parsed = JSON.parse(userJson);
      const userId = parsed?.userId;
      if (!userId) return false;

      const res = await axios.get(`${API_URL_USER}/${userId}`);
      const tickets = res.data?.userTicket || [];

      // LOG da vidiš šta vraća
      console.log("[CHECK JOINED] target =", eventId, "tickets =", tickets.map(t => t.eventId));

      return tickets.some((t) => String(t.eventId) === String(eventId));
    } catch (e) {
      console.log("checkIfJoined error:", e.message);
      return false;
    }
  };

  // učitaj event
  useEffect(() => {
    const fetchEvent = async () => {
      try {
        setLoading(true);
        setFetchingEvent(true);
        setLoadError(null);
        const res = await fetch(`${API_URL_EVENTS}/${id}`);
        if (!res.ok) throw new Error("Ne postoji event");
        const data = await res.json();
        setEvent(data);

        // odmah nakon učitavanja proveri
        const joined = await checkIfJoined(data.id ?? data._id ?? id);
        if (joined) {
          navigation.replace("MyEvent", { id: data.id ?? data._id ?? id });
        }
      } catch (e) {
        setEvent(null);
        setLoadError(e?.message || "Event not found");
      } finally {
        setFetchingEvent(false);
        setLoading(false);
        setChecking(false);
      }
    };
    if (id) fetchEvent();
  }, [id]);

  // učitaj organizatora
  useEffect(() => {
    if (!event?.organizerId) return;
    const fetchOrganizer = async () => {
      try {
        const res = await fetch(`${API_URL}/organizers/${event.organizerId}`);
        if (!res.ok) throw new Error("Ne postoji organizer");
        const data = await res.json();
        setOrganizer(data);
      } catch {
        setOrganizer(null);
      }
    };
    fetchOrganizer();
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

  if (checking) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#564DFE" />
        <Text>Waiting</Text>
      </View>
    );
  }

  if (!event)
    return (
      <View style={styles.center}>
        <Text>{loadError || "Event not found"}</Text>
      </View>
    );
  }

  // normalni prikaz ako user NIJE attend
  return (
    <ScrollView style={{ flex: 1, backgroundColor: "#fff" }}>
      <View style={styles.mapBox}>
        <TouchableOpacity
          activeOpacity={0.96}
          onPress={openInMaps}
          style={styles.mapTouchable}
        >
          <MapLeafletWeb
            latitude={event.latitude}
            longitude={event.longitude}
            zoneRadius={event.zoneRadius}
            name={event.name}
            location={event.location}
          />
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
            onPress={() => {
              if (navigation.canGoBack()) {
                navigation.goBack();
              } else {
                navigation.reset({ index: 0, routes: [{ name: "Home" }] });
              }
            }}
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
              eventId: event.id ?? event._id, // samo ID
            })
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
      <TouchableOpacity
        style={styles.attendBtn}
        onPress={() => navigation.navigate("SelectTicket", { event })}
        activeOpacity={0.88}
      >
        <Text style={styles.attendTxt}>ATTEND</Text>
        <Ionicons
          name="arrow-forward"
          size={22}
          color="#fff"
          style={{ marginLeft: 10 }}
        />
      </TouchableOpacity>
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
  map: {
    width: "100%",
    height: MAP_HEIGHT,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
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
    marginTop: 16,
    marginBottom: 8,
    color: "#222",
  },
  descText: { fontSize: 15, color: "#444", lineHeight: 22, marginBottom: 30 },
  attendBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#564DFE",
    marginHorizontal: 28,
    borderRadius: 18,
    paddingVertical: 16,
    justifyContent: "center",
    marginTop: 20,
    marginBottom: 60,
    shadowColor: "#564DFE",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  attendTxt: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
    letterSpacing: 1.2,
  },
});
