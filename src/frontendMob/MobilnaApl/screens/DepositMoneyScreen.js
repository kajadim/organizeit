import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";

export default function DepositMoneyScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { balance = 0 } = route.params || {};

  const [amount, setAmount] = useState("");
  const [currentBalance, setCurrentBalance] = useState(balance);

  const handleDeposit = () => {
    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      Alert.alert("Invalid amount", "Please enter a valid positive number.");
      return;
    }

    const newBalance = currentBalance + numericAmount;
    setCurrentBalance(newBalance);

    Alert.alert("Success", `New balance: $${newBalance.toFixed(2)}`);
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color="#222" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Deposit Money</Text>
      </View>

      {/* Current Balance */}
      <Text style={styles.balanceText}>
        Current balance: ${currentBalance.toFixed(2)}
      </Text>

      {/* Input */}
      <TextInput
        style={styles.input}
        placeholder="Enter amount"
        keyboardType="numeric"
        value={amount}
        onChangeText={setAmount}
      />

      {/* Button */}
      <TouchableOpacity style={styles.depositBtn} onPress={handleDeposit}>
        <Text style={styles.depositText}>Deposit</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fafbfe",
    padding: 20,
    paddingTop: 50,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 30,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginLeft: 12,
    color: "#222",
  },
  balanceText: {
    fontSize: 18,
    color: "#333",
    marginBottom: 20,
  },
  input: {
    backgroundColor: "#fff",
    borderColor: "#ccc",
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    marginBottom: 20,
  },
  depositBtn: {
    backgroundColor: "#564DFE",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  depositText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});
