import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
} from "react-native";
import { Calendar } from "react-native-calendars";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { API_URL } from "@env";
//import Constants from "expo-constants";
//const { API_URL } = Constants.expoConfig.extra;

import { useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const API_URL_EVENTS = `${API_URL}/Events`;
const API_ORIGIN = API_URL.replace(/\/api\/?$/, "");

const CalendarScreen = () => {
  const navigation = useNavigation();

  const [selectedDate, setSelectedDate] = useState("");
  const [allEvents, setAllEvents] = useState([]);
  const [myEvents, setMyEvents] = useState([]);
  const [mode, setMode] = useState("mine");
  const [markedDates, setMarkedDates] = useState({});
  const [filteredEvents, setFilteredEvents] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        // svi događaji
        const allRes = await axios.get(API_URL_EVENTS);
        const all = Array.isArray(allRes.data) ? allRes.data : [];
        setAllEvents(all);

        // userTicket
        const stored = await AsyncStorage.getItem("user");
        const parsed = stored ? JSON.parse(stored) : null;
        const userId = parsed?.userId || parsed?.id || parsed?._id;
        const token = parsed?.token?.replace(/^Bearer\s+/i, "");
        const headers = token
          ? { Authorization: `Bearer ${token}` }
          : undefined;

        if (userId) {
          const uRes = await axios.get(`${API_URL}/User/${userId}`, {
            headers,
          });
          const tickets = uRes?.data?.userTicket ?? [];
          const idSet = new Set(tickets.map((t) => t.eventId));
          const mine = all.filter((ev) => idSet.has(ev.id));
          setMyEvents(mine);
        } else {
          setMyEvents([]);
        }
      } catch (err) {
        console.error("Error with events:", err);
      }
    };
    load();
  }, []);

  const activeEvents = mode === "mine" ? myEvents : allEvents;
  const myIds = useMemo(() => new Set(myEvents.map((e) => e.id)), [myEvents]);

  useEffect(() => {
    const marks = {};
    for (const ev of activeEvents) {
      const start = new Date(ev.startDate);
      const end = new Date(ev.endDate);
      const cur = new Date(start);
      while (cur <= end) {
        const iso = cur.toISOString().split("T")[0];
        marks[iso] = {
          ...(marks[iso] || {}),
          marked: true,
          dotColor: "#4B3DFE",
        };
        cur.setDate(cur.getDate() + 1);
      }
    }
    if (selectedDate) {
      marks[selectedDate] = {
        ...(marks[selectedDate] || {}),
        selected: true,
        selectedColor: "#4B3DFE",
      };
    }
    setMarkedDates(marks);
  }, [activeEvents, selectedDate]);

  useEffect(() => {
    if (!selectedDate) {
      setFilteredEvents([]);
      return;
    }
    const filtered = activeEvents.filter((e) => {
      const start = new Date(e.startDate).toISOString().split("T")[0];
      const end = new Date(e.endDate).toISOString().split("T")[0];
      return selectedDate >= start && selectedDate <= end;
    });
    setFilteredEvents(filtered);
  }, [activeEvents, selectedDate]);

  return (
    <View style={styles.container}>
      <View style={styles.headerOverlay}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.replace("Home")}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        <Text style={styles.overlayTitle}>Calendar</Text>

        <View style={styles.switchWrapper}>
          <TouchableOpacity
            onPress={() => setMode("mine")}
            style={[styles.switchBtn, mode === "mine" && styles.switchActive]}
          >
            <Text
              style={[
                styles.switchText,
                mode === "mine" && styles.switchTextActive,
              ]}
            >
              My events
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setMode("all")}
            style={[styles.switchBtn, mode === "all" && styles.switchActive]}
          >
            <Text
              style={[
                styles.switchText,
                mode === "all" && styles.switchTextActive,
              ]}
            >
              All events
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.dateText}>
        {selectedDate ? new Date(selectedDate).toDateString() : "Choose a date"}
      </Text>

      <Calendar
        onDayPress={(day) => setSelectedDate(day.dateString)}
        markedDates={markedDates}
        theme={{ todayTextColor: "#4B3DFE", arrowColor: "#4B3DFE" }}
        style={styles.calendar}
      />

      <Text style={styles.eventLabel}>
        {mode === "mine" ? "Events (mine)" : "Events (all)"}{" "}
        {selectedDate ? "— selected day" : ""}
      </Text>

      <ScrollView contentContainerStyle={styles.eventList}>
        {!selectedDate ? (
          <>
            <Text style={{ color: "#888" }}>
              Please select a date from the calendar.
            </Text>
            <Text style={{ color: "#4B3DFE", fontSize: 13, marginTop: 6 }}>
              • Dots under dates indicate events from the current view.
            </Text>
          </>
        ) : filteredEvents.length === 0 ? (
          <>
            <Text style={{ color: "#666" }}>No events on this date.</Text>
            <Text style={{ color: "#4B3DFE", fontSize: 13, marginTop: 6 }}>
              • Try switching to “{mode === "mine" ? "All events" : "My events"}
              ”.
            </Text>
          </>
        ) : (
          filteredEvents.map((event) => {
            const imgUri = event.imageUrl
              ? `${API_ORIGIN}${event.imageUrl}`
              : null;

            return (
              <TouchableOpacity
                key={event.id}
                style={styles.eventCard}
                onPress={() =>
                  navigation.navigate(
                    myIds.has(event.id) ? "MyEvent" : "EventDetails",
                    { id: event.id }
                  )
                }
                activeOpacity={0.9}
              >
                <View style={styles.thumbWrap}>
                  <Image
                    source={
                      imgUri
                        ? { uri: imgUri }
                        : require("../assets/default-picture.jpg")
                    }
                    style={styles.thumbImg}
                    resizeMode="cover"
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.eventDate}>
                    {new Date(event.startDate).toDateString()}
                  </Text>
                  <Text style={styles.eventTitle} numberOfLines={2}>
                    {event.name}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </View>
  );
};

export default CalendarScreen;

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#fff" },
  dateText: { fontSize: 18, marginBottom: 12, paddingTop: 90, color: "#333" },
  calendar: { borderRadius: 10, elevation: 2, marginBottom: 20 },
  eventLabel: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#222",
  },
  eventList: { paddingBottom: 20 },
  eventCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#e8f0fe",
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    elevation: 3,
  },
  thumbWrap: {
    width: 64,
    height: 64,
    borderRadius: 10,
    overflow: "hidden",
    marginRight: 12,
    backgroundColor: "#f0f0ff",
  },
  thumbImg: {
    width: "100%",
    height: "100%",
    transform: [{ scale: 1.3 }],
  },
  eventDate: {
    color: "#4B3DFE",
    fontWeight: "bold",
    fontSize: 12,
    marginBottom: 4,
  },
  eventTitle: { fontSize: 16, fontWeight: "bold", color: "#111" },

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
    color: "#222",
    fontWeight: "bold",
    fontSize: 21,
    marginLeft: 10,
    letterSpacing: 0.3,
  },
  headerOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 45,
    paddingHorizontal: 16,
    zIndex: 100,
  },
  switchWrapper: {
    marginLeft: "auto",
    flexDirection: "row",
    backgroundColor: "#eef1ff",
    borderRadius: 999,
    padding: 4,
  },
  switchBtn: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999 },
  switchActive: { backgroundColor: "#4B3DFE" },
  switchText: { fontSize: 12, fontWeight: "600", color: "#4B3DFE" },
  switchTextActive: { color: "#fff" },
});
