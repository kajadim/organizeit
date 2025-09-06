import React, { useEffect, useState, useMemo, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  Animated,
  Modal,
  Pressable,
  Dimensions,
  RefreshControl,
} from "react-native";
import { API_URL } from "@env";
//import Constants from "expo-constants";
//const { API_URL } = Constants.expoConfig.extra;

import { Ionicons, Feather } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import axios from "axios";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { useLoader } from "../contexts/LoaderContext";
import { useNotification } from "../contexts/NotificationContext";
import AsyncStorage from "@react-native-async-storage/async-storage";

const API_URL_EVENTS = `${API_URL}/Events`;
const API_ORIGIN = API_URL.replace(/\/api\/?$/, "");
const SCREEN_WIDTH = Dimensions.get("window").width;

const HomeScreen = () => {
  const navigation = useNavigation();
  const { setLoading } = useLoader();
  const [events, setEvents] = useState([]);
  const { hasNew } = useNotification();
  const [myEvents, setMyEvents] = useState([]);
  const myIds = useMemo(() => new Set(myEvents.map((e) => e.id)), [myEvents]);

  // FILTER STATE
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [selectedCity, setSelectedCity] = useState("All");
  const [dateFrom, setDateFrom] = useState(null);
  const [dateTo, setDateTo] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [datePickerType, setDatePickerType] = useState("from"); // ili "to"
  const [search, setSearch] = useState("");
  const [menuVisible, setMenuVisible] = useState(false);
  const [filterVisible, setFilterVisible] = useState(false);
  const [showTypeList, setShowTypeList] = useState(false);
  const [showCityList, setShowCityList] = useState(false);
  const [displayName, setDisplayName] = useState("");

  // Drawer animacija
  const [drawerAnim] = useState(new Animated.Value(-SCREEN_WIDTH * 0.62));

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setLoading(true);
        const res = await axios.get(API_URL_EVENTS);
        setEvents(res.data);
      } catch (err) {
        console.error("Error while loading event!", err);
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, []);

  useEffect(() => {
    const loadMyEvents = async () => {
      try {
        const stored = await AsyncStorage.getItem("user");
        const parsed = stored ? JSON.parse(stored) : null;
        const userId = parsed?.userId || parsed?.id || parsed?._id;
        const token = parsed?.token?.replace(/^Bearer\s+/i, "");
        const headers = token
          ? { Authorization: `Bearer ${token}` }
          : undefined;

        if (!userId) {
          setMyEvents([]);
          return;
        }

        // Povuci user podatke da vidiš na koje evente je prijavljen
        const uRes = await axios.get(`${API_URL}/User/${userId}`, { headers });
        const tickets = uRes?.data?.userTicket ?? [];
        const idSet = new Set(tickets.map((t) => t.eventId));

        // filtriraj iz svih events samo one na koje je prijavljen
        setMyEvents(events.filter((ev) => idSet.has(ev.id)));
      } catch (e) {
        setMyEvents([]);
      }
    };

    if (events.length > 0) {
      loadMyEvents();
    }
  }, [events]);

  useFocusEffect(
    useCallback(() => {
      onRefresh();
    }, [])
  );

  useEffect(() => {
    let isMounted = true;

    const fetchUserName = async () => {
      try {
        const stored = await AsyncStorage.getItem("user");
        if (!stored) return;
        const parsed = JSON.parse(stored);

        const userId = parsed?.userId || parsed?.id || parsed?._id;
        if (!userId) return;

        const token = parsed?.token?.replace(/^Bearer\s+/i, "");
        const headers = token
          ? { Authorization: `Bearer ${token}` }
          : undefined;

        const res = await axios.get(`${API_URL}/User/${userId}`, { headers });
        const u = res.data;

        const name = (u?.name || "").trim();
        const surnameRaw = (u?.surname || "").trim();
        const surname = surnameRaw && surnameRaw !== "-" ? surnameRaw : "";

        const full = [name, surname].filter(Boolean).join(" ").trim();

        if (isMounted) {
          setDisplayName(full || u?.email || "User");
        }
      } catch (e) {
        if (isMounted) setDisplayName("User");
      }
    };

    fetchUserName();
    return () => {
      isMounted = false;
    };
  }, []);

  // Otvori/zatvori drawer
  const openDrawer = () => {
    setMenuVisible(true);
    Animated.timing(drawerAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  };
  const closeDrawer = () => {
    Animated.timing(drawerAnim, {
      toValue: -SCREEN_WIDTH * 0.62,
      duration: 250,
      useNativeDriver: false,
    }).start(() => setMenuVisible(false));
  };

  // Tipovi i gradovi iz baze
  const types = useMemo(() => {
    const typeSet = new Set(events.map((e) => e.type));
    return ["All", ...Array.from(typeSet)];
  }, [events]);
  const cities = useMemo(() => {
    const citySet = new Set(events.map((e) => e.location));
    return ["All", ...Array.from(citySet)];
  }, [events]);
  const onRefresh = async () => {
    setRefreshing(true);
    const start = Date.now();

    try {
      const res = await axios.get(API_URL_EVENTS);

      //refresh traje
      const elapsed = Date.now() - start;
      const delay = Math.max(500 - elapsed, 0);

      setTimeout(() => {
        setEvents(res.data); // ažurira evente TEK POSLE pola sekunde!
        setRefreshing(false);
      }, delay);
    } catch (err) {
      setRefreshing(false);
      // opcionalno: pokaži grešku
    }
  };

  // FILTER LOGIKA
  const filteredEvents = useMemo(() => {
    let data = events;
    // Filter tipovi (multi-select)
    if (selectedTypes.length > 0) {
      data = data.filter((e) => selectedTypes.includes(e.type));
    }
    // Filter grad
    if (selectedCity !== "All") {
      data = data.filter((e) => e.location === selectedCity);
    }
    // Filter opseg datuma (startDate u [dateFrom, dateTo])
    if (dateFrom || dateTo) {
      data = data.filter((e) => {
        if (!e.startDate) return false;
        const eventDate = new Date(e.startDate);
        if (dateFrom && eventDate < dateFrom) return false;
        if (dateTo && eventDate > dateTo) return false;
        return true;
      });
    }
    // Search
    if (search.trim() !== "") {
      const s = search.trim().toLowerCase();
      data = data.filter(
        (e) =>
          e.name?.toLowerCase().includes(s) ||
          e.description?.toLowerCase().includes(s) ||
          e.location?.toLowerCase().includes(s)
      );
    }
    return data;
  }, [events, selectedTypes, selectedCity, dateFrom, dateTo, search]);

  // RESETUJ FILTERE
  const handleReset = () => {
    setSelectedTypes([]);
    setSelectedCity("All");
    setDateFrom(null);
    setDateTo(null);
    setShowTypeList(false);
    setShowCityList(false);
    setFilterVisible(false);
  };

  // PRIMENI FILTERE
  const handleApply = () => {
    setShowTypeList(false);
    setShowCityList(false);
    setFilterVisible(false);
  };

  // --- DRAWER LOGIKA ---
  const handleSignOut = async () => {
    setMenuVisible(false); // Zatvori meni
    await AsyncStorage.clear(); // Obriši user podatke iz AsyncStorage
    navigation.reset({
      index: 0,
      routes: [{ name: "Login" }],
    });
  };

  const handleMyProfile = () => {
    navigation.navigate("ProfileScreen");
  };

  // --- Multi select helper za prikaz ---
  function formatSelectedTypes() {
    if (selectedTypes.length === 0) return "Choose type";
    return selectedTypes.join(", ");
  }

  // Vizuelni indikator da li je filter aktivan
  const isAnyFilterActive =
    selectedTypes.length > 0 ||
    selectedCity !== "All" ||
    dateFrom !== null ||
    dateTo !== null ||
    search.trim() !== "";

  return (
    <View style={styles.container}>
      {/* --- CUSTOM DRAWER --- */}
      {menuVisible && (
        <View style={styles.absoluteOverlay}>
          <Pressable style={styles.modalOverlay} onPress={closeDrawer}>
            <View />
          </Pressable>
          <Animated.View style={[styles.menuDrawer, { left: drawerAnim }]}>
            <View
              style={{ alignItems: "center", marginBottom: 32, marginTop: 26 }}
            >
              <Ionicons
                name="person-circle-outline"
                size={64}
                color="#564DFE"
              />
              <Text
                style={{
                  fontWeight: "bold",
                  fontSize: 17,
                  marginTop: 4,
                  color: "#222",
                }}
              >
                {displayName}
              </Text>
            </View>
            <TouchableOpacity style={styles.menuItem} onPress={handleMyProfile}>
              <Feather
                name="user"
                size={22}
                color="#444"
                style={styles.menuIcon}
              />
              <Text style={styles.menuText}>My Profile</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => navigation.navigate("Calendar")}
            >
              <Feather
                name="calendar"
                size={22}
                color="#444"
                style={styles.menuIcon}
              />
              <Text style={styles.menuText}>Calendar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.menuItem} onPress={handleSignOut}>
              <Feather
                name="log-out"
                size={22}
                color="#444"
                style={styles.menuIcon}
              />
              <Text style={styles.menuText}>Sign Out</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      )}

      {/* --- FILTER MODAL --- */}
      <Modal visible={filterVisible} transparent animationType="fade">
        <View style={styles.filterOverlay}>
          <View style={styles.filterModal}>
            <View style={{ alignItems: "center", marginBottom: 12 }}>
              <View
                style={{
                  width: 48,
                  height: 5,
                  borderRadius: 4,
                  backgroundColor: "#E5E5E5",
                  marginTop: 7,
                }}
              />
              <Text
                style={{
                  fontWeight: "bold",
                  fontSize: 21,
                  marginTop: 8,
                  color: "#1d1e20",
                }}
              >
                Filter
              </Text>
            </View>

            {/* --- TYPE (MULTI SELECT) --- */}
            <Text style={styles.filterLabel}>Type</Text>
            <TouchableOpacity
              style={[styles.filterOption, { flexDirection: "row" }]}
              onPress={() => {
                setShowTypeList(!showTypeList);
                setShowCityList(false);
              }}
            >
              <Feather
                name="type"
                size={18}
                color="#564DFE"
                style={{ marginRight: 12 }}
              />
              <Text
                style={{
                  color: selectedTypes.length > 0 ? "#222" : "#888",
                  fontSize: 15,
                }}
              >
                {formatSelectedTypes()}
              </Text>
              <Feather
                name={showTypeList ? "chevron-up" : "chevron-down"}
                size={17}
                color="#888"
                style={{ marginLeft: "auto" }}
              />
            </TouchableOpacity>
            {showTypeList && (
              <View style={styles.inlineList}>
                {types
                  .filter((t) => t !== "All")
                  .map((type) => (
                    <TouchableOpacity
                      key={type}
                      onPress={() => {
                        setSelectedTypes((selectedTypes) =>
                          selectedTypes.includes(type)
                            ? selectedTypes.filter((t) => t !== type)
                            : [...selectedTypes, type]
                        );
                      }}
                      style={[
                        styles.inlineListItem,
                        selectedTypes.includes(type) && {
                          backgroundColor: "#eef1ff",
                        },
                      ]}
                    >
                      <View
                        style={{
                          width: 18,
                          height: 18,
                          borderWidth: 1,
                          borderColor: "#564DFE",
                          borderRadius: 6,
                          backgroundColor: selectedTypes.includes(type)
                            ? "#564DFE"
                            : "#fff",
                          marginRight: 10,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {selectedTypes.includes(type) && (
                          <Feather name="check" size={13} color="#fff" />
                        )}
                      </View>
                      <Text style={{ color: "#222", fontSize: 15 }}>
                        {type}
                      </Text>
                    </TouchableOpacity>
                  ))}
                <TouchableOpacity
                  onPress={() => setSelectedTypes([])}
                  style={styles.inlineListItem}
                >
                  <Text style={{ color: "#888", fontSize: 15 }}>Clear</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* --- CITY --- */}
            <Text style={styles.filterLabel}>City</Text>
            <TouchableOpacity
              style={[styles.filterOption, { flexDirection: "row" }]}
              onPress={() => {
                setShowCityList(!showCityList);
                setShowTypeList(false);
              }}
            >
              <Feather
                name="map-pin"
                size={18}
                color="#564DFE"
                style={{ marginRight: 12 }}
              />
              <Text
                style={{
                  color: selectedCity !== "All" ? "#222" : "#888",
                  fontSize: 15,
                }}
              >
                {selectedCity !== "All" ? selectedCity : "Choose city"}
              </Text>
              <Feather
                name={showCityList ? "chevron-up" : "chevron-down"}
                size={17}
                color="#888"
                style={{ marginLeft: "auto" }}
              />
            </TouchableOpacity>
            {showCityList && (
              <View style={styles.inlineList}>
                {cities
                  .filter((c) => c !== "All")
                  .map((city) => (
                    <TouchableOpacity
                      key={city}
                      onPress={() => {
                        setSelectedCity(city);
                        setShowCityList(false);
                      }}
                      style={[
                        styles.inlineListItem,
                        selectedCity === city && { backgroundColor: "#eef1ff" },
                      ]}
                    >
                      <Text style={{ color: "#222", fontSize: 15 }}>
                        {city}
                      </Text>
                    </TouchableOpacity>
                  ))}
                <TouchableOpacity
                  onPress={() => {
                    setSelectedCity("All");
                    setShowCityList(false);
                  }}
                  style={styles.inlineListItem}
                >
                  <Text style={{ color: "#888", fontSize: 15 }}>Clear</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* --- DATE RANGE --- */}
            <Text style={styles.filterLabel}>Date from</Text>
            <TouchableOpacity
              style={[styles.filterOption, { flexDirection: "row" }]}
              onPress={() => {
                setDatePickerType("from");
                setShowDatePicker(true);
              }}
            >
              <Feather
                name="calendar"
                size={18}
                color="#564DFE"
                style={{ marginRight: 12 }}
              />
              <Text style={{ color: dateFrom ? "#222" : "#888", fontSize: 15 }}>
                {dateFrom ? dateFrom.toLocaleDateString() : "Choose start date"}
              </Text>
            </TouchableOpacity>

            <Text style={styles.filterLabel}>Date to</Text>
            <TouchableOpacity
              style={[styles.filterOption, { flexDirection: "row" }]}
              onPress={() => {
                setDatePickerType("to");
                setShowDatePicker(true);
              }}
            >
              <Feather
                name="calendar"
                size={18}
                color="#564DFE"
                style={{ marginRight: 12 }}
              />
              <Text style={{ color: dateTo ? "#222" : "#888", fontSize: 15 }}>
                {dateTo ? dateTo.toLocaleDateString() : "Choose end date"}
              </Text>
            </TouchableOpacity>

            {showDatePicker && (
              <DateTimePicker
                value={
                  datePickerType === "from"
                    ? dateFrom || new Date()
                    : dateTo || new Date()
                }
                mode="date"
                display="default"
                onChange={(event, date) => {
                  setShowDatePicker(false);
                  if (!date) return;
                  if (datePickerType === "from") setDateFrom(date);
                  else setDateTo(date);
                }}
              />
            )}

            {/* --- Dugmad --- */}
            <View style={styles.filterButtonRow}>
              <TouchableOpacity style={styles.resetBtn} onPress={handleReset}>
                <Text style={{ color: "#564DFE", fontWeight: "bold" }}>
                  RESET
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.applyBtn} onPress={handleApply}>
                <Text style={{ color: "#fff", fontWeight: "bold" }}>APPLY</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Header */}
      <View style={styles.headerWrap}>
        <View style={styles.headerRow}>
          {/* Hamburger */}
          <TouchableOpacity onPress={openDrawer}>
            <Ionicons name="menu" size={28} color="#fff" />
          </TouchableOpacity>

          {/* Search bar + filter */}
          <View style={styles.searchWrap}>
            <Feather name="search" size={20} color="#fff" />
            <TextInput
              placeholder="Search..."
              placeholderTextColor="#fff"
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
            />
            <TouchableOpacity
              style={[
                styles.filterBtn,
                isAnyFilterActive && {
                  backgroundColor: "#fff",
                  borderColor: "#564DFE",
                },
              ]}
              onPress={() => setFilterVisible(true)}
            >
              <Feather
                name="filter"
                size={22}
                color={isAnyFilterActive ? "#564DFE" : "#fff"}
              />
            </TouchableOpacity>
          </View>

          {/* Bell */}
          <TouchableOpacity
            style={styles.bellWrap}
            onPress={() => navigation.navigate("Notification")}
          >
            <Feather
              name="bell"
              size={24}
              color={hasNew ? "#F44E4E" : "#fff"}
              style={hasNew && { fontWeight: "bold" }}
            />
            {hasNew && <View style={styles.bellDot} />}
          </TouchableOpacity>
        </View>

        {/* Dynamic Tabs */}
        <View
          style={{
            width: "100%",
            alignItems: "center",
            marginTop: 8,
            marginBottom: 0,
          }}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabs}
          >
            {types.map((type, idx) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.tab,
                  selectedTypes.includes(type) && {
                    borderWidth: 2,
                    borderColor: "#fff",
                    opacity: 1,
                  },
                  idx === 0
                    ? { backgroundColor: "#F44E4E" }
                    : idx === 1
                    ? { backgroundColor: "#F79034" }
                    : idx === 2
                    ? { backgroundColor: "#3DD598" }
                    : { backgroundColor: "#45AAF2" },
                ]}
                onPress={() => {
                  if (type === "All") setSelectedTypes([]);
                  else {
                    setSelectedTypes((selectedTypes) =>
                      selectedTypes.includes(type)
                        ? selectedTypes.filter((t) => t !== type)
                        : [...selectedTypes, type]
                    );
                  }
                }}
              >
                <Text style={styles.tabText}>{type}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      {/* Lista događaja NOVI DIZAJN */}
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#564DFE"]}
            tintColor="#564DFE"
          />
        }
      >
        {filteredEvents.length === 0 ? (
          <Text style={{ textAlign: "center", marginTop: 30, color: "#888" }}>
            No events for selected type.
          </Text>
        ) : (
          filteredEvents.map((event) => {
            const imgUri = event.imageUrl
              ? `${API_ORIGIN}${event.imageUrl}`
              : null;
            return (
              <View key={event.id} style={styles.bigEventCard}>
                {/* Cover slika */}
                <TouchableOpacity
                  style={styles.cardImageWrap}
                  activeOpacity={0.88}
                  onPress={() =>
                    navigation.navigate(
                      myIds.has(event.id) ? "MyEvent" : "EventDetails",
                      { id: event.id }
                    )
                  }
                >
                  <Image
                    source={
                      imgUri
                        ? { uri: imgUri }
                        : require("../assets/default-picture.jpg")
                    }
                    style={styles.cardImage}
                    resizeMode="cover"
                  />
                  {/* TYPE LABEL (gore desno) */}
                  <View style={styles.cardTypeLabel}>
                    <Text style={styles.cardTypeLabelText}>{event.type}</Text>
                  </View>

                  <View
                    style={[
                      styles.freePaidBadge,
                      event.isFree ? styles.freeBadge : styles.paidBadge,
                    ]}
                  >
                    <Text style={styles.freePaidBadgeText}>
                      {event.isFree ? "FREE" : "TICKETED"}
                    </Text>
                  </View>
                </TouchableOpacity>

                {/* Sadržaj kartice */}
                <View style={styles.cardBody}>
                  <Text style={styles.cardDateLoc}>
                    <Feather name="calendar" size={13} />{" "}
                    {event.startDate &&
                      new Date(event.startDate).toLocaleDateString("en-US", {
                        month: "short",
                        day: "2-digit",
                        year: "numeric",
                      })}
                    {"   "}
                    <Feather name="map-pin" size={12} /> {event.location}
                  </Text>
                  <Text style={styles.cardTitle} numberOfLines={2}>
                    {event.name}
                  </Text>
                  <Text
                    style={styles.cardDesc}
                    numberOfLines={2}
                    ellipsizeMode="tail"
                  >
                    {event.description}
                  </Text>
                  <TouchableOpacity
                    style={styles.cardDetailsBtn}
                    onPress={() =>
                      navigation.navigate(
                        myIds.has(event.id) ? "MyEvent" : "EventDetails",
                        { id: event.id }
                      )
                    }
                  >
                    <Text style={styles.cardDetailsBtnText}>View Details</Text>
                    <Feather name="arrow-right" size={15} color="#6C63FF" />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
};

export default HomeScreen;

// ----------- STILOVI -----------
const styles = StyleSheet.create({
  // ... sve tvoje prethodne stilove ...
  container: { flex: 1, backgroundColor: "#fff" },
  absoluteOverlay: {
    position: "absolute",
    width: "100%",
    height: "100%",
    left: 0,
    top: 0,
    zIndex: 1000,
  },
  modalOverlay: {
    position: "absolute",
    width: "100%",
    height: "100%",
    zIndex: 100,
    backgroundColor: "rgba(0,0,0,0.15)",
    left: 0,
    top: 0,
  },
  menuDrawer: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: SCREEN_WIDTH * 0.62,
    backgroundColor: "#fff",
    borderTopRightRadius: 26,
    zIndex: 200,
    paddingTop: 24,
    paddingHorizontal: 16,
    elevation: 13,
    shadowColor: "#111",
    shadowOpacity: 0.17,
    shadowRadius: 12,
    shadowOffset: { width: 6, height: 2 },
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 30,
    marginLeft: 3,
  },
  menuIcon: { marginRight: 15 },
  menuText: { fontSize: 15, color: "#111" },
  filterOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.08)",
    justifyContent: "flex-start",
    alignItems: "center",
    paddingTop: 16,
  },
  filterModal: {
    width: SCREEN_WIDTH - 30,
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 20,
    marginTop: 99,
    elevation: 7,
    shadowColor: "#aaa",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
  },
  bellDot: {
    position: "absolute",
    right: 5,
    top: 5,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: "#F44E4E",
    borderWidth: 1.5,
    borderColor: "#fff",
    zIndex: 10,
  },
  freePaidBadge: {
    position: "absolute",
    top: 12,
    left: 13,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    zIndex: 10,
    alignSelf: "flex-start",
    shadowColor: "#222",
    shadowOpacity: 0.09,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  freeBadge: {
    backgroundColor: "#3DD598",
  },
  paidBadge: {
    backgroundColor: "#F79034",
  },
  freePaidBadgeText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 12.5,
    letterSpacing: 0.4,
  },
  filterLabel: {
    color: "#1d1e20",
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 12,
    marginBottom: 3,
  },
  filterOption: {
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 14,
    backgroundColor: "#fafcff",
    paddingVertical: 13,
    paddingHorizontal: 16,
    marginBottom: 5,
    flexDirection: "row",
    alignItems: "center",
  },
  filterButtonRow: {
    flexDirection: "row",
    marginTop: 20,
    justifyContent: "space-between",
  },
  resetBtn: {
    backgroundColor: "#F7F8FD",
    borderRadius: 10,
    paddingHorizontal: 27,
    paddingVertical: 12,
    marginRight: 12,
  },
  applyBtn: {
    backgroundColor: "#4253F0",
    borderRadius: 10,
    paddingHorizontal: 40,
    paddingVertical: 12,
  },
  inlineList: {
    backgroundColor: "#fff",
    borderRadius: 10,
    marginVertical: 2,
    borderWidth: 1,
    borderColor: "#eee",
    overflow: "hidden",
  },
  inlineListItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#f2f2f2",
  },
  headerWrap: {
    backgroundColor: "#564DFE",
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    paddingBottom: 12,
    position: "relative",
    zIndex: 10,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    marginTop: 70,
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(76, 61, 254, 0.92)",
    borderRadius: 24,
    paddingHorizontal: 12,
    flex: 1,
    marginHorizontal: 8,
  },
  bellWrap: { padding: 6 },
  filterBtn: {
    marginLeft: 12,
    borderRadius: 100,
    borderWidth: 2,
    borderColor: "transparent",
    padding: 3,
    backgroundColor: "rgba(76, 61, 254, 0.92)",
    alignItems: "center",
    justifyContent: "center",
    width: 35,
    height: 35,
  },
  searchInput: {
    flex: 1,
    color: "#fff",
    fontSize: 16,
    marginLeft: 10,
    padding: 0,
  },
  tabs: {
    flexDirection: "row",
    marginTop: 5,
    marginBottom: 6,
    gap: 12,
    marginHorizontal: 8,
  },
  tab: {
    paddingVertical: 7,
    borderRadius: 20,
    minWidth: 80,
    alignItems: "center",
    opacity: 0.7,
    marginRight: 8,
  },
  tabText: { color: "#fff", fontWeight: "bold", fontSize: 15 },
  scrollContainer: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 28 },

  // NOVI DIZAJN DOGAĐAJA
  bigEventCard: {
    backgroundColor: "#fff",
    borderRadius: 18,
    marginBottom: 22,
    marginTop: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 11,
    elevation: 4,
    overflow: "hidden",
  },
  cardImageWrap: {
    width: "100%",
    aspectRatio: 1.77, // 16:9
    backgroundColor: "#e0e7ef",
    position: "relative",
    justifyContent: "flex-end",
  },
  cardImage: {
    width: "100%",
    height: "100%",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    backgroundColor: "#f7f7ff",
  },
  cardTypeLabel: {
    position: "absolute",
    top: 12,
    right: 13,
    backgroundColor: "#6C63FF",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    zIndex: 10,
    alignSelf: "flex-end",
    shadowColor: "#222",
    shadowOpacity: 0.09,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  cardTypeLabelText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 13,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  cardBody: {
    padding: 18,
    paddingBottom: 16,
    paddingTop: 13,
  },
  cardDateLoc: {
    color: "#6C63FF",
    fontSize: 12.5,
    fontWeight: "bold",
    marginBottom: 7,
    letterSpacing: 0.7,
  },
  cardTitle: {
    color: "#151515",
    fontWeight: "bold",
    fontSize: 18,
    marginBottom: 4,
    letterSpacing: 0.2,
  },
  cardDesc: {
    color: "#606060",
    fontSize: 14,
    marginBottom: 13,
    letterSpacing: 0.01,
  },
  cardDetailsBtn: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#F2F3FE",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 9,
    marginTop: 0,
  },
  cardDetailsBtnText: {
    color: "#6C63FF",
    fontWeight: "bold",
    fontSize: 15,
    marginRight: 7,
    letterSpacing: 0.5,
  },
});
