import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  DeviceEventEmitter,
} from "react-native";
import Icon from "react-native-vector-icons/FontAwesome";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLoader } from "../contexts/LoaderContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "@env";
//import Constants from "expo-constants";
//const { API_URL } = Constants.expoConfig.extra;

const PASSWORD_REGEX =
  /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_\-+=\[\]{};':"\\|,.<>/?]).{8,}$/;

const RegisterScreen = ({ navigation }) => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [message, setMessage] = useState("");
  const [msgType, setMsgType] = useState("error");
  const { setLoading } = useLoader();

  const handleSignUp = async () => {
    setMessage("");
    setMsgType("error");

    if (!fullName || !email || !password || !confirmPassword) {
      setMessage("All fields are required.");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setMessage("Please enter a valid email.");
      return;
    }
    if (!PASSWORD_REGEX.test(password)) {
      setMessage(
        "The password must contain minimum 8 characters, at least 1 capital letter, 1 number and 1 special character."
      );
      return;
    }
    if (password !== confirmPassword) {
      setMessage("Passwords do not match..");
      return;
    }

    const ime = fullName.split(" ")[0];
    const prezime = fullName.split(" ").slice(1).join(" ") || "-";

    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/Auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: ime,
          surname: prezime,
          email: email,
          password: password,
          role: "user",
          balance: 0,
          userTicket: [],
        }),
      });

      if (response.ok) {
        const user = await response.json();
        await AsyncStorage.setItem("user", JSON.stringify(user));
        DeviceEventEmitter.emit("auth:login");

        setTimeout(() => {
          navigation.reset({ index: 0, routes: [{ name: "Home" }] });
        }, 400);
      } else {
        const text = await response.text();
        setMsgType("error");
        setMessage(text || "Registration failed.");
      }
    } catch (error) {
      setMsgType("error");
      setMessage("Server connection error.");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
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
            <Text style={styles.title}>Sign up</Text>

            {/* Polja */}
            <View style={styles.inputWrapper}>
              <Icon name="user" size={20} color="#666" style={styles.icon} />
              <TextInput
                style={styles.input}
                placeholder="Full name"
                value={fullName}
                onChangeText={setFullName}
                placeholderTextColor="#666"
                returnKeyType="next"
              />
            </View>

            <View style={styles.inputWrapper}>
              <Icon
                name="envelope"
                size={20}
                color="#666"
                style={styles.icon}
              />
              <TextInput
                style={styles.input}
                placeholder="example@email.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                placeholderTextColor="#666"
                autoCapitalize="none"
                returnKeyType="next"
              />
            </View>

            <View style={styles.inputWrapper}>
              <Icon name="lock" size={20} color="#666" style={styles.icon} />
              <TextInput
                style={styles.input}
                placeholder="Your password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPwd}
                placeholderTextColor="#666"
                returnKeyType="next"
                autoCapitalize="none"
                textContentType="newPassword"
                autoComplete="password-new"
              />
              <TouchableOpacity onPress={() => setShowPwd(!showPwd)}>
                <Icon
                  name={showPwd ? "eye-slash" : "eye"}
                  size={20}
                  color="#666"
                />
              </TouchableOpacity>
            </View>

            <View style={styles.inputWrapper}>
              <Icon name="lock" size={20} color="#666" style={styles.icon} />
              <TextInput
                style={styles.input}
                placeholder="Confirm password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirmPwd}
                placeholderTextColor="#666"
                returnKeyType="done"
                autoCapitalize="none"
                textContentType="newPassword"
                autoComplete="password-new"
              />
              <TouchableOpacity
                onPress={() => setShowConfirmPwd(!showConfirmPwd)}
              >
                <Icon
                  name={showConfirmPwd ? "eye-slash" : "eye"}
                  size={20}
                  color="#666"
                />
              </TouchableOpacity>
            </View>

            {/* Poruka o grešci ili uspehu */}
            {message ? (
              <Text
                style={[
                  styles.message,
                  msgType === "error" ? styles.errorText : styles.successText,
                ]}
              >
                {message}
              </Text>
            ) : null}

            {/* Dugme */}
            <TouchableOpacity style={styles.button} onPress={handleSignUp}>
              <Text style={styles.buttonText}>SIGN UP</Text>
              <View style={styles.circle}>
                <Icon name="sign-in" size={16} color="#fff" />
              </View>
            </TouchableOpacity>

            <Text style={styles.footerText}>
              Already have an account?{" "}
              <Text
                style={styles.signInLink}
                onPress={() => navigation.navigate("Login")}
              >
                Sign in
              </Text>
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default RegisterScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    paddingHorizontal: 30,
    paddingTop: 80,
  },
  logo: { width: 120, height: 120, resizeMode: "contain", marginBottom: 30 },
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
  arrow: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  footerText: { marginTop: 20, color: "#444" },
  signInLink: { color: "#2563eb", fontWeight: "600" },
  message: {
    alignSelf: "stretch",
    textAlign: "center",
    fontSize: 15,
    paddingVertical: 10,
    paddingHorizontal: 10,
    marginTop: -7,
    marginBottom: 12,
  },
  errorText: { color: "#C23929", backgroundColor: "#ffebeb", borderRadius: 6 },
  successText: {
    color: "#18a352",
    backgroundColor: "#d2ffe2",
    borderRadius: 6,
  },
});
