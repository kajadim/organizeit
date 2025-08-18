import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { API_URL } from "@env";

const API_BASE = `${API_URL}/User`;
const API_EVENTS = `${API_URL}/Events`;

function formatDate(dateStr) {
  // npr. "2021-10-17T00:00:00" -> "17TH OCT 2021"
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (isNaN(date)) return "";
  // Ručno stavljamo TH, može i dinamički
  const day = date.getDate();
  let suffix = "TH";
  if (day === 1 || day === 21 || day === 31) suffix = "ST";
  else if (day === 2 || day === 22) suffix = "ND";
  else if (day === 3 || day === 23) suffix = "RD";
  return `${day}${suffix} ${date
    .toLocaleString("en", { month: "short" })
    .toUpperCase()} ${date.getFullYear()}`;
}

export default function ProfileScreen() {
  const navigation = useNavigation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [myEvents, setMyEvents] = useState([]);
  const [showDeposit, setShowDeposit] = useState(false);
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchUserAndEvents = async () => {
      try {
        const userJson = await AsyncStorage.getItem("user");
        if (!userJson) return setLoading(false);
        const userObj = JSON.parse(userJson);
        const res = await axios.get(`${API_BASE}/${userObj.userId}`);
        setUser(res.data);

        let allEventIds = new Set();
        if (res.data.userTicket) {
          res.data.userTicket.forEach((ticket) => {
            if (ticket.eventId) allEventIds.add(ticket.eventId);
          });
        }
        // Dodaj još resurse ako treba!
        const detailedEvents = await Promise.all(
          Array.from(allEventIds).map(async (eventId) => {
            try {
              const evRes = await axios.get(`${API_EVENTS}/${eventId}`);
              return evRes.data;
            } catch {
              return null;
            }
          })
        );
        setMyEvents(detailedEvents.filter((e) => e));
      } catch (err) {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    fetchUserAndEvents();
  }, []);

  const onEventPress = (event) => {
    navigation.navigate("MyEvent", { id: event.id });
  };

  if (loading) {
    return (
      <View
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" color="#564DFE" />
      </View>
    );
  }

  if (!user) {
    return (
      <View
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <Text style={{ fontSize: 20, color: "#999" }}>No user data found.</Text>
      </View>
    );
  }

  const handleConfirmDeposit = async () => {
    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      Alert.alert("Invalid amount", "Please enter a valid positive number.");
      return;
    }

    try {
      setSubmitting(true);
      const userJson = await AsyncStorage.getItem("user");
      const parsed = JSON.parse(userJson);
      const userId = parsed?.userId;

      const res = await axios.post(`${API_BASE}/deposit`, {
        userId,
        amount: numericAmount,
      });

      const newBalance = res.data?.balance;
      if (typeof newBalance === "number") {
        setUser((prev) => ({ ...prev, balance: newBalance }));
      } else {
        const updatedUser = await axios.get(`${API_BASE}/${userId}`);
        setUser(updatedUser.data);
      }

      setShowDeposit(false);
      setAmount("");
      Alert.alert("Success", "Money successfully deposited.");
    } catch (e) {
      console.log(e?.response?.data || e.message);
      Alert.alert("Error", "Deposit failed, please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.navigate("Home")}>
          <Ionicons
            name="arrow-back"
            size={22}
            color="#222"
            style={{ marginRight: 9 }}
          />
        </TouchableOpacity>
        <Text style={styles.headerText}>My Profile</Text>
      </View>
      {/* About User */}
      <Text style={styles.sectionTitle}>About user</Text>
      <View style={styles.userBox}>
        <Ionicons name="person-circle" size={50} color="#6366f1" />
        <View style={{ marginLeft: 12 }}>
          <Text style={styles.infoRow}>
            <Text style={styles.infoLabel}>Full name: </Text>
            <Text style={styles.infoText}>
              {user.surname && user.surname !== "-"
                ? `${user.name} ${user.surname}`
                : user.name}
            </Text>
          </Text>
          <Text style={styles.infoRow}>
            <Text style={styles.infoLabel}>E-mail: </Text>
            <Text style={styles.infoText}>{user.email}</Text>
          </Text>
        </View>
      </View>
      {/* Balance */}
      <View style={styles.balanceHeader}>
        <Text style={styles.sectionTitle}>My balance</Text>
        <TouchableOpacity
          style={styles.depositBtn}
          onPress={() => setShowDeposit(true)}
        >
          <Text style={styles.depositText}>Deposit Money</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Main balance</Text>
        <Text style={styles.balanceValue}>
          $
          {Number(user.balance).toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </Text>
      </View>

      {/* My Events */}
      <Text style={styles.sectionTitle}>My events</Text>
      <View style={{ marginBottom: 10 }}>
        {myEvents.length === 0 ? (
          <Text style={styles.noTicketsText}>No events found.</Text>
        ) : (
          myEvents.map((event, idx) => (
            <TouchableOpacity
              key={event.id || idx}
              style={styles.eventCard}
              activeOpacity={0.87}
              onPress={() => onEventPress(event)}
            >
              <Image
                source={require("../assets/logo.png")}
                style={styles.eventLogo}
              />
              <View style={{ marginLeft: 15 }}>
                <Text style={styles.eventDate}>
                  {formatDate(event.startDate)}
                </Text>
                <Text style={styles.eventName}>{event.name}</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>
      <Modal
        transparent
        visible={showDeposit}
        animationType="fade"
        onRequestClose={() => setShowDeposit(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => !submitting && setShowDeposit(false)}
        >
          <View />
        </Pressable>

        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Deposit money</Text>

          <Text style={styles.amountLabel}>Insert amount:</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
              editable={!submitting}
            />
            <Text style={styles.currency}>$</Text>
          </View>

          <TouchableOpacity
            style={[styles.confirmBtn, submitting && { opacity: 0.6 }]}
            onPress={handleConfirmDeposit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.confirmText}>Confirm</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={() => !submitting && setShowDeposit(false)}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8faff",
    paddingTop: 22,
    paddingHorizontal: 16,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    marginTop: 55,
  },
  headerText: {
    fontSize: 20,
    fontWeight: "500",
    color: "#181A20",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 15,
    marginBottom: 7,
    color: "#191B1E",
  },
  userBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 17,
    padding: 15,
    shadowColor: "#ddd",
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 18,
  },
  infoRow: { marginBottom: 2 },
  infoLabel: {
    fontWeight: "bold",
    color: "#232323",
    fontSize: 14,
  },
  infoText: {
    fontWeight: "400",
    color: "#6C6C6C",
    fontSize: 14,
    fontSize: 13,
  },
  balanceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 15,
    marginBottom: 7,
  },
  balanceCard: {
    backgroundColor: "#6366f1",
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    marginVertical: 8,
    marginBottom: 16,
  },
  balanceLabel: {
    color: "#e0e7ff",
    fontSize: 17,
    marginBottom: 7,
    fontWeight: "500",
    letterSpacing: 1,
  },
  balanceValue: {
    color: "#fff",
    fontSize: 36,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  balanceCents: {
    fontSize: 19,
    fontWeight: "400",
    color: "#d9d5f9",
  },
  // ----------- EVENTS ----------
  noTicketsText: {
    color: "#999",
    fontSize: 15,
    marginLeft: 7,
    marginTop: 4,
    marginBottom: 20,
  },
  eventCard: {
    backgroundColor: "#e5edfa",
    borderRadius: 18,
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    marginBottom: 13,
    shadowColor: "#ddd",
    shadowOpacity: 0.11,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 5,
    elevation: 1,
  },
  eventLogo: {
    width: 52,
    height: 52,
    borderRadius: 52,
    backgroundColor: "#fff",
    borderWidth: 2,
    borderColor: "#b7c3e2",
  },
  eventDate: {
    color: "#4d1cffff",
    fontWeight: "bold",
    fontSize: 13,
    marginBottom: 2,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  eventName: {
    color: "#222",
    fontSize: 16,
    fontWeight: "600",
  },
  depositBtn: {
    backgroundColor: "#564DFE",
    paddingVertical: 6,
    marginTop: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  depositText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "bold",
  },
  modalOverlay: {
    backgroundColor: "rgba(0,0,0,0.25)",
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalCard: {
    position: "absolute",
    left: 20,
    right: 20,
    top: "25%",
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 18,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 14,
    color: "#222",
    textAlign: "center",
  },
  amountLabel: {
    fontSize: 16,
    color: "#222",
    marginBottom: 10,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f1f2f7",
    borderRadius: 12,
    paddingHorizontal: 14,
    marginBottom: 18,
    height: 48,
  },
  input: {
    flex: 1,
    fontSize: 16,
  },
  currency: {
    fontSize: 16,
    fontWeight: "600",
    color: "#777",
  },
  confirmBtn: {
    backgroundColor: "#564DFE",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  confirmText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  cancelBtn: {
    marginTop: 10,
    alignItems: "center",
  },
  cancelText: {
    color: "#444",
    fontWeight: "600",
  },
});
