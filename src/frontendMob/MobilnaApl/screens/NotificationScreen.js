import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useNotification } from "../contexts/NotificationContext";

const iconMap = {
  trash: "trash-outline",
  create: "create-outline",
  calendar: "calendar-outline",
  ticket: "ticket-outline",
  "notifications-outline": "notifications-outline",
};

export default function NotificationScreen() {
  const navigation = useNavigation();
  const {
    notifications,
    fetchNotifications,
    clearNotifications,
    markAllRead,
    unreadCount,
  } = useNotification();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    try {
      setRefreshing(true);
      await fetchNotifications();
    } finally {
      setRefreshing(false);
    }
  }, [fetchNotifications]);

  const renderItem = ({ item }) => {
    const color = item.color || "#64748b";
    const iconName = iconMap[item.icon] || "notifications-outline";
    return (
      <View style={[styles.card, { borderLeftColor: color }]}>
        <Ionicons name={iconName} size={24} style={[styles.icon, { color }]} />
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{item.title || "Notification"}</Text>
          {!!item.msg && <Text style={styles.msg}>{item.msg}</Text>}
          {!!item.timestamp && (
            <Text style={styles.time}>
              {new Date(item.timestamp).toLocaleString?.() ||
                String(item.timestamp)}
            </Text>
          )}
        </View>
        {item.local ? (
          <View style={styles.localBadge}>
            <Text style={styles.localText}>pending</Text>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={28} color="#0f172a" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <View
          style={{
            marginLeft: "auto",
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount}</Text>
            </View>
          )}
          <TouchableOpacity onPress={markAllRead} style={{ marginLeft: 8 }}>
            <Ionicons name="checkmark-done-outline" size={24} color="#0f172a" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={clearNotifications}
            style={{ marginLeft: 8 }}
          >
            <Ionicons name="trash-outline" size={24} color="#0f172a" />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 40 }}
        ListEmptyComponent={() => (
          <View style={styles.emptyWrap}>
            <Ionicons
              name="notifications-off-outline"
              size={48}
              color="#94a3b8"
            />
            <Text style={styles.emptyText}>No notifications yet</Text>
          </View>
        )}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#ffffff" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 52,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "800",
    marginLeft: 10,
    color: "#0f172a",
  },
  badge: {
    backgroundColor: "#ef4444",
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: "#fff", fontSize: 12, fontWeight: "800" },
  card: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginVertical: 6,
    padding: 12,
    backgroundColor: "#f8fafc",
    borderRadius: 14,
    borderLeftWidth: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  icon: { marginRight: 12 },
  title: { fontWeight: "800", color: "#0f172a", fontSize: 15, marginBottom: 2 },
  msg: { color: "#334155", fontSize: 13 },
  time: { color: "#64748b", fontSize: 12, marginTop: 4 },
  emptyWrap: { alignItems: "center", marginTop: 60 },
  emptyText: { color: "#94a3b8", marginTop: 8 },
  localBadge: {
    backgroundColor: "#fde68a",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: 8,
  },
  localText: { color: "#92400e", fontSize: 10, fontWeight: "700" },
});
