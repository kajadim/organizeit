import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { useNavigation, useRoute } from "@react-navigation/native";

export default function ChooseCardTypeScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { eventId, selectedCard } = route.params;

  const [ticketTypes, setTicketTypes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTicketTypes = async () => {
      try {
        const res = await axios.get(
          `http://192.168.1.7:7155/api/ticket-types/event/${eventId}`
        );
        setTicketTypes(res.data);
      } catch (err) {
        console.error("Greska pri dohvatanju tipova karata:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchTicketTypes();
  }, [eventId]);

  const handleSelect = (card) => {
    if (route.params?.onSelect) {
      route.params.onSelect(card);
    }
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerWrap}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#222" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ticket type</Text>
      </View>

      {/* List */}
      <Text style={styles.sectionTitle}>Ticket types</Text>
      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        {loading ? (
          <ActivityIndicator
            size="large"
            color="#564DFE"
            style={{ marginTop: 50 }}
          />
        ) : (
          ticketTypes.map((ticket) => (
            <TouchableOpacity
              key={ticket.id}
              style={styles.card}
              onPress={() => handleSelect(ticket)}
            >
              <Text style={styles.cardTitle}>{ticket.type}</Text>
              <Text style={styles.cardPrice}>Price: {ticket.price}$</Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 16 },
  headerWrap: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
    paddingTop: 10,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#222",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#444",
    marginBottom: 12,
  },
  card: {
    backgroundColor: "#E5EBFA",
    padding: 16,
    borderRadius: 14,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: { fontSize: 15, fontWeight: "bold", color: "#222", marginTop: 4 },
  cardPrice: { fontSize: 14, color: "#444", marginTop: 4 },
  iconRow: { flexDirection: "row", marginBottom: 6 },
});
