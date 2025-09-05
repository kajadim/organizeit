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
import { API_URL } from "@env";
//import Constants from "expo-constants";
//const { API_URL } = Constants.expoConfig.extra;

export default function ChooseResourcesScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const {
    event,
    eventId,
    selectedResources = [],
    selectedCards = [],
  } = route.params;

  const [resources, setResources] = useState([]);
  const [subevents, setSubevents] = useState({});
  const [quantities, setQuantities] = useState({});
  const [cart, setCart] = useState(selectedResources);

  // Fetch resources
  useEffect(() => {
    const fetchResources = async () => {
      try {
        const res = await axios.get(
          `${API_URL}/ResourceReservation/event/${eventId}`
        );
        const forPurchase = (res.data || []).filter((r) => r.isForPurchase);
        setResources(forPurchase);

        const uniqueSubIds = [
          ...new Set(forPurchase.map((r) => r.subeventId).filter(Boolean)),
        ];
        if (uniqueSubIds.length > 0) {
          const subRes = await axios.get(
            `${API_URL}/subevent/by-event/${eventId}`
          );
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

  // Refresh quantities
  useEffect(() => {
    if (!selectedResources || selectedResources.length === 0) {
      setQuantities({});
      setCart([]);
      return;
    }
    let q = {};
    selectedResources.forEach((item) => {
      q[item.reservationId] = item.quantity;
    });
    setQuantities(q);
    setCart(selectedResources);
  }, [selectedResources]);

  // Add to cart
  const addToCart = (reservation) => {
    const qty = quantities[reservation.reservationId] || 0;
    if (qty < 1) return;

    const subeventName = reservation.subeventId
      ? subevents[reservation.subeventId] || "Subevent"
      : "Main event";

    setCart((prev) => {
      const filtered = prev.filter(
        (item) => item.reservationId !== reservation.reservationId
      );
      return [
        ...filtered,
        {
          reservationId: reservation.reservationId,
          name: reservation.resourceType,
          subevent: subeventName,
          quantity: qty,
          price: reservation.price || 0,
        },
      ];
    });
  };

  // Plus/minus
  const handleIncrease = (reservationId, max) => {
    setQuantities((prev) => {
      const current = Number.isInteger(prev[reservationId])
        ? prev[reservationId]
        : 0;
      const next = Math.min(Math.max(1, current + 1), max);
      return { ...prev, [reservationId]: next };
    });
  };

  const handleDecrease = (reservationId) => {
    setQuantities((prev) => {
      const current = Number.isInteger(prev[reservationId])
        ? prev[reservationId]
        : 1;
      const next = Math.max(1, current - 1);
      return { ...prev, [reservationId]: next };
    });
  };

  // Total
  const totalPrice = cart.reduce(
    (sum, r) => sum + (r.price || 0) * (r.quantity || 0),
    0
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#fff" }}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() =>
            navigation.goBack()
          }
        >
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
            const availableAmount = r.amount;
            const q = quantities[r.reservationId];
            const isQtyValid =
              Number.isInteger(q) && q >= 1 && q <= availableAmount;
            const canAdd = isQtyValid && availableAmount > 0;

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
                      {availableAmount > 0
                        ? `Available amount: ${availableAmount}`
                        : "Out of stock"}
                    </Text>
                  </View>
                  <Text style={styles.price}>
                    {r.price === 0 ? "Free" : `${r.price}$`}
                  </Text>
                </View>

                <View style={styles.inputRow}>
                  {/* MINUS */}
                  <TouchableOpacity
                    style={[
                      styles.qtyBtn,
                      (!q || q <= 1) && styles.qtyBtnDisabled,
                    ]}
                    disabled={!q || q <= 1}
                    onPress={() => handleDecrease(r.reservationId)}
                  >
                    <Text style={styles.qtyBtnText}>−</Text>
                  </TouchableOpacity>

                  {/* INPUT */}
                  <TextInput
                    style={[
                      styles.input,
                      availableAmount < 1 && { opacity: 0.5 },
                    ]}
                    value={
                      q === undefined || q === null ? "" : String(q)
                    }
                    onChangeText={(text) => {
                      setQuantities((prev) => {
                        if (text === "") {
                          const newState = { ...prev };
                          delete newState[r.reservationId];
                          return newState;
                        }
                        const parsed = parseInt(text, 10);
                        const safe = isNaN(parsed) ? 1 : parsed;
                        const clamped = Math.max(
                          1,
                          Math.min(availableAmount, safe)
                        );
                        return { ...prev, [r.reservationId]: clamped };
                      });
                    }}
                    keyboardType="numeric"
                    placeholder="Insert"
                    editable={availableAmount > 0}
                  />

                  {/* PLUS */}
                  <TouchableOpacity
                    style={[
                      styles.qtyBtn,
                      (availableAmount < 1 ||
                        (Number.isInteger(q) && q >= availableAmount)) &&
                        styles.qtyBtnDisabled,
                    ]}
                    disabled={
                      availableAmount < 1 ||
                      (Number.isInteger(q) && q >= availableAmount)
                    }
                    onPress={() =>
                      handleIncrease(r.reservationId, availableAmount)
                    }
                  >
                    <Text style={styles.qtyBtnText}>+</Text>
                  </TouchableOpacity>

                  {/* DODAJ U KORPU */}
                  <TouchableOpacity
                    style={[styles.addBtn, !canAdd && styles.addBtnDisabled]}
                    onPress={() => addToCart(r)}
                    disabled={!canAdd}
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
          Resources price: {totalPrice === 0 ? "Free" : `${totalPrice}$`}
        </Text>

        <TouchableOpacity
          style={styles.cartBtn}
          onPress={() => {
            navigation.reset({
              index: 1,
              routes: [
                { name: "EventDetails", params: { id: event.id } },
                {
                  name: "SelectTicket",
                  params: {
                    event,
                    selectedResources: cart,
                    selectedCards,
                  },
                },
              ],
            });
          }}
        >
          <Text style={styles.cartText}>CONTINUE ({cart.length})</Text>
          <Ionicons
            name="arrow-forward"
            size={19}
            color="#fff"
            style={{ marginLeft: 7 }}
          />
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
    width: 64,
    height: 35,
    backgroundColor: "#fff",
    marginHorizontal: 3,
    fontSize: 16,
    textAlign: "center",
    paddingVertical: 0,
    textAlignVertical: "center",
  },
  addBtn: {
    backgroundColor: "#4057ef",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  addBtnDisabled: {
    opacity: 0.5,
  },
  qtyBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#e3e7fa",
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 3,
  },
  qtyBtnDisabled: {
    opacity: 0.3,
  },
  qtyBtnText: {
    fontSize: 22,
    color: "#4057ef",
    fontWeight: "bold",
    marginTop: -2,
  },
  bottomBox: {
    padding: 18,
    borderTopWidth: 1,
    borderColor: "#eee",
    alignItems: "center",
    backgroundColor: "#fff",
    marginBottom: 40,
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
    marginBottom: 24,
    opacity: 1,
  },
  cartText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 17,
    letterSpacing: 1.1,
  },
});
