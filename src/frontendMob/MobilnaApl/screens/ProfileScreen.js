import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";

const API_BASE = "http://192.168.2.107:7155/api/User";

export default function ProfileScreen() {
  const navigation = useNavigation();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        // 1. Učitaj user podatke iz AsyncStorage
        const userJson = await AsyncStorage.getItem("user");
        if (!userJson) return setLoading(false); // nije prijavljen

        const userObj = JSON.parse(userJson);
        // 2. Povuci detalje iz backenda
        const res = await axios.get(`${API_BASE}/${userObj.userId}`);
        setUser(res.data);
      } catch (err) {
        console.log("Greška pri učitavanju korisnika:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, []);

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

  // User fallback
  if (!user) {
    return (
      <View
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <Text style={{ fontSize: 20, color: "#999" }}>
          Nema korisničkih podataka.
        </Text>
      </View>
    );
  }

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
        <Ionicons name="person-circle" size={50} color="#564DFE" />
        <View style={{ marginLeft: 12 }}>
          <Text style={styles.infoRow}>
            <Text style={styles.infoLabel}>Full name: </Text>
            <Text style={styles.infoText}>
              {user.name} {user.surname}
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
          onPress={() =>
            navigation.navigate("DepositMoney", {
              balance: user.balance,
            })
          }
          style={styles.depositBtn}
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

      {/* ------- My Tickets ------- */}
      <Text style={styles.sectionTitle}>My tickets</Text>
      <View style={{ marginBottom: 10 }}>
        {!user.userTicket || user.userTicket.length === 0 ? (
          <Text style={styles.noTicketsText}>Nema trenutnih karata.</Text>
        ) : (
          user.userTicket.map((ticket) => (
            <View style={styles.ticketCard} key={ticket.id}>
              <Ionicons
                name="ticket-outline"
                size={40}
                color="#3742fa"
                style={styles.ticketIcon}
              />
              <View style={{ marginLeft: 12 }}>
                <Text style={styles.ticketDate}>{ticket.date}</Text>
                <Text style={styles.ticketName}>{ticket.eventName}</Text>
              </View>
            </View>
          ))
        )}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fafbfe",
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
    borderRadius: 14,
    padding: 15,
    shadowColor: "#ddd",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 7,
    elevation: 2,
    marginBottom: 12,
  },
  infoRow: {
    marginBottom: 2,
  },
  infoLabel: {
    fontWeight: "bold",
    color: "#232323",
    fontSize: 13,
  },
  infoText: {
    fontWeight: "400",
    color: "#6C6C6C",
    fontSize: 13,
  },
  balanceCard: {
    backgroundColor: "#564DFE",
    borderRadius: 17,
    padding: 25,
    alignItems: "center",
    marginVertical: 8,
    marginBottom: 16,
  },
  balanceLabel: {
    color: "#d9d5f9",
    fontSize: 15,
    marginBottom: 7,
    fontWeight: "400",
    letterSpacing: 1,
  },
  balanceValue: {
    color: "#fff",
    fontSize: 34,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  balanceCents: {
    fontSize: 19,
    fontWeight: "400",
    color: "#d9d5f9",
  },
  balanceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 15,
    marginBottom: 7,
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
  // ----------- TICKETS ----------
  noTicketsText: {
    color: "#999",
    fontSize: 15,
    marginLeft: 7,
    marginTop: 4,
    marginBottom: 20,
  },
  ticketCard: {
    backgroundColor: "#f1f3fa",
    borderRadius: 13,
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    marginBottom: 11,
    shadowColor: "#ddd",
    shadowOpacity: 0.09,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 5,
    elevation: 1,
  },
  ticketIcon: {
    marginRight: 6,
  },
  ticketDate: {
    color: "#3742fa",
    fontWeight: "bold",
    fontSize: 12,
    marginBottom: 2,
  },
  ticketName: {
    color: "#222",
    fontSize: 16,
    fontWeight: "600",
  },
});
