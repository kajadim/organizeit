import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from "axios";
const API_URL = "http://192.168.1.133:7155/api";
const API_BASE = `${API_URL}/User`;
const API_EVENTS = `${API_URL}/Events`; 

function formatDate(dateStr) {
  // npr. "2021-10-17T00:00:00" -> "17TH OCT 2021"
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (isNaN(date)) return "";
  // Ručno stavljamo TH, može i dinamički
  const day = date.getDate();
  let suffix = "TH";
  if (day === 1 || day === 21 || day === 31) suffix = "ST";
  else if (day === 2 || day === 22) suffix = "ND";
  else if (day === 3 || day === 23) suffix = "RD";
  return `${day}${suffix} ${date.toLocaleString("en", { month: "short" }).toUpperCase()} ${date.getFullYear()}`;
}

export default function ProfileScreen() {
  const navigation = useNavigation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [myEvents, setMyEvents] = useState([]);

  useEffect(() => {
    const fetchUserAndEvents = async () => {
      try {
        const userJson = await AsyncStorage.getItem('user');
        if (!userJson) return setLoading(false);
        const userObj = JSON.parse(userJson);
        const res = await axios.get(`${API_BASE}/${userObj.userId}`);
        setUser(res.data);

        let allEventIds = new Set();
        if (res.data.userTicket) {
          res.data.userTicket.forEach(ticket => {
            if (ticket.eventId) allEventIds.add(ticket.eventId);
          });
        }
        // Dodaj još resurse ako treba!
        const detailedEvents = await Promise.all(
          Array.from(allEventIds).map(async (eventId) => {
            try {
              const evRes = await axios.get(`${API_EVENTS}/${eventId}`);
              return evRes.data;
            } catch {
              return null;
            }
          })
        );
        setMyEvents(detailedEvents.filter(e => e));
      } catch (err) {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    fetchUserAndEvents();
  }, []);

  const onEventPress = (event) => {
    navigation.navigate("MyEvent", { id: event.id });
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color="#564DFE" />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <Text style={{ fontSize: 20, color: "#999" }}>No user data found.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.navigate('Home')}>
          <Ionicons name="arrow-back" size={22} color="#222" style={{ marginRight: 9 }} />
        </TouchableOpacity>
        <Text style={styles.headerText}>My Profile</Text>
      </View>
      {/* About User */}
      <Text style={styles.sectionTitle}>About user</Text>
      <View style={styles.userBox}>
        <Ionicons name="person-circle" size={50} color="#6366f1" />
        <View style={{ marginLeft: 12 }}>
          <Text style={styles.infoRow}>
            <Text style={styles.infoLabel}>Full name: </Text>
            <Text style={styles.infoText}>{user.name} {user.surname}</Text>
          </Text>
          <Text style={styles.infoRow}>
            <Text style={styles.infoLabel}>E-mail: </Text>
            <Text style={styles.infoText}>{user.email}</Text>
          </Text>
        </View>
      </View>
      {/* Balance */}
      <Text style={styles.sectionTitle}>My balance</Text>
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Main balance</Text>
        <Text style={styles.balanceValue}>
          ${Number(user.balance).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </Text>
      </View>

      {/* My Events */}
      <Text style={styles.sectionTitle}>My events</Text>
      <View style={{ marginBottom: 10 }}>
        {myEvents.length === 0 ? (
          <Text style={styles.noTicketsText}>No events found.</Text>
        ) : (
          myEvents.map((event, idx) => (
            <TouchableOpacity
              key={event.id || idx}
              style={styles.eventCard}
              activeOpacity={0.87}
              onPress={() => onEventPress(event)}
            >
              <Image
                source={require("../assets/logo.png")}
                style={styles.eventLogo}
              />
              <View style={{ marginLeft: 15 }}>
                <Text style={styles.eventDate}>{formatDate(event.startDate)}</Text>
                <Text style={styles.eventName}>{event.name}</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8faff",
    paddingTop: 22,
    paddingHorizontal: 16,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    marginTop: 55,
  },
  headerText: {
    fontSize: 20,
    fontWeight: "500",
    color: "#181A20",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 15,
    marginBottom: 7,
    color: "#191B1E",
  },
  userBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 17,
    padding: 15,
    shadowColor: "#ddd",
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 18
  },
  infoRow: { marginBottom: 2 },
  infoLabel: {
    fontWeight: "bold",
    color: "#232323",
    fontSize: 14
  },
  infoText: {
    fontWeight: "400",
    color: "#6C6C6C",
    fontSize: 14
  },
  balanceCard: {
    backgroundColor: "#6366f1",
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    marginVertical: 8,
    marginBottom: 18
  },
  balanceLabel: {
    color: "#e0e7ff",
    fontSize: 17,
    marginBottom: 7,
    fontWeight: "500",
    letterSpacing: 1
  },
  balanceValue: {
    color: "#fff",
    fontSize: 36,
    fontWeight: "bold",
    letterSpacing: 1.3
  },
  // ----------- EVENTS ----------
  noTicketsText: {
    color: "#999",
    fontSize: 15,
    marginLeft: 7,
    marginTop: 4,
    marginBottom: 20,
  },
  eventCard: {
    backgroundColor: "#e5edfa",
    borderRadius: 18,
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    marginBottom: 13,
    shadowColor: "#ddd",
    shadowOpacity: 0.11,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 1
  },
  eventLogo: {
    width: 52,
    height: 52,
    borderRadius: 52,
    backgroundColor: "#fff",
    borderWidth: 2,
    borderColor: "#b7c3e2",
  },
  eventDate: {
    color: "#4d1cffff",
    fontWeight: "bold",
    fontSize: 13,
    marginBottom: 2,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  eventName: {
    color: "#222",
    fontSize: 17,
    fontWeight: "600"
  },
});
