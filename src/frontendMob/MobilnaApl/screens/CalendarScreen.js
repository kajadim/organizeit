import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
} from "react-native";
import { Calendar } from "react-native-calendars";
import { Ionicons, Feather } from "@expo/vector-icons";
import axios from "axios";
import { API_URL } from "@env";
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const CalendarScreen = () => {
  const [selectedDate, setSelectedDate] = useState("");
  const [events, setEvents] = useState([]);
  const [markedDates, setMarkedDates] = useState({});
  const navigation = useNavigation();
  const [filteredEvents, setFilteredEvents] = useState([]);

  useEffect(() => {
    fetchUserEvents();
  }, []);

  useEffect(() => {
    if (selectedDate) {
      filterEventsByDate(selectedDate);
    }
  }, [selectedDate]);

  const fetchUserEvents = async () => {
    try {
      const userData = await AsyncStorage.getItem("user");
      const user = JSON.parse(userData);
      const res = await axios.get(`${API_URL}/User/${user.userId}`);
      const tickets = res.data.userTicket;

      const allEvents = [];
      const marks = {};

      for (const ticket of tickets) {
        const eventRes = await axios.get(`${API_URL}/Events/${ticket.eventId}`);
        const event = eventRes.data;

        // Mark all days between startDate and endDate
        const start = new Date(event.startDate);
        const end = new Date(event.endDate);
        const current = new Date(start);

        while (current <= end) {
          const iso = current.toISOString().split("T")[0];
          marks[iso] = {
            customStyles: {
              container: {
                backgroundColor: "#dbeafe",
                borderRadius: 100,
              },
              text: {
                color: "#1e40af",
              },
            },
          };

          current.setDate(current.getDate() + 1);
        }

        allEvents.push(event);
      }

      setMarkedDates(marks);
      setEvents(allEvents);
    } catch (err) {
      console.error("Greška pri dohvaćanju događaja:", err);
    }
  };

  const filterEventsByDate = (date) => {
    const filtered = events.filter((e) => {
      const start = new Date(e.startDate).toISOString().split("T")[0];
      const end = new Date(e.endDate).toISOString().split("T")[0];
      return date >= start && date <= end;
    });
    setFilteredEvents(filtered);
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerOverlay}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.navigate("HomeScreen")}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.overlayTitle}>Calendar</Text>
      </View>
      <Text style={styles.dateText}>
        {selectedDate ? new Date(selectedDate).toDateString() : "Choose a date"}
      </Text>

      <Calendar
        markingType="custom"
        onDayPress={(day) => {
          setSelectedDate(day.dateString);
        }}
        markedDates={{
          ...markedDates,
          ...(selectedDate && {
            [selectedDate]: {
              ...(markedDates[selectedDate] || {}),
              customStyles: {
                container: {
                  backgroundColor: "#4B3DFE",
                  borderRadius: 100,
                },
                text: {
                  color: "#fff",
                },
              },
            },
          }),
        }}
        theme={{
          todayTextColor: "#4B3DFE",
          arrowColor: "#4B3DFE",
        }}
      />

      <Text style={styles.eventLabel}>Events on selected date:</Text>
      <ScrollView contentContainerStyle={styles.eventList}>
        {!selectedDate ? (
          <Text style={{ color: "#888" }}>
            Please select a date from the calendar.
          </Text>
        ) : filteredEvents.length === 0 ? (
          <Text style={{ color: "#666" }}>No events on this date.</Text>
        ) : (
          filteredEvents.map((event) => (
            <TouchableOpacity
              key={event.id}
              style={styles.eventCard}
              onPress={() => navigation.navigate("MyEvent", { id: event.id })}
            >
              <Image
                source={require("../assets/logo.png")}
                style={styles.logo}
              />
              <View>
                <Text style={styles.eventDate}>
                  {new Date(event.startDate).toDateString()}
                </Text>
                <Text style={styles.eventTitle}>{event.name}</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
};

export default CalendarScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: "#fff",
  },
  heading: {
    fontSize: 16,
    color: "#6200ee",
    fontWeight: "bold",
    marginBottom: 4,
  },
  dateText: {
    fontSize: 18,
    marginBottom: 12,
    paddingTop: 90,
    color: "#333",
  },
  calendar: {
    borderRadius: 10,
    elevation: 2,
    marginBottom: 20,
  },
  eventLabel: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#222",
  },
  eventList: {
    paddingBottom: 20,
  },
  eventCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#e8f0fe",
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    elevation: 3,
  },
  logo: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  eventDate: {
    color: "#4B3DFE",
    fontWeight: "bold",
    fontSize: 12,
    marginBottom: 4,
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#111",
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
    color: "rgba(30,30,30,0.26)",
    fontWeight: "bold",
    fontSize: 21,
    //textShadowColor: "rgba(0,0,0,0.2)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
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
});
