import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { API_URL } from "@env";
//import Constants from "expo-constants";
//const { API_URL } = Constants.expoConfig.extra;

const API_BASE = `${API_URL}/User`;
const API_TICKET_TYPE = `${API_URL}/ticket-types`;

export default function TicketTypeScreen({ route, navigation }) {
  const { eventId } = route.params; // ostaje isto
  const [tickets, setTickets] = useState([]);
  const [event, setEvent] = useState(null); // ceo event
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        setLoading(true);

        // 1) Dohvati event po eventId
        const evRes = await axios.get(`${API_URL}/Events/${eventId}`);
        setEvent(evRes.data);

        // 2) Dohvati user-a i njegove karte
        const userJson = await AsyncStorage.getItem("user");
        if (!userJson) {
          setTickets([]);
          return;
        }
        const userObj = JSON.parse(userJson);
        const res = await axios.get(`${API_BASE}/${userObj.userId}`);

        // Filtriraj sve karte za traženi eventId
        let allTickets = [];
        const userTickets = Array.isArray(res.data?.userTicket)
          ? res.data.userTicket
          : [];
        for (const userTicket of userTickets) {
          if (
            String(userTicket.eventId) === String(eventId) &&
            Array.isArray(userTicket.userTicketSelection)
          ) {
            for (const selection of userTicket.userTicketSelection) {
              allTickets.push({
                ticketTypeId: selection.ticketTypeId,
                amountReserved: selection.amountReserved,
              });
            }
          }
        }

        // Detalji za svaki ticketType
        const detailedTickets = await Promise.all(
          allTickets.map(async (t) => {
            try {
              const ttRes = await axios.get(
                `${API_TICKET_TYPE}/${t.ticketTypeId}`
              );
              return {
                ...t,
                type: ttRes.data?.type ?? "Unknown",
                price: ttRes.data?.price ?? 0,
              };
            } catch {
              return { ...t, type: "Unknown", price: 0 };
            }
          })
        );

        setTickets(detailedTickets);
      } catch (err) {
        console.log("Error while loading: ", err?.message || err);
        setTickets([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, [eventId]);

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

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#232323" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ticket type</Text>
      </View>

      {/* (Opciono) info o eventu */}
      {event?.name ? (
        <Text style={styles.eventInfo} numberOfLines={1}>
          {event.name}
        </Text>
      ) : null}

      <Text style={styles.title}>Ticket types</Text>

      <ScrollView style={{ flex: 1 }}>
        {loading ? (
          <ActivityIndicator
            size="large"
            color="#564DFE"
            style={{ marginTop: 30 }}
          />
        ) : tickets.length === 0 ? (
          <Text style={styles.noTicketsText}>No tickets found.</Text>
        ) : (
          tickets.map((ticket, idx) => (
            <View key={idx} style={styles.ticketCard}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Ionicons
                  name="ticket-outline"
                  size={28}
                  color="#2323f3"
                  style={{ marginRight: 13 }}
                />
                <View>
                  <Text style={styles.ticketName}>
                    {ticket.type} x{ticket.amountReserved}
                  </Text>
                  <Text style={styles.ticketPrice}>Price: {ticket.price}$</Text>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* CTA – vodi na SelectTicket sa CELIM event objektom */}
      <TouchableOpacity
        style={[styles.ctaBtn, { opacity: event && !eventStarted ? 1 : 0.5 }]}
        disabled={!event || eventStarted}
        onPress={() => {
          if (eventStarted) return;
          navigation.navigate("SelectTicket", {
            event,
            fromScreen: "MyTicket",
          });
        }}
      >
        <Text style={styles.ctaTxt}>
          {eventStarted ? "Event finished" : "Add more tickets"}
        </Text>
        <Ionicons name="arrow-forward" size={18} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fafbfe",
    paddingTop: 16,
    paddingHorizontal: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    marginTop: 40,
  },
  headerTitle: {
    fontWeight: "bold",
    fontSize: 22,
    marginLeft: 8,
    color: "#232323",
  },
  eventInfo: {
    marginLeft: 6,
    marginBottom: 6,
    color: "#555",
    fontSize: 14,
  },
  title: {
    fontSize: 16,
    color: "#232323",
    fontWeight: "500",
    marginBottom: 12,
    marginLeft: 6,
  },
  noTicketsText: {
    color: "#999",
    fontSize: 15,
    marginLeft: 7,
    marginTop: 30,
  },
  ticketCard: {
    backgroundColor: "#e5edfa",
    borderRadius: 16,
    padding: 15,
    marginBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#c8d3fa",
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 1,
  },
  ticketName: {
    color: "#232323",
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 5,
  },
  ticketPrice: {
    color: "#2323f3",
    fontSize: 13,
    fontWeight: "600",
  },
  ctaBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#564DFE",
    marginHorizontal: 12,
    marginBottom: 55,
    marginTop: 6,
    borderRadius: 14,
    paddingVertical: 14,
    gap: 8,
  },
  ctaTxt: { color: "#fff", fontWeight: "bold", fontSize: 15 },
});
