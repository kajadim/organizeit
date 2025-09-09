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

    setLoading(true);

    // 1) Login sa timeout-om
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 12000); // 12s timeout

    try {
      const res = await fetch(`${API_URL}/Auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: pwd }),
        signal: controller.signal,
      });
      clearTimeout(t);

      // Ako backend vraća tekst/JSON s opisom greške – iskoristi ga
      if (!res.ok) {
        let serverMsg = "Incorrect email or password.";
        try {
          const maybeJson = await res.json();
          if (maybeJson?.message) serverMsg = maybeJson.message;
        } catch {
          // ako nije JSON, pokušaj kao text
          try {
            const txt = await res.text();
            if (txt) serverMsg = txt;
          } catch {}
        }
        setMsgColor("#ff3333");
        setMessage(serverMsg);
        return;
      }

      // 2) Uspesan login: sačuvaj user-a
      const userObj = await res.json();
      await AsyncStorage.setItem("user", JSON.stringify(userObj));

      // 3) Fire-and-forget post-login (ne blokira UI, ne ruši poruku)
      (async () => {
        try {
          await fetchNotifications();
        } catch (e) {
          console.warn("fetchNotifications failed:", e);
        }
        try {
          await restartHub?.();
        } catch (e) {
          console.warn("restartHub failed:", e);
        }
        DeviceEventEmitter.emit("auth:login");
      })();

      // 4) Navigacija odmah (bez setTimeout)
      navigation.reset({ index: 0, routes: [{ name: "Home" }] });
    } catch (err) {
      clearTimeout(t);
      // Razlikuj abort vs. mrežnu grešku
      const isAbort = err?.name === "AbortError";
      setMsgColor("#ff3333");
      setMessage(
        isAbort ? "Request timed out. Try again." : "Server connection error."
      );
      console.warn("Login error:", err);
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
