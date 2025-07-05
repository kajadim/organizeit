import React, { useState } from "react";
import {
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Switch,
} from "react-native";
import Icon from "react-native-vector-icons/FontAwesome";

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [remember, setRemember] = useState(false);

  const handleLogin = async () => {
    if (!email || !pwd) {
      alert("Unesite email i lozinku.");
      return;
    }

    try {
      const response = await fetch("http://192.168.1.133:7155/api/Auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email,
          password: pwd,
        }),
      });

      if (response.ok) {
        alert("Uspešna prijava!");
        navigation.navigate("Home"); // zameni "Home" ako koristiš drugi screen
      } else {
        const text = await response.text();
        alert(text || "Pogrešan email ili lozinka.");
      }
    } catch (error) {
      alert("Greška pri povezivanju sa serverom.");
      console.error(error);
    }
  };

  return (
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
          value={email}
          onChangeText={setEmail}
          placeholderTextColor="#666"
        />
      </View>

      {/* Password */}
      <View style={styles.inputWrapper}>
        <Icon name="lock" size={20} color="#666" style={styles.icon} />
        <TextInput
          style={styles.input}
          placeholder="Your password"
          secureTextEntry
          value={pwd}
          onChangeText={setPwd}
          placeholderTextColor="#666"
        />
      </View>

      {/* Remember me */}
      <View style={styles.remember}>
        <Switch
          value={remember}
          onValueChange={setRemember}
          trackColor={{ false: "#ccc", true: "#3D56F0" }}
        />
        <Text style={styles.rememberText}>Remember Me</Text>
      </View>

      {/* Sign In button */}
      <TouchableOpacity style={styles.button} onPress={handleLogin}>
        <Text style={styles.buttonText}>SIGN IN</Text>
        <View style={styles.circle}>
          <Icon name="sign-in" size={16} color="#fff" />
        </View>
      </TouchableOpacity>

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
  icon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: 45,
    color: "#000",
  },
  remember: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginBottom: 10,
  },
  rememberText: {
    marginLeft: 8,
    color: "#444",
  },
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
  buttonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
  },
  circle: {
    backgroundColor: "#3D56F0",
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
  },
  footerText: {
    marginTop: 20,
    color: "#444",
  },
  signInLink: {
    color: "#2563eb",
    fontWeight: "600",
  },
});
