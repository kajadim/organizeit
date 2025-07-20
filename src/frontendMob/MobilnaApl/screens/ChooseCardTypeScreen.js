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
  const { eventId, selectedCard, isFree } = route.params;

  const [ticketTypes, setTicketTypes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTicketTypes = async () => {
      try {
        const res = await axios.get(
          `http://192.168.2.107:7155/api/ticket-types/event/${eventId}`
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
        <Text style={styles.headerTitle}>Card type</Text>
      </View>

      {/* Free event */}
      {isFree ? (
        <>
          <Text style={styles.freeText}>This event is free</Text>
          <TouchableOpacity
            style={styles.backBtnFree}
            onPress={() => {
              if (route.params?.onSelect) {
                route.params.onSelect({
                  type: "Free ticket",
                  price: 0,
                });
              }
              navigation.goBack();
            }}
          >
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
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
                  style={styles.ticketCard}
                  onPress={() => handleSelect(ticket)}
                >
                  <View style={styles.iconColumn}>
                    <Text style={styles.icon}>▢＋</Text>
                    <Text style={styles.icon}>◇▢</Text>
                  </View>
                  <View style={styles.ticketInfo}>
                    <Text style={styles.ticketType}>{ticket.type}</Text>
                    <Text style={styles.ticketPrice}>
                      Price: {ticket.price}$
                    </Text>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 16, marginTop: 20 },
  headerWrap: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    paddingTop: 10,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#222",
    paddingLeft: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#444",
    marginBottom: 12,
  },
  freeText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#3a3a3a",
    textAlign: "center",
    marginTop: 60,
    marginBottom: 20,
  },
  backBtnFree: {
    backgroundColor: "#564DFE",
    paddingVertical: 14,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 40,
  },
  backText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  ticketCard: {
    backgroundColor: "#E5EBFA",
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 20,
    marginBottom: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },

  iconColumn: {
    marginRight: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  icon: {
    fontSize: 18,
    marginVertical: 2,
    color: "#222",
  },

  ticketInfo: {
    flex: 1,
  },

  ticketType: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#000",
  },

  ticketPrice: {
    fontSize: 14,
    color: "#333",
    marginTop: 4,
  },
});
