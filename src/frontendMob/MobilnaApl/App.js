import "react-native-gesture-handler";
import React, { useEffect, useState } from "react";
import { View, ActivityIndicator } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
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

export default function App() {
  const [initialRoute, setInitialRoute] = useState(null);

  useEffect(() => {
    const checkToken = async () => {
      try {
        const saved = await AsyncStorage.getItem("user");
        if (!saved) {
          setInitialRoute("Login");
          return;
        }

        const userObj = JSON.parse(saved);

        const token =
          userObj?.token ?? userObj?.data?.token ?? userObj?.accessToken;

        if (!token) {
          await AsyncStorage.removeItem("user");
          setInitialRoute("Login");
          return;
        }

        const { exp } = jwtDecode(token) || {};
        console.log(">>> Token exp:", exp);

        const nowSec = Math.floor(Date.now() / 1000);
        console.log(">>> Current time:", nowSec);

        if (exp && exp > nowSec) {
          console.log(">>> Token VALID, sve radi i prebacuje na Home");
          setInitialRoute("Home");
        } else {
          console.log(">>> Token EXPIRED, go to Login");
          await AsyncStorage.removeItem("user");
          setInitialRoute("Login");
        }
      } catch (e) {
        console.log(">>> Error decoding token:", e);
        setInitialRoute("Login");
      }
    };

    checkToken();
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
        <NavigationContainer>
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
