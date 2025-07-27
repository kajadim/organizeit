import React, { useEffect } from "react";
import { View, Text, FlatList, StyleSheet, TouchableOpacity } from "react-native";
import { useNotification } from "../contexts/NotificationContext";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import {API_URL} from '@env';
//Notifikacije
export default function NotificationScreen() {
  const { notifications, markAllAsRead } = useNotification();
  const navigation = useNavigation();

  useEffect(() => {
    markAllAsRead();
  }, []);

  return (
    <View style={{ flex: 1, padding: 10, marginTop: 50 }}>
      
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 18 }}>
        <TouchableOpacity onPress={() => navigation.navigate("Home")}>
          <Ionicons name="arrow-back" size={32} color="#222" style={{ marginRight: 10 }} />
        </TouchableOpacity>
        <Text style={{ fontWeight: "bold", fontSize: 32, marginLeft: 4 }}>
          Notification
        </Text>
      </View>
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.notifCard}>
            <Ionicons name="person-circle-outline" size={72} color="#4566ff" style={{ marginRight: 16 }} />
            <Text style={styles.notifText}>{item.msg}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  notifCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#e6efff",
    borderRadius: 14,
    marginVertical: 6,
    padding: 12,
    shadowColor: "#7898e1",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
    marginTop: 15
  },
  notifText: {
    fontSize: 15,
    color: "#252a32",
    flex: 1,
    marginTop: 1
  },
});
