import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import {
  useNavigation,
  useRoute,
  useFocusEffect,
} from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "@env";
//import Constants from "expo-constants";
//const { API_URL } = Constants.expoConfig.extra;

export default function ChooseResourcesScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const {
    event,
    eventId: eventIdParam,
    selectedResources = [],
    selectedCards = [],
  } = route.params ?? {};

  const eid = useMemo(
    () => eventIdParam ?? event?.id ?? event?._id ?? null,
    [eventIdParam, event]
  );

  const [resources, setResources] = useState([]);
  const [subevents, setSubevents] = useState({});
  const [quantities, setQuantities] = useState({});
  const [cart, setCart] = useState(selectedResources);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // helperi
  const getToken = async () => {
    try {
      const raw = await AsyncStorage.getItem("user");
      if (!raw) return null;
      const u = JSON.parse(raw);
      return u?.token ?? u?.accessToken ?? u?.data?.token ?? null;
    } catch {
      return null;
    }
  };

  const normalizeResource = (r) => {
    const reservationId = r?.reservationId ?? r?.id ?? r?._id;
    return {
      reservationId,
      resourceType: r?.resourceType ?? r?.type ?? r?.name ?? "Resource",
      subeventId: r?.subeventId ?? r?.subEventId ?? r?.SubEventId ?? null,
      amount: Number(r?.amount ?? r?.availableAmount ?? 0),
      price: Number(r?.price ?? r?.Price ?? 0),
      raw: r,
    };
  };

  const fetchAll = useCallback(
    async (signal) => {
      if (!eid) {
        setError("Missing event id.");
        setResources([]);
        setSubevents({});
        setLoading(false);
        return;
      }

      try {
        setError("");
        setLoading(true);

        const token = await getToken();
        const headers = token ? { Authorization: `Bearer ${token}` } : {};

        //console.log("[ChooseResources] eid:", eid);

        // 1) RESOURCES
        const urlRes = `${API_URL}/ResourceReservation/event/${eid}`;
        const res = await axios.get(urlRes, { headers, signal });
        //console.log("[ChooseResources] resources status:", res?.status);

        const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
        //console.log("[ChooseResources] resources count:", list.length);

        console.table(
          (list || []).slice(0, 10).map((r, i) => ({
            i,
            reservationId:
              r?.reservationId ?? r?.reservationID ?? r?.id ?? r?._id,
            subeventId:
              r?.subeventId ??
              r?.subEventId ??
              r?.SubEventId ??
              r?.SubeventId ??
              null,
            isForPurchase:
              r?.isForPurchase ?? r?.IsForPurchase ?? r?.forPurchase ?? false,
            amount: r?.amount ?? r?.availableAmount,
            price: r?.price ?? r?.Price,
            resourceType: r?.resourceType ?? r?.type ?? r?.name,
          }))
        );

        // normalizacija
        const normalized = (list || [])
          .filter((r) =>
            Boolean(
              r?.isForPurchase ?? r?.IsForPurchase ?? r?.forPurchase ?? false
            )
          )
          .map((r) => {
            const reservationId =
              r?.reservationId ?? r?.reservationID ?? r?.id ?? r?._id;
            const rawSubId =
              r?.subeventId ??
              r?.subEventId ??
              r?.SubEventId ??
              r?.SubeventId ??
              null;
            return {
              reservationId,
              resourceType: r?.resourceType ?? r?.type ?? r?.name ?? "Resource",
              subeventId: rawSubId ? String(rawSubId).trim() : null,
              amount: Number(r?.amount ?? r?.availableAmount ?? 0),
              price: Number(r?.price ?? r?.Price ?? 0),
              raw: r,
            };
          });

        //console.log("[ChooseResources] normalized count:", normalized.length);
        console.table(
          normalized.slice(0, 10).map((r, i) => ({
            i,
            reservationId: r.reservationId,
            subeventId: r.subeventId,
            resourceType: r.resourceType,
            amount: r.amount,
            price: r.price,
          }))
        );

        setResources(normalized);

        if (normalized.some((x) => x.subeventId)) {
          const urlSubs = `${API_URL}/subevent/by-event/${eid}`;
          console.log("[ChooseResources] GET", urlSubs);

          try {
            const subRes = await axios.get(urlSubs, { headers, signal });
            console.log("[ChooseResources] subevents status:", subRes?.status);

            const subs = Array.isArray(subRes.data)
              ? subRes.data
              : subRes.data?.data || [];
            console.log("[ChooseResources] subevents count:", subs.length);

            console.table(
              (subs || []).slice(0, 10).map((s, i) => ({
                i,
                id: s?.id ?? s?._id,
                name: s?.name,
              }))
            );

            const map = {};
            subs.forEach((s) => {
              const sid = s?.id ?? s?._id;
              if (sid) map[String(sid).trim()] = s?.name ?? "Subevent";
            });

            const needIds = [
              ...new Set(
                normalized
                  .map((x) =>
                    x.subeventId ? String(x.subeventId).trim() : null
                  )
                  .filter(Boolean)
              ),
            ];
            const mapKeys = Object.keys(map);
            const missing = needIds.filter((id) => !mapKeys.includes(id));

            //console.log("[ChooseResources] subeventMap.keys:", mapKeys);
            //console.log("[ChooseResources] resource subeventIds:", needIds);

            if (missing.length) {
              console.warn(
                "[ChooseResources] MISSING subevent IDs (u resursima postoje, u mapi ne):",
                missing
              );
              const offenders = normalized
                .filter(
                  (x) => x.subeventId && missing.includes(String(x.subeventId))
                )
                .slice(0, 10);
              console.table(
                offenders.map((o) => ({
                  reservationId: o.reservationId,
                  subeventId: o.subeventId,
                  resourceType: o.resourceType,
                }))
              );
            }

            setSubevents(map);
          } catch (e) {
            console.warn(
              "[ChooseResources] subevents fetch FAILED:",
              e?.response?.status,
              e?.message,
              e?.response?.data
            );
            setSubevents({});
          }
        } else {
          console.log(
            "[ChooseResources] nijedan resource nema subeventId → preskačem fetch subeventova"
          );
          setSubevents({});
        }
      } catch (err) {
        if (axios.isCancel(err)) return;
        console.error(
          "[ChooseResources] resources fetch ERROR:",
          err?.response?.status,
          err?.message,
          err?.response?.data
        );
        setError("Could not load resources. Pull to refresh or try again.");
        setResources([]);
        setSubevents({});
      } finally {
        setLoading(false);
      }
    },
    [eid]
  );

  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      fetchAll(controller.signal);
      return () => controller.abort();
    }, [fetchAll])
  );

  // Refresh quantities
  useEffect(() => {
    if (!selectedResources?.length) {
      setQuantities({});
      setCart([]);
      return;
    }
    const q = {};
    selectedResources.forEach((item) => {
      if (item?.reservationId) q[item.reservationId] = item.quantity;
    });
    setQuantities(q);
    setCart(selectedResources);
  }, [selectedResources]);

  const addToCart = (r) => {
    const qty = quantities[r.reservationId] || 0;
    if (qty < 1) return;

    const subeventName = r.subeventId
      ? subevents[r.subeventId] || "Subevent"
      : "Main event";

    setCart((prev) => {
      const filtered = prev.filter(
        (it) => it.reservationId !== r.reservationId
      );
      return [
        ...filtered,
        {
          reservationId: r.reservationId,
          name: r.resourceType,
          subevent: subeventName,
          quantity: qty,
          price: r.price || 0,
        },
      ];
    });
  };

  const handleIncrease = (reservationId, max) => {
    setQuantities((prev) => {
      const current = Number.isInteger(prev[reservationId])
        ? prev[reservationId]
        : 0;
      const next = Math.min(Math.max(1, current + 1), max);
      return { ...prev, [reservationId]: next };
    });
  };

  const handleDecrease = (reservationId) => {
    setQuantities((prev) => {
      const current = Number.isInteger(prev[reservationId])
        ? prev[reservationId]
        : 1;
      const next = Math.max(1, current - 1);
      return { ...prev, [reservationId]: next };
    });
  };

  const onRefresh = useCallback(async () => {
    try {
      setRefreshing(true);
      const controller = new AbortController();
      await fetchAll(controller.signal);
    } finally {
      setRefreshing(false);
    }
  }, [fetchAll]);

  const totalPrice = cart.reduce(
    (sum, r) => sum + (r.price || 0) * (r.quantity || 0),
    0
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#fff" }}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#222" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Resource</Text>
      </View>

      {/* State: loading / error */}
      {loading ? (
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <ActivityIndicator size="large" color="#564DFE" />
          <Text style={{ marginTop: 10, color: "#666" }}>
            Loading resources…
          </Text>
        </View>
      ) : (
        <>
          {error ? (
            <Text
              style={{
                color: "#b91c1c",
                fontWeight: "600",
                textAlign: "center",
                marginTop: 8,
              }}
            >
              {error}
            </Text>
          ) : null}

          <Text style={styles.section}>Available resources</Text>

          <ScrollView
            contentContainerStyle={{ padding: 14 }}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
          >
            {resources.length === 0 ? (
              <Text style={{ textAlign: "center", marginTop: 40 }}>
                No available resources.
              </Text>
            ) : (
              resources.map((r) => {
                const availableAmount = r.amount;
                const q = quantities[r.reservationId];
                const isQtyValid =
                  Number.isInteger(q) && q >= 1 && q <= availableAmount;
                const canAdd = isQtyValid && availableAmount > 0;

                return (
                  <View
                    key={String(r.reservationId)}
                    style={styles.resourceCard}
                  >
                    <View
                      style={{ flexDirection: "row", alignItems: "center" }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.resourceName}>
                          {r.resourceType}
                        </Text>
                        <Text style={styles.subeventName}>
                          {r.subeventId
                            ? subevents[r.subeventId] || "Loading subevent..."
                            : "Main Event"}
                        </Text>
                        <Text style={styles.amountText}>
                          {availableAmount > 0
                            ? `Available amount: ${availableAmount}`
                            : "Out of stock"}
                        </Text>
                      </View>
                      <Text style={styles.price}>
                        {r.price === 0 ? "Free" : `${r.price}$`}
                      </Text>
                    </View>

                    <View style={styles.inputRow}>
                      <TouchableOpacity
                        style={[
                          styles.qtyBtn,
                          (!q || q <= 1) && styles.qtyBtnDisabled,
                        ]}
                        disabled={!q || q <= 1}
                        onPress={() => handleDecrease(r.reservationId)}
                      >
                        <Text style={styles.qtyBtnText}>−</Text>
                      </TouchableOpacity>

                      <TextInput
                        style={[
                          styles.input,
                          availableAmount < 1 && { opacity: 0.5 },
                        ]}
                        value={q === undefined || q === null ? "" : String(q)}
                        onChangeText={(text) => {
                          setQuantities((prev) => {
                            if (text === "") {
                              const next = { ...prev };
                              delete next[r.reservationId];
                              return next;
                            }
                            const parsed = parseInt(text, 10);
                            const safe = isNaN(parsed) ? 1 : parsed;
                            const clamped = Math.max(
                              1,
                              Math.min(availableAmount, safe)
                            );
                            return { ...prev, [r.reservationId]: clamped };
                          });
                        }}
                        keyboardType="numeric"
                        placeholder="Insert"
                        editable={availableAmount > 0}
                      />

                      <TouchableOpacity
                        style={[
                          styles.qtyBtn,
                          (availableAmount < 1 ||
                            (Number.isInteger(q) && q >= availableAmount)) &&
                            styles.qtyBtnDisabled,
                        ]}
                        disabled={
                          availableAmount < 1 ||
                          (Number.isInteger(q) && q >= availableAmount)
                        }
                        onPress={() =>
                          handleIncrease(r.reservationId, availableAmount)
                        }
                      >
                        <Text style={styles.qtyBtnText}>+</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.addBtn,
                          !canAdd && styles.addBtnDisabled,
                        ]}
                        onPress={() => addToCart(r)}
                        disabled={!canAdd}
                      >
                        <Text style={{ color: "#fff", fontWeight: "bold" }}>
                          ADD TO CART
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>

          <View style={styles.bottomBox}>
            <Text style={styles.totalPrice}>
              Resources price: {totalPrice === 0 ? "Free" : `${totalPrice}$`}
            </Text>

            <TouchableOpacity
              style={styles.cartBtn}
              onPress={() => {
                navigation.reset({
                  index: 1,
                  routes: [
                    {
                      name: "EventDetails",
                      params: { id: event?.id ?? event?._id },
                    },
                    {
                      name: "SelectTicket",
                      params: {
                        event,
                        selectedResources: cart,
                        selectedCards,
                      },
                    },
                  ],
                });
              }}
            >
              <Text style={styles.cartText}>CONTINUE ({cart.length})</Text>
              <Ionicons
                name="arrow-forward"
                size={19}
                color="#fff"
                style={{ marginLeft: 7 }}
              />
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 60,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 30,
    fontWeight: "bold",
    marginLeft: 10,
    color: "#222",
  },
  section: {
    fontSize: 16,
    color: "#888",
    fontWeight: "bold",
    marginLeft: 18,
    marginBottom: 5,
  },
  resourceCard: {
    borderWidth: 2,
    borderColor: "#e0e5ee",
    borderRadius: 14,
    padding: 13,
    marginBottom: 16,
    backgroundColor: "#f5f7fc",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07,
    shadowRadius: 4,
    elevation: 1,
  },
  resourceName: { fontWeight: "bold", fontSize: 15, color: "#111" },
  subeventName: { fontSize: 13, color: "#555", marginBottom: 2 },
  amountText: { fontSize: 13, color: "#8c8c8c", marginBottom: 4 },
  price: { fontSize: 18, fontWeight: "bold", color: "#4045e8", marginLeft: 8 },
  inputRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: "#d0d3e0",
    borderRadius: 8,
    width: 64,
    height: 35,
    backgroundColor: "#fff",
    marginHorizontal: 3,
    fontSize: 16,
    textAlign: "center",
    paddingVertical: 0,
    textAlignVertical: "center",
  },
  addBtn: {
    backgroundColor: "#4057ef",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  addBtnDisabled: { opacity: 0.5 },
  qtyBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#e3e7fa",
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 3,
  },
  qtyBtnDisabled: { opacity: 0.3 },
  qtyBtnText: {
    fontSize: 22,
    color: "#4057ef",
    fontWeight: "bold",
    marginTop: -2,
  },
  bottomBox: {
    padding: 18,
    borderTopWidth: 1,
    borderColor: "#eee",
    alignItems: "center",
    backgroundColor: "#fff",
    marginBottom: 40,
  },
  totalPrice: {
    fontWeight: "bold",
    fontSize: 16,
    marginBottom: 9,
    color: "#222",
  },
  cartBtn: {
    flexDirection: "row",
    backgroundColor: "#564DFE",
    borderRadius: 13,
    paddingVertical: 13,
    paddingHorizontal: 32,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
    marginBottom: 24,
    opacity: 1,
  },
  cartText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 17,
    letterSpacing: 1.1,
  },
});
