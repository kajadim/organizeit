import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { API_URL } from "@env";
//import Constants from "expo-constants";
//const { API_URL } = Constants.expoConfig.extra;

import { useNotification } from "../contexts/NotificationContext";

export default function GoToCartScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { event, selectedResources = [], selectedCards = [] } = route.params;
  const eventId = event?.id;

  const [cart, setCart] = useState([...selectedResources]);
  const [cards, setCards] = useState([...selectedCards]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const { addLocalNotification, fetchNotifications } = useNotification() || {};

  const pushLocalNotif = (payload) => {
    if (addLocalNotification) addLocalNotification(payload);
  };

  const ticketsSelectedCount = cards.reduce(
    (sum, c) => sum + (Number(c.quantity) || 0),
    0
  );

  const resourcesSelectedCount = cart.reduce(
    (sum, r) => sum + (Number(r.quantity) || 0),
    0
  );

  const hasAnySelection =
    event?.isFree || ticketsSelectedCount > 0 || resourcesSelectedCount > 0;

  // TOTAL PRICE
  const cardTotalPrice = cards.reduce(
    (sum, c) => sum + c.price * (c.quantity || 0),
    0
  );
  const resourcesTotal = cart.reduce((sum, r) => sum + r.price * r.quantity, 0);
  const totalPrice = cardTotalPrice + resourcesTotal;

  // REMOVE
  const handleRemoveResource = (index) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRemoveCard = (index) => {
    setCards((prev) => prev.filter((_, i) => i !== index));
  };

  // CONFIRM (vraca nazad)
  const handleConfirm = () => {
    navigation.navigate("SelectTicket", {
      event,
      selectedCards: cards,
      selectedResources: cart,
    });
  };

  // HANDLUJ KUPI (KUPOVINA)
  const handleBuy = async () => {
    setError(null);

    // mora bar nešto da se izabere
    if (!hasAnySelection) {
      setError("Please select at least one ticket or resource to proceed.");
      return;
    }

    setLoading(true);
    try {
      const userData = await AsyncStorage.getItem("user");
      if (!userData) throw new Error("User not found in storage.");
      const user = JSON.parse(userData);
      const userId = user.userId || user._id || user.id;
      const token = user.token;

      if (!userId) throw new Error("Invalid user id.");

      const balanceRaw = user.balance;
      const balance = Number(balanceRaw);

      if (Number.isFinite(balance) && Number(totalPrice) > balance) {
        const msg = `Insufficient balance. You need ${Number(
          totalPrice - balance
        ).toFixed(2)}$ more.`;
        setError(msg);
        setLoading(false);
        return;
      }

      const userTicketSelection = (cards || [])
        .filter((c) => (c.quantity || 0) > 0)
        .map((c) => ({
          ticketTypeId: c.id,
          amountReserved: Number(c.quantity) || 0,
        }));

      const userResourceSelection = (cart || [])
        .filter((r) => (r.quantity || 0) > 0)
        .map((r) => ({
          resourceReservationId: r.reservationId,
          amountReserved: Number(r.quantity) || 0,
        }));

      await axios.post(
        `${API_URL}/User/buy`,
        {
          userId: userId,
          eventId: event.id,
          userTicketSelection,
          userResourceSelection,
        },
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
      );

      let details = `Event: ${event.name}\n`;

      if (userTicketSelection.length > 0) {
        details += "🎫 Tickets:\n";
        details += cards
          .filter((c) => c.quantity > 0)
          .map(
            (c) =>
              `- ${c.type} x${c.quantity} = ${(c.price * c.quantity).toFixed(
                2
              )}$`
          )
          .join("\n");
        details += "\n";
      } else {
        details += "No tickets purchased.\n";
      }

      if (userResourceSelection.length > 0) {
        details += "🔧 Resources:\n";
        details += cart
          .filter((r) => r.quantity > 0)
          .map(
            (r) =>
              `- ${r.resourceType || r.name} x${r.quantity} = ${(
                r.price * r.quantity
              ).toFixed(2)}$`
          )
          .join("\n");
        details += "\n";
      } else {
        details += "No resources purchased.\n";
      }

      pushLocalNotif({
        type: "ticket_purchase",
        message: details,
        eventId: event.id,
        local: true,
      });

      if (typeof fetchNotifications === "function") {
        await fetchNotifications();
      }

      navigation.navigate("TicketSuccess", {
        eventName: event.name,
        eventDate: event.startDate,
        totalPrice,
        purchasedTickets: (cards || [])
          .filter((c) => (c.quantity || 0) > 0)
          .map((c) => ({
            id: c.id,
            type: c.type,
            quantity: Number(c.quantity) || 0,
            price: Number(c.price) || 0,
          })),
        purchasedResources: (cart || [])
          .filter((r) => (r.quantity || 0) > 0)
          .map((r) => ({
            id: r.reservationId,
            name: r.resourceType || r.name,
            quantity: Number(r.quantity) || 0,
            price: Number(r.price) || 0,
          })),
      });
    } catch (err) {
      const res = err?.response;
      const status = res?.status;
      const data = res?.data;

      // server može vratiti plain string ili objekat sa message/error/title
      const serverMessage =
        (typeof data === "string" && data) ||
        data?.message ||
        data?.error ||
        data?.title ||
        "";

      if (!status) {
        // npr. nema neta, CORS, timeout…
        setError(
          serverMessage || err?.message || "Network error. Please try again."
        );
      } else if (status === 401) {
        setError("Your session has expired. Please sign in again.");
      } else if (status === 400) {
        // Back-end vraća:
        //  - "Invalid request data."
        //  - "Kupovina nije uspela. Proverite stanje karata, resursa ili balansa."
        const mapped = /Invalid request data/i.test(serverMessage)
          ? "Invalid request data."
          : /Kupovina nije uspela/i.test(serverMessage)
          ? "Purchase failed. Check ticket/resource availability or your balance."
          : serverMessage || "Bad request.";
        setError(mapped);
      } else if (status === 404) {
        setError(serverMessage || "Not found.");
      } else {
        setError(
          serverMessage || err?.message || "An error occurred while purchasing!"
        );
      }

      // pomogne pri debugu
      console.log("[BUY][ERROR]", status, typeof data, data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 20 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleConfirm}>
            <Ionicons name="arrow-back" size={24} color="#222" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Cart List</Text>
        </View>

        {error && (
          <Text
            style={{ color: "red", fontWeight: "bold", marginVertical: 10 }}
          >
            {error}
          </Text>
        )}

        {/* TICKET LIST - prikazuj samo ako nije besplatan događaj */}
        {!event.isFree && (
          <>
            <Text style={styles.section}>Ticket List</Text>
            {cards.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>
                  There are no selected tickets, go back and select some!
                </Text>
                <TouchableOpacity
                  style={styles.chooseBtn}
                  onPress={() =>
                    navigation.navigate("ChooseCardType", {
                      event,
                      eventId,
                      selectedCards: [],
                      selectedResources: cart,
                      onSelect: (newCards) => setCards(newCards),
                    })
                  }
                >
                  <Text style={styles.chooseBtnText}>Choose Ticket Types</Text>
                </TouchableOpacity>
              </View>
            ) : (
              cards.map((card, index) => (
                <View key={card.id || index} style={styles.card}>
                  <View style={styles.cardContent}>
                    <View style={styles.cardText}>
                      <Text style={styles.cardTitle}>{card.type}</Text>
                      <Text style={styles.cardSubtitle}>
                        Quantity: {card.quantity}
                      </Text>
                      <Text style={styles.cardSubtitle}>
                        Price: {card.price}$
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => handleRemoveCard(index)}
                      style={styles.removeIcon}
                    >
                      <Ionicons
                        name="close-circle-outline"
                        size={26}
                        color="#000"
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </>
        )}

        {/* RESOURCE LIST */}
        <Text style={styles.section}>Resource List</Text>
        {cart.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              There are no selected resources, go back and select some!
            </Text>
            <TouchableOpacity
              style={styles.chooseBtn}
              onPress={() =>
                navigation.navigate("ChooseResources", {
                  event,
                  eventId,
                  selectedCards: cards,
                  selectedResources: cart,
                })
              }
            >
              <Text style={styles.chooseBtnText}>Choose Resources</Text>
            </TouchableOpacity>
          </View>
        ) : (
          cart.map((r, index) => (
            <View key={r.reservationId} style={styles.card}>
              <View style={styles.cardContent}>
                <View style={styles.cardText}>
                  <Text style={styles.cardTitle}>{r.name}</Text>
                  <Text style={styles.cardSubtitle}>{r.subevent}</Text>
                  <Text style={styles.cardSubtitle}>
                    Selected amount: {r.quantity}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => handleRemoveResource(index)}
                  style={styles.removeIcon}
                >
                  <Ionicons
                    name="close-circle-outline"
                    size={26}
                    color="#000"
                  />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        {/* SUMMARY */}
        <View style={{ marginTop: 26, marginHorizontal: 10 }}>
          <Text style={{ fontWeight: "bold", fontSize: 15, marginBottom: 8 }}>
            Order summary:
          </Text>
          {!event.isFree && (
            <View style={styles.summaryRow}>
              <Text>Total ticket price:</Text>
              <Text>{cardTotalPrice}$</Text>
            </View>
          )}
          <View style={styles.summaryRow}>
            <Text>Total resources price:</Text>
            <Text>{resourcesTotal}$</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text>Total:</Text>
            <Text style={{ fontWeight: "bold" }}>{totalPrice}$</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.continueBtn,
            {
              opacity: hasAnySelection ? 1 : 0.4,
              backgroundColor: "#564DFE",
            },
          ]}
          disabled={!hasAnySelection || loading}
          onPress={handleBuy}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Text style={styles.continueText}>BUY</Text>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 16 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 45,
    marginBottom: 14,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "bold",
    marginLeft: 10,
    color: "#222",
  },
  section: {
    fontSize: 16,
    color: "#888",
    fontWeight: "bold",
    marginBottom: 20,
    paddingTop: 16,
  },
  card: {
    backgroundColor: "#f5f7fc",
    borderWidth: 2,
    borderColor: "#e0e5ee",
    borderRadius: 14,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07,
    shadowRadius: 4,
    elevation: 1,
  },
  cardContent: { flexDirection: "row", alignItems: "center", padding: 14 },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: "bold", color: "#111" },
  cardSubtitle: { fontSize: 13, color: "#555" },
  removeIcon: { marginLeft: 10 },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  footer: { padding: 16, backgroundColor: "#fff", marginBottom: 36 },
  continueBtn: {
    flexDirection: "row",
    backgroundColor: "#564DFE",
    paddingVertical: 14,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 24,
    paddingHorizontal: 32,
  },
  continueText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
    letterSpacing: 1.1,
    marginRight: 8,
  },
  emptyText: {
    textAlign: "center",
    fontSize: 14,
    color: "#888",
    marginTop: 10,
    paddingHorizontal: 30,
  },
  emptyBox: { alignItems: "center", paddingHorizontal: 20, marginBottom: 14 },
  chooseBtn: {
    marginTop: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: "#564DFE",
    borderRadius: 8,
  },
  chooseBtnText: { color: "#fff", fontWeight: "600" },
});
