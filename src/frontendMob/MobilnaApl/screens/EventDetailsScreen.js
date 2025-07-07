import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Image,
  TouchableOpacity,
  Dimensions,
  Linking,
  Platform,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import { Feather, Ionicons } from "@expo/vector-icons";

const API_URL = "http://192.168.1.133:7155/api/Events";
const MAP_HEIGHT = 250; 

async function getLatLng(location) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(location)}`
    );
    const data = await res.json();
    if (data && data.length > 0) {
      return {
        latitude: parseFloat(data[0].lat),
        longitude: parseFloat(data[0].lon),
      };
    }
  } catch (e) {}
  // fallback na Beograd
  return { latitude: 44.7866, longitude: 20.4489 };
}

export default function EventDetailsScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { id } = route.params;

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [coords, setCoords] = useState(null);

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const res = await fetch(`${API_URL}/${id}`);
        if (!res.ok) throw new Error("Ne postoji event");
        const data = await res.json();
        setEvent(data);
        // geocoding
        const coord = await getLatLng(data.location);
        setCoords(coord);
      } catch (e) {
        setEvent(null);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchEvent();
  }, [id]);

  // FUNKCIJA ZA OTVARANJE GOOGLE MAPS/A
  const openInMaps = () => {
    if (!coords) return;
    const { latitude, longitude } = coords;
    const label = encodeURIComponent(event?.location || "Event Location");
    let url = "";

    if (Platform.OS === "ios") {
      // Apple Maps sa markerom i labelom
      url = `http://maps.apple.com/?ll=${latitude},${longitude}&q=${label}`;
    } else {
      // Google Maps za Android i fallback za sve ostalo
      url = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}(${label})`;
    }
    Linking.openURL(url);
  };

  if (loading)
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#564DFE" />
      </View>
    );
  if (!event)
    return (
      <View style={styles.center}>
        <Text>Event not found</Text>
      </View>
    );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: "#fff" }}>
      {/* HEADER overlay na mapi */}
      <View style={{ position: "relative" }}>
        <TouchableOpacity
          style={styles.mapContainer}
          activeOpacity={0.88}
          onPress={openInMaps}
        >
          {coords ? (
            <Image
              source={{
                uri: `https://static-maps.yandex.ru/1.x/?lang=en-US&ll=${coords.longitude},${coords.latitude}&z=14&l=map&size=500,320&pt=${coords.longitude},${coords.latitude},pm2rdm`
              }}
              style={styles.map}
              resizeMode="cover"
            />
          ) : (
            <ActivityIndicator color="#564DFE" style={{ marginTop: MAP_HEIGHT / 2 - 10 }} />
          )}
          {/* Dugme na mapi */}
          <View style={styles.mapOverlayText}>
            <Feather name="map-pin" size={20} color="#fff" />
            <Text style={{ color: "#fff", marginLeft: 6, fontWeight: "bold" }}>Open in Maps</Text>
          </View>
        </TouchableOpacity>
        <View style={styles.headerOverlay}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.overlayTitle}>Event Details</Text>
        </View>
      </View>

      {/* Naslov */}
      <View style={{ paddingHorizontal: 24, paddingTop: 18 }}>
        <Text style={styles.bigTitle}>
          Event {event.startDate && formatDate(event.startDate)}.{"\n"}
          {event.location || "City"}
        </Text>
      </View>

      {/* Info kartice */}
      <View style={styles.cardWrap}>
        <InfoCard
          icon={<Feather name="calendar" size={28} color="#564DFE" />}
          label={event.startDate ? formatDate(event.startDate) : "Date"}
          subtitle="All day"
        />
        <InfoCard
          icon={<Feather name="map-pin" size={28} color="#564DFE" />}
          label={event.location || "City"}
          subtitle="Location"
        />
        <InfoCard
          icon={<Feather name="user" size={28} color="#564DFE" />}
          label={event.name || "Organizer name"}
          subtitle="Organizer"
        />
        <InfoCard
          icon={<Feather name="calendar" size={28} color="#564DFE" />}
          label="Time table"
          subtitle="Click to see details"
        />
      </View>

      {/* About Event */}
      <View style={{ paddingHorizontal: 24 }}>
        <Text style={styles.sectionTitle}>About Event</Text>
        <Text style={styles.descText}>
          {event.description ||
            "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."}
        </Text>
      </View>

      {/* Attend Dugme */}
      <TouchableOpacity
        style={styles.attendBtn}
        onPress={() => navigation.navigate("SelectTicket", { event })}
        activeOpacity={0.88}
      >
        <Text style={styles.attendTxt}>ATTEND</Text>
        <Ionicons name="arrow-forward" size={22} color="#fff" style={{ marginLeft: 10 }} />
      </TouchableOpacity>
    </ScrollView>
  );
}

/* Info kartica */
function InfoCard({ icon, label, subtitle }) {
  return (
    <View style={styles.infoCard}>
      <View style={styles.infoIcon}>{icon}</View>
      <View>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoSubtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

/* Pomoćna za formatiranje datuma YYYY-MM-DD -> DD.MM.YYYY */
function formatDate(str) {
  if (!str) return "";
  const [y, m, d] = str.split("-");
  return `${d}.${m}.${y}`;
}

/* ----------- STILOVI ----------- */
const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#fff" },
  mapContainer: {
    width: "100%",
    height: MAP_HEIGHT,
    overflow: "hidden",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    backgroundColor: "#e7e8ec",
    justifyContent: "flex-end"
  },
  map: { width: "100%", height: MAP_HEIGHT },
  mapOverlayText: {
    position: "absolute",
    bottom: 12,
    left: 16,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(60,60,60,0.58)",
    borderRadius: 14,
    paddingVertical: 7,
    paddingHorizontal: 17,
  },
  //  OVERLAY NA MAPI
  headerOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 50, // zbog status bara na fonu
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
    marginBottom: 40,
    shadowColor: "#564DFE",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  attendTxt: { color: "#fff", fontWeight: "bold", fontSize: 16, letterSpacing: 1.2 },
});
