import React, { useEffect, useState } from "react";
import { API_URL } from "@env";
//import Constants from "expo-constants";
//const { API_URL } = Constants.expoConfig.extra;

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  SafeAreaView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { useNavigation, useRoute } from "@react-navigation/native";

export default function ChooseCardTypeScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const {
    event,
    eventId,
    selectedCards = [],
    selectedResources = [],
    onSelect,
  } = route.params;

  const [ticketTypes, setTicketTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quantities, setQuantities] = useState({});

  useEffect(() => {
    const fetchTicketTypes = async () => {
      try {
        const res = await axios.get(`${API_URL}/ticket-types/event/${eventId}`);
        setTicketTypes(res.data);

        // Prepiši količine iz prethodnog izbora (ako ga ima)
        let q = {};
        res.data.forEach((t) => {
          const prev = selectedCards.find((c) => c.id === t.id);
          q[t.id] = prev ? prev.quantity : 0;
        });
        setQuantities(q);
      } catch (err) {
        console.error("Error occured:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchTicketTypes();
  }, [eventId]);

  // Menja količinu za kartu
  const setQty = (id, value) => {
    setQuantities((prev) => ({
      ...prev,
      [id]: Math.max(0, value),
    }));
  };

  const totalSelected = Object.values(quantities).reduce(
    (sum, val) => sum + (val || 0),
    0
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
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
        <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
          {loading ? (
            <ActivityIndicator
              size="large"
              color="#564DFE"
              style={{ marginTop: 50 }}
            />
          ) : (
            ticketTypes.map((ticket) => (
              <View key={ticket.id} style={styles.card}>
                <View style={styles.cardRow}>
                  <View>
                    <Text style={styles.cardTitle}>{ticket.type}</Text>
                    <Text style={styles.cardPrice}>Price: {ticket.price}$</Text>
                  </View>
                  <View style={styles.qtyWrap}>
                    <TouchableOpacity
                      style={styles.qtyBtn}
                      onPress={() =>
                        setQty(ticket.id, (quantities[ticket.id] || 0) - 1)
                      }
                    >
                      <Text style={styles.qtyBtnText}>-</Text>
                    </TouchableOpacity>
                    <Text style={styles.qtyNum}>
                      {quantities[ticket.id] || 0}
                    </Text>
                    <TouchableOpacity
                      style={styles.qtyBtn}
                      onPress={() =>
                        setQty(ticket.id, (quantities[ticket.id] || 0) + 1)
                      }
                    >
                      <Text style={styles.qtyBtnText}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </View>

      {/* GO TO CART DUGME */}
      <View style={styles.cartBtnWrap}>
        <TouchableOpacity
          style={[styles.cartBtn]}
          onPress={() => {
            navigation.reset({
              index: 1,
              routes: [
                { name: "EventDetails", params: { id: event.id } },
                {
                  name: "SelectTicket",
                  params: {
                    event,
                    selectedResources,
                    selectedCards: ticketTypes
                      .map((t) => ({
                        ...t,
                        quantity: quantities[t.id] || 0,
                      }))
                      .filter((t) => t.quantity > 0),
                  },
                },
              ],
            });
          }}
        >
          <Text style={styles.cartText}>CONTINUE ({totalSelected})</Text>
          <Ionicons
            name="arrow-forward"
            size={20}
            color="#fff"
            style={{ marginLeft: 6 }}
          />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 16 },
  headerWrap: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    paddingTop: 20,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#222",
    marginLeft: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#444",
    marginBottom: 12,
  },
  card: {
    backgroundColor: "#E5EBFA",
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.09,
    shadowRadius: 6,
    elevation: 2,
  },
  cardRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitle: { fontSize: 17, fontWeight: "bold", color: "#222" },
  cardPrice: { fontSize: 15, color: "#555", marginTop: 5 },
  qtyWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 22,
    padding: 2,
  },
  qtyBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#e1e3fa",
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 5,
  },
  qtyBtnText: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#564DFE",
  },
  qtyNum: {
    minWidth: 28,
    textAlign: "center",
    fontSize: 19,
    fontWeight: "bold",
    color: "#222",
  },
  cartBtnWrap: {
    position: "absolute",
    bottom: 20,
    left: 16,
    right: 16,
    alignItems: "center",
    marginBottom: 24,
  },
  cartBtn: {
    backgroundColor: "#564DFE",
    borderRadius: 13,
    paddingVertical: 13,
    paddingHorizontal: 32,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 30,
    opacity: 1,
  },
  cartText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "bold",
    letterSpacing: 1.1,
  },
});
