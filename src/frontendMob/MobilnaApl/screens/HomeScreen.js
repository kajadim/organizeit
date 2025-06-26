import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";

const HomeScreen = () => {
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Ionicons name="menu" size={28} color="#fff" />
        <View style={styles.rightHeader}>
          <Feather name="bell" size={24} color="#fff" style={{ marginRight: 16 }} />
          <Feather name="filter" size={24} color="#fff" />
        </View>
      </View>

      {/* Search and Filters */}
      <View style={styles.searchBar}>
        <Feather name="search" size={20} color="#fff" />
        <Text style={styles.searchText}>Search...</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity style={[styles.tab, { backgroundColor: "#F44E4E" }]}>
          <Text style={styles.tabText}>Type 1</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, { backgroundColor: "#F79034" }]}>
          <Text style={styles.tabText}>Type 2</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, { backgroundColor: "#3DD598" }]}>
          <Text style={styles.tabText}>Type 3</Text>
        </TouchableOpacity>
      </View>

      {/* Events List */}
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {[1, 2, 3, 4, 5].map((item) => (
          <View key={item} style={styles.eventCard}>
            <Image source={require("../assets/logo.png")} style={styles.eventIcon} />
            <View>
              <Text style={styles.eventDate}>17TH OCT 2021</Text>
              <Text style={styles.eventTitle}>Event {item}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  header: {
    backgroundColor: "#4B3DFE",
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  rightHeader: {
    flexDirection: "row",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#4B3DFE",
    padding: 10,
    paddingLeft: 20,
  },
  searchText: {
    color: "#fff",
    marginLeft: 10,
  },
  tabs: {
    flexDirection: "row",
    justifyContent: "space-around",
    padding: 10,
    marginBottom: 10,
  },
  tab: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 20,
  },
  tabText: {
    color: "#fff",
    fontWeight: "bold",
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  eventCard: {
    backgroundColor: "#E8F0FE",
    borderRadius: 16,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  eventIcon: {
    width: 50,
    height: 50,
    marginRight: 15,
  },
  eventDate: {
    fontSize: 12,
    color: "#4B3DFE",
    marginBottom: 4,
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: "bold",
  },
});
