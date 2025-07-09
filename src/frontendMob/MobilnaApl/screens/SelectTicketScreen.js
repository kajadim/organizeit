import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  Platform,
  Linking,
} from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";

const MAP_HEIGHT = 250;

export default function BuyTicketScreen() {
  const navigation = useNavigation();
  const route = useRoute();

  const {
    eventId,
    eventName,
    eventDate,
    eventLocation,
    eventPrice,
    selectedCard,
    selectedResources = [],
  } = route.params;

  const [card, setCard] = useState(selectedCard || null);
  const [resources, setResources] = useState(selectedResources);
  const [coords, setCoords] = useState(null);
  const [loadingMap, setLoadingMap] = useState(true);

  useEffect(() => {
    const fetchCoords = async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            eventLocation
          )}`,
          {
            headers: {
              "User-Agent": "MyReactNativeApp/1.0 (your@email.com)",
            },
          }
        );

        const data = await res.json();
        if (data && data.length > 0) {
          setCoords({
            latitude: parseFloat(data[0].lat),
            longitude: parseFloat(data[0].lon),
          });
        }
      } catch (err) {
        console.log("Geocoding failed:", err);
      } finally {
        setLoadingMap(false);
      }
    };

    fetchCoords();
  }, [eventLocation]);

  const cardPrice = card?.price || 0;
  const resourcesTotal = resources.reduce(
    (sum, r) => sum + r.price * r.quantity,
    0
  );
  const totalPrice = cardPrice + resourcesTotal;

  const openInMaps = () => {
    if (!coords) return;
    const { latitude, longitude } = coords;
    const label = encodeURIComponent(eventLocation || "Event Location");
    const url =
      Platform.OS === "ios"
        ? `http://maps.apple.com/?ll=${latitude},${longitude}&q=${label}`
        : `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}(${label})`;

    Linking.openURL(url);
  };

  const handleBuy = () => {
    navigation.navigate("TicketSuccess", {
      eventName,
      totalPrice,
    });
  };

  return (
    <ScrollView style={styles.container}>
      {/* MAPA SA OVERLAY BACK & TITLE */}
      <View style={{ position: "relative" }}>
        <TouchableOpacity
          style={styles.mapContainer}
          onPress={openInMaps}
          activeOpacity={0.88}
        >
          {loadingMap ? (
            <ActivityIndicator
              color="#564DFE"
              style={{ marginTop: MAP_HEIGHT / 2 - 10 }}
            />
          ) : coords ? (
            <Image
              source={{
                uri: `https://static-maps.yandex.ru/1.x/?lang=en-US&ll=${coords.longitude},${coords.latitude}&z=14&l=map&size=500,320&pt=${coords.longitude},${coords.latitude},pm2rdm`,
              }}
              style={styles.map}
              resizeMode="cover"
            />
          ) : (
            <View
              style={[
                styles.map,
                { justifyContent: "center", alignItems: "center" },
              ]}
            >
              <Text>Map unavailable</Text>
            </View>
          )}

          {coords && (
            <View style={styles.mapOverlayText}>
              <Feather name="map-pin" size={20} color="#fff" />
              <Text
                style={{ color: "#fff", marginLeft: 6, fontWeight: "bold" }}
              >
                Open in Maps
              </Text>
            </View>
          )}
        </TouchableOpacity>

        <View style={styles.headerOverlay}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.overlayTitle}>Select Ticket</Text>
        </View>
      </View>

      {/* NASLOV */}
      <Text style={styles.title}>
        Event {eventDate}
        {"\n"}
        {eventLocation}
      </Text>

      {/* CARD TYPE */}
      <Text style={styles.sectionLabel}>Type</Text>
      <TouchableOpacity
        style={styles.optionCard}
        /*onPress={() =>
          navigation.replace("ChooseCardType", {
            eventId,
            eventName,
            eventDate,
            eventLocation,
            selectedCard: card,
          })
        }*/
      >
        <Ionicons
          name="card-outline"
          size={24}
          color="#564DFE"
          style={styles.icon}
        />
        <Text style={styles.optionText}>
          {card ? `${card.type} - $${card.price}` : "Choose card type"}
        </Text>
        <Ionicons name="chevron-forward" size={20} color="#564DFE" />
      </TouchableOpacity>

      {/* RESOURCES */}
      <Text style={styles.sectionLabel}>Resources</Text>
      <TouchableOpacity
        style={styles.optionCard}
        onPress={() =>
          navigation.navigate("ChooseResources", {
            eventId,
            selectedResources: resources,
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
      <Text style={styles.priceText}>Total price: ${totalPrice}</Text>

      {/* BUY BUTTON */}
      <TouchableOpacity style={styles.buyButton} onPress={handleBuy}>
        <Text style={styles.buyText}>BUY</Text>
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
    height: MAP_HEIGHT,
    overflow: "hidden",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    backgroundColor: "#e7e8ec",
    justifyContent: "flex-end",
  },
  map: { width: "100%", height: MAP_HEIGHT },
  mapOverlayText: {
    position: "absolute",
    bottom: 12,
    left: 16,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(60,60,60,0.58)",
    borderRadius: 14,
    paddingVertical: 7,
    paddingHorizontal: 17,
  },
  headerOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 50,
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
    marginTop: 20,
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
  priceText: {
    textAlign: "center",
    fontSize: 18,
    fontWeight: "bold",
    marginVertical: 30,
    color: "#000",
  },
  buyButton: {
    flexDirection: "row",
    backgroundColor: "#564DFE",
    paddingVertical: 16,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 20,
    marginBottom: 40,
  },
  buyText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
});
