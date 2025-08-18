import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { API_URL } from "@env";
const { width } = Dimensions.get("window");

export default function TicketSuccess() {
  const navigation = useNavigation();
  const route = useRoute();
  // Podaci iz params
  const { eventName, eventDate, totalPrice } = route.params || {};

  return (
    <View style={styles.container}>
      <View style={styles.circleOuter}>
        <View style={styles.circleMid}>
          <View style={styles.circleInner}>
            <Ionicons name="checkmark" size={68} color="#fff" />
          </View>
        </View>
      </View>

      <Text style={styles.congratsText}>CONGRATULATIONS!</Text>
      <Text style={styles.infoText}>You have bought new ticket!</Text>

      {/* Ticket Details Card */}
      <View style={styles.ticketDetailsWrapper}>
        <Text style={styles.ticketDetailsTitle}>
          TICKET DETAILS (CARD TYPE)
        </Text>
        <View style={styles.ticketCard}>
          <View style={styles.ticketIconWrapper}>
            <Ionicons name="time-outline" size={38} color="#355078" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.detailItem}>
              <Text style={styles.detailLabel}>DATE:</Text>{" "}
              {eventDate || "22.07.2025."}
            </Text>
            <Text style={styles.detailItem}>
              <Text style={styles.detailLabel}>EVENT NAME:</Text>{" "}
              {eventName || "Summer Festival"}
            </Text>
            <Text style={styles.detailItem}>
              <Text style={styles.detailLabel}>RESOURCES:</Text> None
            </Text>
            <Text style={styles.detailItem}>
              <Text style={styles.detailLabel}>PRICE:</Text> ${totalPrice ?? 25}
            </Text>
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={styles.homeBtn}
        onPress={() => navigation.navigate("Home")}
        activeOpacity={0.87}
      >
        <Text style={styles.homeBtnText}>RETURN TO HOME</Text>
        <Ionicons
          name="arrow-forward"
          size={23}
          color="#fff"
          style={{ marginLeft: 9 }}
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    paddingTop: 62,
    paddingHorizontal: 16,
    justifyContent: "flex-start",
  },
  circleOuter: {
    width: 172,
    height: 172,
    borderRadius: 86,
    backgroundColor: "#17334C",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 35,
    marginTop: 55,
  },
  circleMid: {
    width: 132,
    height: 132,
    borderRadius: 66,
    backgroundColor: "#E3ECFA",
    alignItems: "center",
    justifyContent: "center",
  },
  circleInner: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: "#536FFF",
    alignItems: "center",
    justifyContent: "center",
  },
  congratsText: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#1d2126",
    textAlign: "center",
    marginTop: 13,
  },
  infoText: {
    fontSize: 16.5,
    color: "#222",
    textAlign: "center",
    marginBottom: 27,
    marginTop: 7,
  },
  ticketDetailsWrapper: {
    width: "100%",
    alignItems: "center",
    marginBottom: 36,
  },
  ticketDetailsTitle: {
    fontSize: 15,
    color: "#4b4f57",
    fontWeight: "bold",
    marginBottom: 8,
    letterSpacing: 0.3,
  },
  ticketCard: {
    width: width * 0.86,
    backgroundColor: "#f0f7ff",
    borderRadius: 19,
    padding: 20,
    flexDirection: "row",
    alignItems: "flex-start",
    shadowColor: "#7898e1",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 9,
    elevation: 5,
  },
  ticketIconWrapper: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#c2e1fa",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  detailItem: {
    fontSize: 16,
    marginBottom: 5,
    color: "#252a32",
  },
  detailLabel: {
    fontWeight: "bold",
    color: "#4566ff",
  },
  homeBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#4566ff",
    borderRadius: 13,
    paddingVertical: 16,
    paddingHorizontal: 52,
    marginTop: 8,
    shadowColor: "#4566ff",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 7,
    elevation: 2,
  },
  homeBtnText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    letterSpacing: 0.4,
  },
});
