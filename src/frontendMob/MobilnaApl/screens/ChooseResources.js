import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { useNavigation, useRoute } from "@react-navigation/native";

export default function AvailableResourcesScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { eventId } = route.params;

  const [resources, setResources] = useState([]);
  const [subevents, setSubevents] = useState({});
  const [quantities, setQuantities] = useState({});
  const [cart, setCart] = useState([]);

  // 1. Fetch all resource reservations for this event
  useEffect(() => {
    const fetchResources = async () => {
      try {
        // Povuci sve resource reservatione
        const res = await axios.get(
          `http://192.168.1.133:7155/api/ResourceReservation/event/${eventId}`
        );
        // Prikazuj samo one koji su za kupovinu
        const forPurchase = (res.data || []).filter((r) => r.isForPurchase);

        setResources(forPurchase);

        // Nadji sve jedinstvene subeventId-ove
        const uniqueSubIds = [
          ...new Set(forPurchase.map((r) => r.subeventId).filter(Boolean)),
        ];

        // Ako ima subeventId-ova, povuci sve subevente u jednom requestu (ako API podržava) ili pojedinačno
        if (uniqueSubIds.length > 0) {
          
          const subRes = await axios.get(
            `http://192.168.1.133:7155/api/subevent/by-event/${eventId}`
          );
          console.log(subRes.data)
          let subeventMap = {};
          (subRes.data || []).forEach((s) => {
            subeventMap[s.id] = s.name;
          });
          setSubevents(subeventMap);
        }
      } catch (err) {
        setResources([]);
      }
    };
    fetchResources();
  }, [eventId]);

  // 2. Dodavanje u korpu
  const addToCart = (reservation) => {
    const qty = quantities[reservation.reservationId] || 0;
    if (qty < 1) return;
    // Ako je već u korpi - update quantity
    setCart((prev) => {
      const filtered = prev.filter(
        (item) => item.reservationId !== reservation.reservationId
      );
      return [
        ...filtered,
        {
          ...reservation,
          quantity: qty,
        },
      ];
    });
  };

  // 3. Prikaz ukupne cene
  const totalPrice = cart.reduce(
    (sum, r) => sum + (r.price || 0) * (r.quantity || 0),
    0
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#fff" }}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#222" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Resource</Text>
      </View>
      <Text style={styles.section}>Available resources</Text>
      <ScrollView contentContainerStyle={{ padding: 14 }}>
        {resources.length === 0 ? (
          <Text style={{ textAlign: "center", marginTop: 40 }}>
            No available resources.
          </Text>
        ) : (
          resources.map((r) => {
            const availableAmount =r.amount
            return (
              <View key={r.reservationId} style={styles.resourceCard}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.resourceName}>{r.resourceType}</Text>
                    <Text style={styles.subeventName}>
                      {r.subeventId
                        ? subevents[r.subeventId] || "Loading subevent..."
                        : "Main Event"}
                    </Text>
                    <Text style={styles.amountText}>
                      Available amount: {availableAmount}
                    </Text>
                  </View>
                  <Text style={styles.price}>{r.price}$</Text>
                </View>
                <View style={styles.inputRow}>
                  <TextInput
                    style={styles.input}
                    value={quantities[r.reservationId]?.toString() || ""}
                    onChangeText={(text) =>
                      setQuantities((prev) => ({
                        ...prev,
                        [r.reservationId]: Math.max(
                          0,
                          Math.min(availableAmount, parseInt(text) || 0)
                        ),
                      }))
                    }
                    keyboardType="numeric"
                    placeholder="Insert amount"
                  />
                  <TouchableOpacity
                    style={styles.addBtn}
                    onPress={() => addToCart(r)}
                  >
                    <Text style={{ color: "#fff", fontWeight: "bold" }}>
                      ADD TO CART
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
      <View style={styles.bottomBox}>
        <Text style={styles.totalPrice}>
          Resources price: {totalPrice}$
        </Text>
        <TouchableOpacity
          style={styles.cartBtn}
          onPress={() => navigation.navigate("CartScreen", { cart })}
          disabled={cart.length === 0}
        >
          <Text style={styles.cartText}>
            GO TO CART ({cart.length})
          </Text>
          <Ionicons name="arrow-forward" size={19} color="#fff" style={{ marginLeft: 7 }} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 60,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 30,
    fontWeight: "bold",
    marginLeft: 10,
    color: "#222",
  },
  section: {
    fontSize: 16,
    color: "#888",
    fontWeight: "bold",
    marginLeft: 18,
    marginBottom: 5,
  },
  resourceCard: {
    borderWidth: 2,
    borderColor: "#e0e5ee",
    borderRadius: 14,
    padding: 13,
    marginBottom: 16,
    backgroundColor: "#f5f7fc",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07,
    shadowRadius: 4,
    elevation: 1,
  },
  resourceName: {
    fontWeight: "bold",
    fontSize: 15,
    color: "#111",
  },
  subeventName: {
    fontSize: 13,
    color: "#555",
    marginBottom: 2,
  },
  amountText: {
    fontSize: 13,
    color: "#8c8c8c",
    marginBottom: 4,
  },
  price: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#4045e8",
    marginLeft: 8,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#d0d3e0",
    borderRadius: 8,
    paddingHorizontal: 9,
    height: 36,
    width: 110,
    backgroundColor: "#fff",
    marginRight: 9,
    fontSize: 15,
  },
  addBtn: {
    backgroundColor: "#4057ef",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  bottomBox: {
    padding: 18,
    borderTopWidth: 1,
    borderColor: "#eee",
    alignItems: "center",
    backgroundColor: "#fff",
    marginBottom:40
  },
  totalPrice: {
    fontWeight: "bold",
    fontSize: 16,
    marginBottom: 9,
    color: "#222",
  },
  cartBtn: {
    flexDirection: "row",
    backgroundColor: "#564DFE",
    borderRadius: 13,
    paddingVertical: 13,
    paddingHorizontal: 32,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
    opacity: 1,
  },
  cartText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 17,
    letterSpacing: 1.1,
  },
});
