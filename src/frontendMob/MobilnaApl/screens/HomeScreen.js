import React, { useEffect, useState, useMemo } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, TextInput, ActivityIndicator } from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";
import axios from "axios";
import { useNavigation } from '@react-navigation/native'; 

const API_URL = "http://192.168.1.133:7155/api/Events"; 

const HomeScreen = () => {
  const navigation = useNavigation(); 
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState("All");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await axios.get(API_URL);
        setEvents(res.data);
      } catch (err) {
        console.error("Greska pri ocitavanju evenata!", err);
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, []);

  const types = useMemo(() => {
    const typeSet = new Set(events.map(e => e.type));
    return ["All", ...Array.from(typeSet)];
  }, [events]);

  const filteredEvents = useMemo(() => {
    let data = events;
    if (selectedType !== "All") {
      data = data.filter(e => e.type === selectedType);
    }
    if (search.trim() !== "") {
      const s = search.trim().toLowerCase();
      data = data.filter(
        e =>
          e.name?.toLowerCase().includes(s) ||
          e.description?.toLowerCase().includes(s) ||
          e.location?.toLowerCase().includes(s)
      );
    }
    return data;
  }, [events, selectedType, search]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerWrap}>
        <Ionicons name="menu" size={28} color="#fff" style={{ marginLeft: 10 }} />

        <View style={{ flex: 1 }}>
          <View style={styles.searchBarRow}>
            <Feather name="search" size={20} color="#fff" />
            <TextInput
              placeholder="Search..."
              placeholderTextColor="#fff"
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
            />
            <TouchableOpacity style={{ marginLeft: 12 }}>
              <Feather name="filter" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
          {/* Dynamic Tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
            {types.map((type, idx) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.tab,
                  selectedType === type && { borderWidth: 2, borderColor: "#fff", opacity: 1 },
                  idx === 0
                    ? { backgroundColor: "#F44E4E" }
                    : idx === 1
                    ? { backgroundColor: "#F79034" }
                    : idx === 2
                    ? { backgroundColor: "#3DD598" }
                    : { backgroundColor: "#45AAF2" }, 
                ]}
                onPress={() => setSelectedType(type)}
              >
                <Text style={styles.tabText}>{type}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <TouchableOpacity style={{ marginRight: 12 }}>
          <Feather name="bell" size={26} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Badge overlays */}
      <View style={[StyleSheet.absoluteFill, { pointerEvents: "none" }]}>
        <View style={[styles.badge, { top: 12, right: 12 }]}><Text style={styles.badgeText}>44</Text></View>
        <View style={[styles.badge, { top: 52, right: 90 }]}><Text style={styles.badgeText}>315</Text></View>
        <View style={[styles.badge, { top: 78, right: 24 }]}><Text style={styles.badgeText}>24</Text></View>
        <View style={[styles.badge, { top: 116, right: 24 }]}><Text style={styles.badgeText}>99</Text></View>
      </View>

      {/* Lista događaja */}
      {loading ? (
        <ActivityIndicator size="large" color="#564DFE" style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          {filteredEvents.length === 0 ? (
            <Text style={{ textAlign: "center", marginTop: 30, color: "#888" }}>Nema događaja za izabrani tip.</Text>
          ) : (
            filteredEvents.map(event => (
              <TouchableOpacity
                key={event.id}
                style={styles.eventCard}
                onPress={() => navigation.navigate("EventDetails", {id: event.id })}
                activeOpacity={0.8}
              >
                <Image
                  source={require("../assets/logo.png")}
                  style={styles.eventIcon}
                  resizeMode="contain"
                />
                <View>
                  <Text style={styles.eventDate}>
                    {event.startDate && event.startDate.toUpperCase()}
                  </Text>
                  <Text style={styles.eventTitle}>{event.name}</Text>
                  <Text style={styles.eventDesc}>{event.description}</Text>
                  <Text style={styles.eventLocation}>{event.location}</Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  headerWrap: {
    backgroundColor: "#564DFE",
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    paddingTop: 38,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    minHeight: 140,
    position: "relative",
    zIndex: 10,
  },
  searchBarRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(76, 61, 254, 0.92)",
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginTop: 35,
    marginBottom: 10,
    //marginHorizontal: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 4,
  },
  searchInput: { flex: 1, color: "#fff", fontSize: 16, marginLeft: 10, padding: 0 },
  tabs: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 6,
    gap: 12,
    marginHorizontal: 8,
  },
  tab: {
    paddingVertical: 7,
    paddingHorizontal: 22,
    borderRadius: 20,
    minWidth: 80,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.7,
    marginRight: 8,
  },
  tabText: { color: "#fff", fontWeight: "bold", fontSize: 15 },
  badge: {
    position: "absolute",
    backgroundColor: "#F44E4E",
    minWidth: 26,
    height: 22,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    zIndex: 100,
  },
  badgeText: { color: "#fff", fontWeight: "bold", fontSize: 13 },
  scrollContainer: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 28 },
  eventCard: {
    backgroundColor: "#E8F0FE",
    borderRadius: 18,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 3,
  },
  eventIcon: {
    width: 50,
    height: 50,
    marginRight: 15,
    borderRadius: 25,
    backgroundColor: "#fff",
  },
  eventDate: {
    fontSize: 11,
    color: "#4B3DFE",
    marginBottom: 3,
    fontWeight: "bold",
    textTransform: "uppercase",
  },
  eventTitle: { fontSize: 15, fontWeight: "bold", color: "#373a42" },
  eventDesc: { fontSize: 13, color: "#222", marginTop: 2, marginBottom: 2 },
  eventLocation: { fontSize: 12, color: "#777" },
});
