import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";

export default function ResourceCartScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { event, selectedResources = [], selectedCards } = route.params;

  const [cart, setCart] = useState([...selectedResources]);

  const handleRemove = (reservationId) => {
    setCart((prev) =>
      prev.filter((item) => item.reservationId !== reservationId)
    );
  };

  const handleConfirm = () => {
    navigation.navigate("SelectTicket", {
      event,
      selectedResources: cart,
      selectedCard: selectedCards,
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 20 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#222" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Cart List</Text>
        </View>

        <Text style={styles.section}>Resource List</Text>

        {cart.length === 0 ? (
          <Text style={styles.emptyText}>
            There are no selected resources, go back and select some!
          </Text>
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
                  onPress={() => handleRemove(r.reservationId)}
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

        <Text style={styles.section}>Ticket List</Text>
        {/*Trenutno dok se ne odradi i sa kartama isto */}
        <Text style={styles.emptyText}>
          There are no selected tickets, go back and select some!
        </Text>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.continueBtn, { opacity: cart.length === 0 ? 0.4 : 1 }]}
          disabled={cart.length === 0}
          onPress={handleConfirm}
        >
          <Text style={styles.continueText}>CONTINUE</Text>
          <Ionicons name="arrow-forward" size={18} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    padding: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 45,
    //paddingHorizontal: 16,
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
    //marginLeft: 18,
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
  cardContent: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
  },
  cardText: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#111",
  },
  cardSubtitle: {
    fontSize: 13,
    color: "#555",
  },
  removeIcon: {
    marginLeft: 10,
  },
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
  footer: {
    padding: 16,
    backgroundColor: "#fff",
    marginBottom: 16,
  },
  emptyText: {
    textAlign: "center",
    fontSize: 14,
    color: "#888",
    marginTop: 10,
    paddingHorizontal: 30,
  },
});
