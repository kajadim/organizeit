import React, { useState } from "react";
import {
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  DeviceEventEmitter,
} from "react-native";
import { API_URL } from "@env";
//import Constants from "expo-constants";
//const { API_URL } = Constants.expoConfig.extra;

import Icon from "react-native-vector-icons/FontAwesome";
import { useLoader } from "../contexts/LoaderContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNotification } from "../contexts/NotificationContext";

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [message, setMessage] = useState("");
  const [msgColor, setMsgColor] = useState("#34c759");
  const { setLoading } = useLoader();
  const { fetchNotifications } = useNotification();

  const handleLogin = async () => {
    setMessage("");
    if (!email || !pwd) {
      setMessage("Please enter email and password.");
      setMsgColor("#ff3333");
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/Auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: pwd }),
      });

      if (response.ok) {
        const userObj = await response.json();
        await AsyncStorage.setItem("user", JSON.stringify(userObj));

        await fetchNotifications();
        DeviceEventEmitter.emit("auth:login");

        setTimeout(() => {
          setMessage("");
          navigation.reset({ index: 0, routes: [{ name: "Home" }] });
        }, 100);
      } else {
        const text = await response.text();
        setMessage("Incorrect email or password.");
        setMsgColor("#ff3333");
      }
    } catch (error) {
      setMessage("Server connection error.");
      setMsgColor("#ff3333");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#fff" }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        style={{ flex: 1, backgroundColor: "#fff" }}
        contentContainerStyle={{
          flexGrow: 1,
          backgroundColor: "#fff",
          paddingBottom: 20,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.container}>
          <Image source={require("../assets/logo.png")} style={styles.logo} />

          <Text style={styles.title}>Sign in</Text>

          {/* Email */}
          <View style={styles.inputWrapper}>
            <Icon name="envelope" size={20} color="#666" style={styles.icon} />
            <TextInput
              style={styles.input}
              placeholder="example@mail.com"
              keyboardType="email-address"
              autoCapitalize="none"
              returnKeyType="next"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                setMessage("");
              }}
              placeholderTextColor="#666"
            />
          </View>

          {/* Password */}
          <View style={styles.inputWrapper}>
            <Icon name="lock" size={20} color="#666" style={styles.icon} />
            <TextInput
              style={styles.input}
              placeholder="Your password"
              secureTextEntry={!showPwd}
              returnKeyType="done"
              value={pwd}
              onChangeText={(text) => {
                setPwd(text);
                setMessage("");
              }}
              placeholderTextColor="#666"
            />
            <TouchableOpacity onPress={() => setShowPwd(!showPwd)}>
              <Icon
                name={showPwd ? "eye-slash" : "eye"}
                size={20}
                color="#666"
              />
            </TouchableOpacity>
          </View>

          {/* Sign In button */}
          <TouchableOpacity style={styles.button} onPress={handleLogin}>
            <Text style={styles.buttonText}>SIGN IN</Text>
            <View style={styles.circle}>
              <Icon name="sign-in" size={16} color="#fff" />
            </View>
          </TouchableOpacity>

          {/* Poruka za korisnika */}
          {message !== "" && (
            <Text
              style={{
                color: msgColor,
                fontWeight: "600",
                marginTop: 14,
                fontSize: 15,
                textAlign: "center",
              }}
            >
              {message}
            </Text>
          )}

          {/* Link to Register */}
          <Text style={styles.footerText}>
            Don’t have an account?{" "}
            <Text
              style={styles.signInLink}
              onPress={() => navigation.navigate("Register")}
            >
              Sign up
            </Text>
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    paddingHorizontal: 30,
    paddingTop: 80,
  },
  logo: {
    width: 120,
    height: 120,
    resizeMode: "contain",
    marginBottom: 30,
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    alignSelf: "flex-start",
    marginBottom: 20,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    borderColor: "#ddd",
    borderWidth: 1,
    borderRadius: 10,
    marginBottom: 15,
    backgroundColor: "#f9f9f9",
    paddingHorizontal: 10,
  },
  icon: { marginRight: 10 },
  input: { flex: 1, height: 45, color: "#000" },
  button: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#112C4E",
    paddingVertical: 14,
    paddingHorizontal: 25,
    borderRadius: 10,
    marginTop: 10,
    width: "100%",
    justifyContent: "center",
  },
  buttonText: { color: "#fff", fontWeight: "600", fontSize: 16 },
  circle: {
    backgroundColor: "#3D56F0",
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
  },
  footerText: { marginTop: 20, color: "#444" },
  signInLink: { color: "#2563eb", fontWeight: "600" },
});
