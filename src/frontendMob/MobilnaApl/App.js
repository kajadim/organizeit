import "react-native-gesture-handler";
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  ActivityIndicator,
  AppState,
  DeviceEventEmitter,
} from "react-native";
import {
  NavigationContainer,
  createNavigationContainerRef,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { jwtDecode } from "jwt-decode";

import LoginScreen from "./screens/LoginScreen";
import RegisterScreen from "./screens/RegisterScreen";
import HomeScreen from "./screens/HomeScreen";
import EventDetailsScreen from "./screens/EventDetailsScreen";
import SelectTicketScreen from "./screens/SelectTicketScreen";
import ProfileScreen from "./screens/ProfileScreen";
import TicketSuccess from "./screens/TicketSuccess";
import Notification from "./screens/NotificationScreen";
import ChooseCardType from "./screens/ChooseCardTypeScreen";
import ChooseResources from "./screens/ChooseResources";
import MyEvent from "./screens/MyEvent";
import MyTicket from "./screens/MyTicket";
import Calendar from "./screens/CalendarScreen";
import GoToCart from "./screens/GoToCartScreen";
import ResourceListScreen from "./screens/ResourceListScreen";
import TimeTable from "./screens/TimeTable";

import { LoaderProvider } from "./contexts/LoaderContext";
import { NotificationProvider } from "./contexts/NotificationContext";

const Stack = createNativeStackNavigator();

export const navigationRef = createNavigationContainerRef();

export default function App() {
  const [initialRoute, setInitialRoute] = useState(null);

  // Ref-ovi za tajmere i AppState
  const logoutTimerRef = useRef(null);
  const pollRef = useRef(null);
  const appStateRef = useRef(AppState.currentState);
  const isAuthedRef = useRef(false);

  const clearTimers = () => {
    if (logoutTimerRef.current) {
      clearTimeout(logoutTimerRef.current);
      logoutTimerRef.current = null;
    }
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  const logout = async (reason = "expired") => {
    console.log(`[AutoLogout] Performing logout. reason=${reason}`);
    isAuthedRef.current = false;
    try {
      await AsyncStorage.removeItem("user");
    } catch {}
    clearTimers();

    if (navigationRef.isReady()) {
      const r = navigationRef.getCurrentRoute();
      if (!r || r.name !== "Login") {
        navigationRef.reset({
          index: 0,
          routes: [{ name: "Login", params: { reason } }],
        });
      }
    }
    setInitialRoute("Login");
  };

  const getStoredTokenExp = async () => {
    const saved = await AsyncStorage.getItem("user");
    if (!saved) return null;
    const userObj = JSON.parse(saved);
    const token =
      userObj?.token ?? userObj?.data?.token ?? userObj?.accessToken;
    if (!token) return null;

    try {
      const decoded = jwtDecode(token) || {};
      if (typeof decoded.exp === "number") {
        console.log(
          "[AutoLogout] Decoded exp:",
          decoded.exp,
          "=>",
          new Date(decoded.exp * 1000).toISOString()
        );
        return decoded.exp; // exp u sekundama
      }
      return null;
    } catch {
      return null;
    }
  };

  const scheduleAutoLogout = (expSec) => {
    if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current);

    const nowMs = Date.now();
    const targetMs = expSec * 1000;
    const msUntilExp = Math.max(0, targetMs - nowMs);

    console.log(
      `[AutoLogout] Scheduling timeout in ${msUntilExp}ms ` +
        `(fires at ${new Date(targetMs).toISOString()})`
    );

    logoutTimerRef.current = setTimeout(() => {
      const firedAt = Date.now();
      const drift = firedAt - targetMs;
      console.log(
        `[AutoLogout] TIMEOUT FIRED at ${new Date(firedAt).toISOString()} ` +
          `(expected ${new Date(
            targetMs
          ).toISOString()}, drift=${drift}ms, appState=${
            AppState.currentState
          })`
      );
      logout("expired");
    }, msUntilExp);
  };

  const checkAndSchedule = async () => {
    try {
      const exp = await getStoredTokenExp();
      const nowSec = Math.floor(Date.now() / 1000);

      if (!exp) {
        console.log(
          "[AutoLogout] No token/exp — staying on Login if already there"
        );
        isAuthedRef.current = false;
        return false;
      }
      if (exp <= nowSec) {
        console.log("[AutoLogout] Token already expired");
        if (isAuthedRef.current) {
          await logout("expired");
        }
        isAuthedRef.current = false;
        return false;
      }

      console.log(
        `[AutoLogout] Token valid. secondsLeft=${
          exp - nowSec
        } (exp=${exp}, now=${nowSec})`
      );
      isAuthedRef.current = true;
      scheduleAutoLogout(exp);
      return true;
    } catch (e) {
      console.log(">>> Greška pri proveri tokena:", e);
      if (isAuthedRef.current) await logout("no-token");
      isAuthedRef.current = false;
      return false;
    }
  };

  useEffect(() => {
    (async () => {
      const ok = await checkAndSchedule();
      setInitialRoute(ok ? "Home" : "Login");
    })();

    const onLogin = DeviceEventEmitter.addListener("auth:login", () => {
      console.log(
        "[AutoLogout] Received auth:login — scheduling based on fresh token"
      );
      checkAndSchedule();
    });

    const onLogout = DeviceEventEmitter.addListener("auth:logout", () => {
      console.log("[AutoLogout] Received auth:logout — performing logout");
      logout("manual");
    });

    const sub = AppState.addEventListener("change", (next) => {
      if (
        appStateRef.current.match(/inactive|background/) &&
        next === "active"
      ) {
        console.log("[AutoLogout] App came to foreground — re-check schedule");
        checkAndSchedule();
      }
      appStateRef.current = next;
    });

    pollRef.current = setInterval(() => {
      if (!isAuthedRef.current) {
        return;
      }
      console.log("[AutoLogout] Periodic check (60s)...");
      checkAndSchedule();
    }, 60_000);

    return () => {
      sub.remove();
      clearTimers();
      onLogin.remove();
      onLogout.remove();
    };
  }, []);

  if (!initialRoute) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <LoaderProvider>
      <NotificationProvider>
        <NavigationContainer ref={navigationRef}>
          <Stack.Navigator
            initialRouteName={initialRoute}
            screenOptions={{ headerShown: false }}
          >
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="EventDetails" component={EventDetailsScreen} />
            <Stack.Screen name="SelectTicket" component={SelectTicketScreen} />
            <Stack.Screen name="ProfileScreen" component={ProfileScreen} />
            <Stack.Screen name="TicketSuccess" component={TicketSuccess} />
            <Stack.Screen name="Notification" component={Notification} />
            <Stack.Screen name="ChooseCardType" component={ChooseCardType} />
            <Stack.Screen name="ChooseResources" component={ChooseResources} />
            <Stack.Screen name="MyEvent" component={MyEvent} />
            <Stack.Screen name="MyTicket" component={MyTicket} />
            <Stack.Screen name="GoToCart" component={GoToCart} />
            <Stack.Screen name="Calendar" component={Calendar} />
            <Stack.Screen name="TimeTable" component={TimeTable} />
            <Stack.Screen
              name="ResourceListScreen"
              component={ResourceListScreen}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </NotificationProvider>
    </LoaderProvider>
  );
}
