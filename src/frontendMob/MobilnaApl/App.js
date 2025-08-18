import "react-native-gesture-handler";
import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LoginScreen from "./screens/LoginScreen";
import RegisterScreen from "./screens/RegisterScreen";
import HomeScreen from "./screens/HomeScreen";
import EventDetailsScreen from "./screens/EventDetailsScreen";
import SelectTicketScreen from "./screens/SelectTicketScreen";
import ProfileScreen from "./screens/ProfileScreen";
import TicketSuccess from "./screens/TicketSuccess";
import Notification from "./screens/NotificationScreen";
import { LoaderProvider } from "./contexts/LoaderContext";
import { NotificationProvider } from "./contexts/NotificationContext";
import ChooseCardType from "./screens/ChooseCardTypeScreen";
import ChooseResources from "./screens/ChooseResources";
import MyEvent from "./screens/MyEvent";
import MyTicket from "./screens/MyTicket";
import Calendar from "./screens/CalendarScreen";
import GoToCart from "./screens/GoToCartScreen";
import ResourceListScreen from "./screens/ResourceListScreen";
import TimeTable from "./screens/TimeTable";

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <LoaderProvider>
      <NotificationProvider>
        <NavigationContainer>
          <Stack.Navigator
            initialRouteName="Login"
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
