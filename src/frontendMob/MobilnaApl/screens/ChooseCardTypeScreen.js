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
  const { eventId, selectedCards = [], onSelect } = route.params;

  const [ticketTypes, setTicketTypes] = useState([]);
  const [loading, setLoading] = useState(true);

  // --- map ticketTypes with selected quantities
  const [quantities, setQuantities] = useState({});

  // Kad se prvi put otvori ili kad stigne novi ticketTypes, prepiši količine iz selectedCards
  useEffect(() => {
    const fetchTicketTypes = async () => {
      try {
        const res = await axios.get(
          `http://192.168.1.133:7155/api/ticket-types/event/${eventId}`
        );
        setTicketTypes(res.data);

        // Mapiraj postojeće količine (ako ima)
        let q = {};
        res.data.forEach((t) => {
          // Nađi u selectedCards količinu za ovu kartu
          const prev = selectedCards.find((c) => c.id === t.id);
          q[t.id] = prev ? prev.quantity : 0;
        });
        setQuantities(q);
      } catch (err) {
        console.error("Greska pri dohvatanju tipova karata:", err);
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

  // Dodaj sve karte sa količinom > 0
  const handleAdd = () => {
    const selected = ticketTypes
      .map((t) => ({
        ...t,
        quantity: quantities[t.id] || 0,
      }))
      .filter((t) => t.quantity > 0);

    if (onSelect) onSelect(selected); // pozovi callback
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
            <View key={ticket.id} style={styles.card}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <View>
                  <Text style={styles.cardTitle}>{ticket.type}</Text>
                  <Text style={styles.cardPrice}>Price: {ticket.price}$</Text>
                </View>
                <View style={styles.qtyWrap}>
                  <TouchableOpacity
                    style={styles.qtyBtn}
                    onPress={() => setQty(ticket.id, (quantities[ticket.id] || 0) - 1)}
                  >
                    <Text style={styles.qtyBtnText}>-</Text>
                  </TouchableOpacity>
                  <Text style={styles.qtyNum}>{quantities[ticket.id] || 0}</Text>
                  <TouchableOpacity
                    style={styles.qtyBtn}
                    onPress={() => setQty(ticket.id, (quantities[ticket.id] || 0) + 1)}
                  >
                    <Text style={styles.qtyBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>
      {/* Dugme Add */}
      <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
        <Text style={{ color: "#fff", fontWeight: "bold", fontSize: 19 }}>Add</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 16, marginTop: 20 },
  headerWrap: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    paddingTop: 50,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#222",
    marginLeft: 8,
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
  cardTitle: { fontSize: 15, fontWeight: "bold", color: "#222", marginTop: 4 },
  cardPrice: { fontSize: 14, color: "#444", marginTop: 4 },
  qtyWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 22,
    padding: 2,
  },
  qtyBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#e1e3fa",
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 4,
  },
  qtyBtnText: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#6658d3",
  },
  qtyNum: {
    minWidth: 24,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "bold",
    color: "#222",
  },
  addBtn: {
    backgroundColor: "#564DFE",
    borderRadius: 16,
    paddingVertical: 16,
    marginTop: 20,
    marginBottom: 35,
    alignItems: "center",
    justifyContent: "center",
  },
});
