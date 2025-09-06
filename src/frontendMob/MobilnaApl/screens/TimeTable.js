// screens/TimetableScreen.jsx
import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  SectionList,
  RefreshControl,
} from "react-native";
import axios from "axios";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "@env";
//import Constants from "expo-constants";
//const { API_URL } = Constants.expoConfig.extra;

// BOJE
const COLORS = {
  mainBg: "#DCFCE7", // zelena pozadina — MAIN STAGE
  resBg: "#FFE4E6", // crvena pozadina — RES u subeventu
  subBg: "#EEF2FF", // plava pozadina — SUBEVENT header

  mainDot: "#EF4444", // crveni kružić za MAIN STAGE
  resDot: "#EF4444", // crveni kružić i za RES u subeventima
  subDot: "#6366F1", // plavi kružić za SUBEVENT header

  connector: "#CBD5E1",
};

const API_RES_BY_EVENT = (id) => `${API_URL}/ResourceReservation/event/${id}`;
const API_SUBS_BY_EVENT = (id) => `${API_URL}/subevent/by-event/${id}`;
const API_SUPPLIER = (id) => `${API_URL}/suppliers/${id}`;

// Helpers
async function getToken() {
  try {
    const raw = await AsyncStorage.getItem("user");
    if (!raw) return null;
    const u = JSON.parse(raw);
    return u?.token ?? u?.accessToken ?? u?.data?.token ?? null;
  } catch {
    return null;
  }
}
function toDate(dateStr, timeStr) {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh = 0, mm = 0] = (timeStr || "00:00").split(":").map(Number);
  return new Date(y, (m || 1) - 1, d, hh, mm, 0, 0);
}
const fmtTime = (d) =>
  d ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
const humanRange = (dateFrom, timeFrom, timeTo) => {
  const s = toDate(dateFrom, timeFrom);
  const e = toDate(dateFrom, timeTo);
  return `${fmtTime(s)}${e ? ` - ${fmtTime(e)}` : ""}`;
};

// Podela subeventa po danima + flagovi (first/last/middle)
function splitSubeventByDays(start, end) {
  const slices = [];
  if (!start) return slices;
  const e = end && end >= start ? end : start;

  const dayKey = (d) => d.toISOString().slice(0, 10);
  const startOfDay = (d) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const endOfDay = (d) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 0, 0);

  let cur = new Date(start);
  while (dayKey(cur) <= dayKey(e)) {
    const isFirst = dayKey(cur) === dayKey(start);
    const isLast = dayKey(cur) === dayKey(e);
    const sliceStart = isFirst ? start : startOfDay(cur);
    const sliceEnd = isLast ? e : endOfDay(cur);

    slices.push({
      _dayKey: dayKey(cur),
      _start: sliceStart,
      _end: sliceEnd,
      _isFirst: isFirst,
      _isLast: isLast,
      _isMiddle: !isFirst && !isLast,
    });

    cur.setDate(cur.getDate() + 1);
  }
  return slices;
}

// Tekst vremena za subevent slice po pravilima
function subSliceTimeText(slice) {
  if (slice._isFirst && slice._isLast) {
    return `Start • ${fmtTime(slice._start)}   End • ${fmtTime(slice._end)}`;
  }
  if (slice._isFirst) return `Start • ${fmtTime(slice._start)}`;
  if (slice._isLast) return `End • ${fmtTime(slice._end)}`;
  return "";
}

export default function TimetableScreen({ route, navigation }) {
  const eventId = route?.params?.eventId;

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [items, setItems] = useState([]); // RES
  const [subs, setSubs] = useState([]); // SUB headers (daily-sliced)

  // FILTERI
  const [activeFilters, setActiveFilters] = useState(new Set());

  const toggleFilter = (key) => {
    setActiveFilters((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };
  const resetFilters = () => setActiveFilters(new Set());

  const fetchAll = useCallback(
    async (signal) => {
      if (!eventId) {
        setError("Missing event id.");
        setItems([]);
        setSubs([]);
        setLoading(false);
        return;
      }
      try {
        setError("");
        setLoading(true);

        const token = await getToken();
        const headers = token ? { Authorization: `Bearer ${token}` } : {};

        const [resR, resS] = await Promise.all([
          axios.get(API_RES_BY_EVENT(eventId), { headers, signal }),
          axios.get(API_SUBS_BY_EVENT(eventId), { headers, signal }),
        ]);

        const resources = Array.isArray(resR.data)
          ? resR.data
          : resR.data?.data || [];
        const subevents = Array.isArray(resS.data)
          ? resS.data
          : resS.data?.data || [];

        const subMap = new Map(
          subevents.map((s) => [s.id || s._id, s.name || "Subevent"])
        );

        // supplier imena
        const supIds = [
          ...new Set(resources.map((r) => r.supplierId).filter(Boolean)),
        ];
        const supPairs = await Promise.all(
          supIds.map((id) =>
            axios
              .get(API_SUPPLIER(id), { headers, signal })
              .then((r) => [id, r.data?.name ?? null])
              .catch(() => [id, null])
          )
        );
        const supMap = new Map(supPairs);

        // RES (main + sub)
        const enriched = resources
          .map((r) => ({
            ...r,
            _type: "RES",
            _start: toDate(r.dateFrom, r.timeFrom),
            _end: toDate(r.dateTo ?? r.dateFrom, r.timeTo),
            _dayKey: r.dateFrom,
            _subName: r.subeventId
              ? subMap.get(r.subeventId) || "Subevent"
              : null,
            _supName: r.supplierId ? supMap.get(r.supplierId) || null : null,
            _isSub: !!r.subeventId,
          }))
          .filter((x) => x._start)
          .sort((a, b) => a._start - b._start);

        // SUB — podela po danima sa flagovima
        const subHeaders = subevents.flatMap((s) => {
          const sStart = toDate(
            s.dateFrom || s.startDate,
            s.timeFrom || s.startTime
          );
          const sEnd = toDate(s.dateTo || s.endDate, s.timeTo || s.endTime);
          const parts = splitSubeventByDays(sStart, sEnd);
          return parts.map((p) => ({
            _type: "SUB",
            id: `sub-${s.id || s._id}-${p._dayKey}`,
            subId: s.id || s._id,
            name: s.name || "Subevent",
            _start: p._start,
            _end: p._end,
            _dayKey: p._dayKey,
            _isFirst: p._isFirst,
            _isLast: p._isLast,
            _isMiddle: p._isMiddle,
          }));
        });

        setItems(enriched);
        setSubs(subHeaders);
      } catch (err) {
        if (axios.isCancel(err)) return;
        console.log(
          "[Timetable] fetch error:",
          err?.response?.status,
          err?.message
        );
        setError("Could not load timetable. Pull to refresh or try again.");
        setItems([]);
        setSubs([]);
      } finally {
        setLoading(false);
      }
    },
    [eventId]
  );

  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      fetchAll(controller.signal);
      return () => controller.abort();
    }, [fetchAll])
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchAll(controller.signal);
    return () => controller.abort();
  }, [fetchAll]);

  // Primena filtera
  const filtered = useMemo(() => {
    const noFilters = activeFilters.size === 0;
    if (noFilters) return { items, subs };

    const showMain = activeFilters.has("main");
    const showSubHdr = activeFilters.has("sub") || activeFilters.has("resSub");
    const showResSub = activeFilters.has("resSub");

    let outItems = [];
    let outSubs = [];

    if (showMain) outItems = outItems.concat(items.filter((x) => !x._isSub));
    if (showResSub) outItems = outItems.concat(items.filter((x) => x._isSub));
    if (showSubHdr) outSubs = subs;

    return { items: outItems, subs: outSubs };
  }, [activeFilters, items, subs]);

  // Sekcije (po danima)
  const sections = useMemo(() => {
    const timeline = [...filtered.subs, ...filtered.items];
    const byDay = new Map();
    for (const it of timeline) {
      const key =
        it._dayKey ||
        (it._start ? it._start.toISOString().slice(0, 10) : "unknown");
      if (!byDay.has(key)) byDay.set(key, []);
      byDay.get(key).push(it);
    }
    return [...byDay.entries()]
      .filter(([k]) => k !== "unknown")
      .sort((a, b) => new Date(a[0]) - new Date(b[0]))
      .map(([day, arr], idx) => ({
        title: day,
        index: idx,
        data: arr.sort((a, b) => {
          const dt = (a._start?.getTime() ?? 0) - (b._start?.getTime() ?? 0);
          if (dt !== 0) return dt;
          if (a._type === b._type) return 0;
          return a._type === "SUB" ? -1 : 1; // SUB pre RES
        }),
      }));
  }, [filtered]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const controller = new AbortController();
      await fetchAll(controller.signal);
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={COLORS.resDot} />
        <Text style={{ marginTop: 10, color: "#666" }}>Loading timetable…</Text>
      </View>
    );
  }

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#222" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Time table</Text>

        {/* Reset filtera */}
        <TouchableOpacity onPress={resetFilters} style={s.resetBtn}>
          <Ionicons name="refresh" size={18} color="#4B5563" />
          <Text style={s.resetTxt}>Reset</Text>
        </TouchableOpacity>
      </View>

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

      <SectionList
        sections={sections}
        keyExtractor={(item) => String(item.reservationId || item.id)}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListHeaderComponent={
          <Legend activeFilters={activeFilters} onToggle={toggleFilter} />
        }
        renderSectionHeader={({ section }) => (
          <View style={s.dayHeader}>
            <Text style={s.dayTitle}>
              {new Date(section.title)
                .toLocaleDateString([], { weekday: "long" })
                .toUpperCase()}
            </Text>
            <Text style={s.dayDate}>
              {new Date(section.title).toLocaleDateString([], {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </Text>
          </View>
        )}
        renderItem={({ item }) => {
          if (item._type === "SUB") {
            const timeText = subSliceTimeText(item);
            return (
              <View style={[s.row, { backgroundColor: COLORS.subBg }]}>
                <View style={[s.dot, { backgroundColor: COLORS.subDot }]} />
                <View style={{ flex: 1 }}>
                  {!!timeText && <Text style={s.timeTxt}>{timeText}</Text>}
                  <Text style={[s.titleTxt, { color: "#1E293B" }]}>
                    {item.name}
                  </Text>
                </View>
              </View>
            );
          }

          const isMain = !item._isSub;
          return (
            <View style={s.rowWrap}>
              {!isMain && (
                <View style={s.subBlock}>
                  <View style={s.subLabelWrap}>
                    <View
                      style={[
                        s.subLabelDot,
                        { backgroundColor: COLORS.subDot },
                      ]}
                    />
                    <Text style={s.subLabelText}>
                      Subevent: {item._subName}
                    </Text>
                  </View>
                  <View style={s.connector} />
                  <TimeRow item={item} isMain={isMain} />
                </View>
              )}
              {isMain && <TimeRow item={item} isMain={isMain} />}
            </View>
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        contentContainerStyle={{ padding: 16, paddingBottom: 26 }}
      />
    </View>
  );
}

function Legend({ activeFilters, onToggle }) {
  const isActive = (key) => activeFilters.has(key);
  return (
    <View style={s.legendWrap}>
      <Text style={s.legendTitle}>Legend</Text>

      <View style={s.legendRow}>
        {/* MAIN STAGE */}
        <TouchableOpacity
          onPress={() => onToggle("main")}
          style={[
            s.legendChip,
            { backgroundColor: COLORS.mainBg },
            isActive("main") && s.legendChipActive,
          ]}
          activeOpacity={0.8}
        >
          <View style={[s.legendDot, { backgroundColor: COLORS.mainDot }]} />
          <Text style={[s.legendText, isActive("main") && s.legendTextActive]}>
            Main stage resource
          </Text>
        </TouchableOpacity>

        {/* RESOURCE IN SUBEVENT */}
        <TouchableOpacity
          onPress={() => onToggle("resSub")}
          style={[
            s.legendChip,
            { backgroundColor: COLORS.resBg },
            isActive("resSub") && s.legendChipActive,
          ]}
          activeOpacity={0.8}
        >
          <View style={[s.legendDot, { backgroundColor: COLORS.resDot }]} />
          <Text
            style={[s.legendText, isActive("resSub") && s.legendTextActive]}
          >
            Resource (in subevent)
          </Text>
        </TouchableOpacity>

        {/* SUBEVENT HEADER */}
        <TouchableOpacity
          onPress={() => onToggle("sub")}
          style={[
            s.legendChip,
            { backgroundColor: COLORS.subBg },
            isActive("sub") && s.legendChipActive,
          ]}
          activeOpacity={0.8}
        >
          <View style={[s.legendDot, { backgroundColor: COLORS.subDot }]} />
          <Text style={[s.legendText, isActive("sub") && s.legendTextActive]}>
            Subevent
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function TimeRow({ item, isMain }) {
  const bg = isMain ? COLORS.mainBg : COLORS.resBg;
  const dot = isMain ? COLORS.mainDot : COLORS.resDot;

  return (
    <View style={[s.row, { backgroundColor: bg }]}>
      <View style={[s.dot, { backgroundColor: dot }]} />
      <View style={{ flex: 1 }}>
        <Text style={s.timeTxt}>
          {humanRange(item.dateFrom, item.timeFrom, item.timeTo)}
        </Text>
        <Text style={s.titleTxt}>{item.resourceType || "Resource"}</Text>
        {item._supName ? (
          <Text style={s.metaTxt}>Supplier: {item._supName}</Text>
        ) : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 50,
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: "#fff",
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F2F3F8",
    marginRight: 10,
  },
  headerTitle: { fontSize: 22, fontWeight: "700", color: "#222", flex: 1 },

  resetBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#F3F4F6",
  },
  resetTxt: {
    marginLeft: 6,
    color: "#4B5563",
    fontWeight: "600",
    fontSize: 12,
  },

  legendWrap: { paddingHorizontal: 8, paddingTop: 8, paddingBottom: 8 },
  legendTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6B7280",
    marginBottom: 6,
  },
  legendRow: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  legendChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    marginRight: 8,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: "transparent",
  },
  legendChipActive: { borderColor: "#111827" },
  legendDot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  legendText: { fontSize: 12, color: "#111827", fontWeight: "600" },
  legendTextActive: { textDecorationLine: "underline" },

  dayHeader: { paddingHorizontal: 8, paddingTop: 14, paddingBottom: 6 },
  dayTitle: {
    fontSize: 12,
    letterSpacing: 1,
    fontWeight: "700",
    color: "#6B7280",
  },
  dayDate: { fontSize: 12, color: "#9CA3AF", marginTop: 2 },

  rowWrap: { paddingHorizontal: 8 },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    borderRadius: 12,
    padding: 12,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
    marginTop: 6,
  },
  timeTxt: { fontSize: 12, fontWeight: "700", color: "#111827" },
  titleTxt: { fontSize: 14, fontWeight: "700", color: "#111827", marginTop: 2 },
  metaTxt: { fontSize: 11, color: "#6B7280", marginTop: 3 },

  // blok za resurse unutar subeventa
  subBlock: { paddingLeft: 10 },
  subLabelWrap: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  subLabelDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
    backgroundColor: COLORS.subDot,
  },
  subLabelText: { fontSize: 12, fontWeight: "700", color: "#334155" },
  connector: {
    width: 2,
    height: 6,
    backgroundColor: COLORS.connector,
    marginLeft: 4,
    marginBottom: 8,
    borderRadius: 2,
  },
});
