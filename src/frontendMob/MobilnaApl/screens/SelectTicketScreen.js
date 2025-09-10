import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  Linking,
} from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { API_URL } from "@env";
//import Constants from "expo-constants";
//const { API_URL } = Constants.expoConfig.extra;

import MapLeafletWeb from "./MapLeafletWeb";

export default function BuyTicketScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { event, selectedCards = [], selectedResources = [] } = route.params;
  const [userBalance, setUserBalance] = useState(null);
  const [cards, setCards] = useState(selectedCards || []);
  const [resources, setResources] = useState(selectedResources || []);
  const [error, setError] = useState(null);

  // Izračunavanje cena
  const cardTotalPrice = cards.reduce(
    (sum, c) => sum + c.price * (c.quantity || 0),
    0
  );
  const cardsText = cards
    .filter((c) => c.quantity > 0)
    .map((c) => `${c.type} x${c.quantity}`)
    .join(", ");
  const resourcesTotal = resources.reduce(
    (sum, r) => sum + r.price * r.quantity,
    0
  );
  const totalPrice = cardTotalPrice + resourcesTotal;

  const openInMaps = () => {
    if (!event?.latitude || !event?.longitude) return;
    const label = encodeURIComponent(event.location || "Event Location");
    const url =
      Platform.OS === "ios"
        ? `http://maps.apple.com/?ll=${event.latitude},${event.longitude}&q=${label}`
        : `https://www.google.com/maps/search/?api=1&query=${event.latitude},${event.longitude}(${label})`;
    Linking.openURL(url);
  };

  useEffect(() => {
    const fetchBalance = async () => {
      try {
        const userData = await AsyncStorage.getItem("user");
        if (userData) {
          const user = JSON.parse(userData);
          const userId = user.userId || user._id || user.id;
          const res = await axios.get(`${API_URL}/User/${userId}`);
          setUserBalance(res.data.balance);
        }
      } catch (err) {
        setUserBalance(55); // fallback
      }
    };
    fetchBalance();
  }, []);

  return (
    <ScrollView style={styles.container}>
      {/* MAPA SA MARKEROM (Leaflet preko WebView) */}
      <View style={{ position: "relative" }}>
        <TouchableOpacity
          style={styles.mapContainer}
          onPress={openInMaps}
          activeOpacity={0.88}
        >
          {event?.latitude && event?.longitude ? (
            <MapLeafletWeb
              latitude={event.latitude}
              longitude={event.longitude}
              zoneRadius={event.zoneRadius}
              name={event.name}
              location={event.location}
            />
          ) : (
            <View
              style={[
                styles.fallbackMap,
                {
                  justifyContent: "center",
                  alignItems: "center",
                  backgroundColor: "#ececec",
                },
              ]}
            >
              <Text>Map unavailable</Text>
            </View>
          )}

          {/* Overlay na mapi */}
          <View style={styles.mapOverlayText}>
            <Feather name="map-pin" size={20} color="#fff" />
            <Text style={{ color: "#fff", marginLeft: 6, fontWeight: "bold" }}>
              Open in Maps
            </Text>
          </View>
        </TouchableOpacity>

        {/* HEADER OVERLAY */}
        <View style={styles.headerOverlay}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => {
              const id = event?.id ?? event?._id;
              const fromScreen = route.params?.fromScreen;

              if (navigation.canGoBack()) {
                navigation.goBack();
                return;
              }

              if (fromScreen) {
                navigation.replace(fromScreen, id ? { id, event } : { event });
                return;
              }

              if (id) {
                navigation.replace("EventDetails", { id });
                return;
              }
              navigation.reset({ index: 0, routes: [{ name: "Home" }] });
            }}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.overlayTitle}>Select Ticket</Text>
        </View>
      </View>

      {/* ERROR MESSAGE */}
      {error && (
        <Text
          style={{
            color: "red",
            marginTop: 12,
            marginLeft: 20,
            marginRight: 20,
            fontWeight: "bold",
          }}
        >
          {error}
        </Text>
      )}

      {/* NASLOV */}
      <Text style={styles.title}>
        {event.name}/ {event.location}
      </Text>

      {/* CARD TYPE */}
      {!event.isFree && (
        <>
          <Text style={styles.sectionLabel}>Type</Text>
          <TouchableOpacity
            style={styles.optionCard}
            onPress={() =>
              navigation.navigate("ChooseCardType", {
                eventId: event.id,
                selectedCards: cards,
                selectedResources: resources,
                event,
                fromScreen: route.params?.fromScreen,
                onSelect: ({ selectedCards, selectedResources }) => {
                  if (Array.isArray(selectedCards)) setCards(selectedCards);
                  if (Array.isArray(selectedResources))
                    setResources(selectedResources);
                },
              })
            }
          >
            <Ionicons
              name="card-outline"
              size={24}
              color="#564DFE"
              style={styles.icon}
            />
            <Text style={styles.optionText}>
              {cardsText !== "" ? cardsText : "Choose card type"}
            </Text>
            <Ionicons name="chevron-forward" size={20} color="#564DFE" />
          </TouchableOpacity>
        </>
      )}

      {/* RESOURCES */}
      <Text style={styles.sectionLabel}>Resources</Text>
      <TouchableOpacity
        style={styles.optionCard}
        onPress={() =>
          navigation.navigate("ChooseResources", {
            event,
            eventId: event.id,
            selectedResources: resources,
            selectedCards: cards,
            fromScreen: route.params?.fromScreen,
            onSelect: ({ selectedResources, selectedCards }) => {
              if (Array.isArray(selectedResources))
                setResources(selectedResources);
              if (Array.isArray(selectedCards)) setCards(selectedCards);
            },
          })
        }
      >
        <Ionicons
          name="apps-outline"
          size={24}
          color="#564DFE"
          style={styles.icon}
        />
        <Text style={styles.optionText}>
          {resources.length > 0
            ? `${resources.length} selected`
            : "Choose resources for the event"}
        </Text>
        <Ionicons name="chevron-forward" size={20} color="#564DFE" />
      </TouchableOpacity>

      {/* TOTAL PRICE */}
      <View style={styles.summaryBox}>
        <Text style={styles.summaryLabel}>Summary</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>Total balance:</Text>
          <Text style={styles.summaryText}>
            {userBalance !== null
              ? userBalance.toLocaleString() + "$"
              : "Loading..."}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>Resources price:</Text>
          <Text style={styles.summaryText}>{resourcesTotal}$</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>Ticket price:</Text>
          <Text style={styles.summaryText}>{cardTotalPrice}$</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>New balance:</Text>
          <Text style={styles.summaryText}>
            {userBalance !== null
              ? (userBalance - totalPrice).toLocaleString() + "$"
              : "Loading..."}
          </Text>
        </View>
      </View>

      {/* GO TO CART BUTTON */}
      <TouchableOpacity
        style={styles.buyButton}
        onPress={() => {
          navigation.navigate("GoToCart", {
            event,
            selectedCards: cards,
            selectedResources: resources,
            onUpdate: ({ cards: nextCards, resources: nextResources }) => {
              setCards(nextCards);
              setResources(nextResources);
            },
          });
        }}
      >
        <Text style={styles.buyText}>GO TO CART</Text>
        <Ionicons
          name="arrow-forward"
          size={20}
          color="#fff"
          style={{ marginLeft: 10 }}
        />
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },

  mapContainer: {
    width: "100%",
    aspectRatio: 16 / 9,
    overflow: "hidden",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    backgroundColor: "#e7e8ec",
    justifyContent: "flex-end",
    marginBottom: 5,
  },

  fallbackMap: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },

  mapOverlayText: {
    position: "absolute",
    bottom: 12,
    left: 16,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(60,60,60,0.58)",
    borderRadius: 14,
    paddingVertical: "2.5%",
    paddingHorizontal: "5%",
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
    color: "#fff",
    fontWeight: "bold",
    fontSize: 21,
    textShadowColor: "rgba(0,0,0,0.2)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
    letterSpacing: 0.3,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginVertical: 20,
    color: "#222",
    paddingHorizontal: 20,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#666",
    marginTop: 5,
    paddingHorizontal: 20,
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F6FA",
    borderRadius: 14,
    padding: 14,
    marginTop: 10,
    marginHorizontal: 20,
  },
  icon: { marginRight: 12 },
  optionText: { flex: 1, fontSize: 15, color: "#333" },
  summaryBox: {
    borderTopWidth: 1,
    borderTopColor: "#ddd",
    paddingTop: 20,
    marginTop: 20,
    paddingLeft: 20,
    paddingRight: 20,
  },
  summaryLabel: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 12,
    color: "#333",
  },
  summaryText: {
    fontWeight: "bold",
    fontSize: 14,
    marginBottom: 4,
    color: "#333",
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  buyButton: {
    flexDirection: "row",
    backgroundColor: "#564DFE",
    paddingVertical: 16,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 20,
    marginBottom: 14,
    marginTop: 20,
  },
  buyText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
});
