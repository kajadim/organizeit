import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Dimensions,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import { Feather, Ionicons } from "@expo/vector-icons";
import MapView, { Marker } from "react-native-maps";

const { width } = Dimensions.get("window");
const API_URL = "https://localhost:7155/api/Events"; 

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
      {/* INTERAKTIVNA MAPA */}
      <View style={styles.mapContainer}>
        {coords ? (
          <MapView
            style={styles.map}
            region={{
              latitude: coords.latitude,
              longitude: coords.longitude,
              latitudeDelta: 0.08,
              longitudeDelta: 0.08,
            }}
            scrollEnabled={false}
            zoomEnabled={false}
          >
            <Marker
              coordinate={{
                latitude: coords.latitude,
                longitude: coords.longitude,
              }}
              title={event.location}
              description={event.name}
            />
          </MapView>
        ) : (
          <ActivityIndicator color="#564DFE" style={{ marginTop: 70 }} />
        )}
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
    height: 190,
    overflow: "hidden",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    backgroundColor: "#e7e8ec",
  },
  map: { width: width, height: 190 },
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
