import React, { useCallback, useMemo, useState, useRef } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  RefreshControl,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { useNotification } from "../contexts/NotificationContext";
import { API_URL } from "@env";
//import Constants from "expo-constants";
//const { API_URL } = Constants.expoConfig.extra;

const iconMap = {
  trash: "trash-outline",
  create: "create-outline",
  calendar: "calendar-outline",
  ticket: "ticket-outline",
  "notifications-outline": "notifications-outline",
};

// helper za prikaz vremena
function formatDate(d) {
  if (!d) return "";
  const date = d instanceof Date ? d : new Date(d);
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export default function NotificationScreen() {
  const navigation = useNavigation();
  const {
    notifications,
    fetchNotifications,
    clearNotifications,
    unreadCount,
    markAsRead,
    markAllRead,
    acknowledgeNew,
  } = useNotification();
  const lastFetchRef = useRef(0);

  useFocusEffect(
    useCallback(() => {
      acknowledgeNew?.();
      const now = Date.now();
      if (now - lastFetchRef.current > 30_000) {
        lastFetchRef.current = now;
        fetchNotifications?.();
      }
      return () => {};
    }, [])
  );

  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalContent, setModalContent] = useState({ title: "", text: "" });
  const [modalEvent, setModalEvent] = useState(null);

  const onRefresh = useCallback(async () => {
    try {
      setRefreshing(true);
      await fetchNotifications();
    } finally {
      setRefreshing(false);
    }
  }, [fetchNotifications]);

  const handleMarkAllRead = useCallback(async () => {
    try {
      await markAllRead?.();
    } catch (e) {
      Alert.alert("Error", "Error occured.");
    }
  }, [markAllRead]);

  const data = useMemo(() => notifications, [notifications]);

  const renderItem = ({ item }) => {
    const color = item.color || "#64748b";
    const iconName = iconMap[item.icon] || "notifications-outline";

    const openModal = async (notif) => {
      markAsRead?.(notif.id);
      const n = {
        id: notif.id ?? notif._id ?? notif.Id ?? null,
        type: notif.type ?? notif.Type ?? null,
        eventId:
          notif.eventId ??
          notif.EventId ??
          notif.event_id ??
          notif.EventID ??
          null,
        title:
          notif.title ??
          notif.Title ??
          notif.msg ??
          notif.message ??
          notif.Message ??
          "Notification",
        text:
          notif.fullMsg ?? notif.msg ?? notif.message ?? notif.Message ?? "",
        local: Boolean(notif.local),
      };

      console.log("[NOTIF OPEN]", {
        id: n.id,
        type: n.type,
        eventId: n.eventId,
        title: n.title,
      });

      if (!n.eventId) {
        setModalContent({
          title: n.title,
          text: n.text,
          eventId: null,
          type: n.type ?? "unknown",
        });
        setModalVisible(true);
        return;
      }

      try {
        const res = await fetch(`${API_URL}/Events/${n.eventId}`);
        console.log("[CHECK EVENT]", res.status);

        if (!res.ok) {
          setModalContent({
            title: "Event not available",
            text: "This event has been cancelled or deleted.",
            eventId: null,
            type: "event_unavailable",
          });
          setModalEvent(null);
          setModalVisible(true);
          return;
        }

        const data = await res.json();
        setModalEvent(data);
        console.log("[CHECK EVENT DATA]", data);

        if (data.isCanceled === true || data.isCancelled === true) {
          setModalContent({
            title: "Event cancelled",
            text: `The event "${data.name ?? "Event"}" has been cancelled.`,
            eventId: null,
            type: "event_cancelled",
          });
        } else if (n.type === "ticket_purchase") {
          setModalContent({
            title: n.title,
            text: n.text || "You have successfully registered for this event.",
            eventId: n.eventId,
            type: n.type,
          });
        } else {
          setModalContent({
            title: n.title,
            text: n.text,
            eventId: n.eventId,
            type: n.type ?? "unknown",
          });
        }

        setModalVisible(true);
      } catch (e) {
        console.error("Error checking event", e);
        Alert.alert("Error", "Could not check event status.");
      }
    };

    return (
      <TouchableOpacity onPress={() => openModal(item)} activeOpacity={0.85}>
        <View
          style={[
            styles.card,
            { borderLeftColor: color },
            item.read && { opacity: 0.6 },
          ]}
        >
          <Ionicons
            name={iconName}
            size={24}
            style={[styles.icon, { color }]}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{item.title}</Text>
            {item.msg ? <Text style={styles.msg}>{item.msg}</Text> : null}
            <Text style={styles.time}>{formatDate(item.timestamp)}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={28} color="#0f172a" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Notifications</Text>

        <View style={styles.headerRight}>
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount}</Text>
            </View>
          )}

          {/* MARK ALL READ */}
          <TouchableOpacity
            onPress={() =>
              Alert.alert("Mark all read", "Mark all as read?", [
                { text: "No", style: "cancel" },
                { text: "Yes", onPress: handleMarkAllRead },
              ])
            }
            disabled={unreadCount === 0}
            style={{ marginLeft: 8, opacity: unreadCount === 0 ? 0.4 : 1 }}
          >
            <Ionicons name="checkmark-done-outline" size={24} color="#0f172a" />
          </TouchableOpacity>

          {/* CLEAR ALL */}
          <TouchableOpacity
            onPress={clearNotifications}
            style={{ marginLeft: 8 }}
          >
            <Ionicons name="trash-outline" size={24} color="#0f172a" />
          </TouchableOpacity>
        </View>
      </View>

      {/* List */}
      <FlatList
        data={data}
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

      <Modal
        visible={modalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{modalContent.title}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#0f172a" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 360 }}>
              <Text style={styles.modalText}>{modalContent.text}</Text>
            </ScrollView>

            <TouchableOpacity
              style={styles.modalBtn}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.modalBtnText}>OK</Text>
            </TouchableOpacity>

            {modalContent.eventId &&
            modalContent.type !== "event_cancelled" &&
            modalContent.type !== "event_unavailable" ? (
              <TouchableOpacity
                style={[
                  styles.modalBtn,
                  { backgroundColor: "#10b981", marginTop: 10 },
                ]}
                onPress={async () => {
                  setModalVisible(false);
                  if (!modalEvent) {
                    Alert.alert(
                      "Event not available",
                      "This event has been cancelled or deleted."
                    );
                    return;
                  }
                  if (
                    modalEvent.isCanceled === true ||
                    modalEvent.isCancelled === true
                  ) {
                    Alert.alert("Event cancelled", "This event was cancelled.");
                    return;
                  }
                  navigation.navigate("MyEvent", {
                    id: modalEvent.id ?? modalEvent._id,
                  });
                }}
              >
                <Text style={styles.modalBtnText}>Go to Event</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </Modal>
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
  headerRight: {
    marginLeft: "auto",
    flexDirection: "row",
    alignItems: "center",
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

  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  modalTitle: { fontSize: 18, fontWeight: "800", color: "#0f172a" },
  modalText: { fontSize: 14, color: "#334155", lineHeight: 20 },
  modalBtn: {
    alignSelf: "flex-end",
    marginTop: 14,
    backgroundColor: "#564DFE",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  modalBtnText: { color: "#fff", fontWeight: "700" },
});
