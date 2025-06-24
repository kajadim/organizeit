import { Feather, MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Image,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPwd, setShowPwd] = useState(false);

  const router = useRouter();

  return (
    <View style={styles.container}>
      <Image
        source={require("../assets/images/logo.png")}
        style={styles.logo}
      />
      <Text style={styles.title}>Sign in</Text>

      <View style={styles.inputWrap}>
        <Feather name="mail" size={18} color="#807A7A" style={styles.icon} />
        <TextInput
          style={styles.input}
          placeholder="example@mail.com"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
      </View>

      <View style={styles.inputWrap}>
        <Feather name="lock" size={18} color="#807A7A" style={styles.icon} />
        <TextInput
          style={styles.input}
          placeholder="Your password"
          secureTextEntry={!showPwd}
          value={pwd}
          onChangeText={setPwd}
        />
        <TouchableOpacity onPress={() => setShowPwd(!showPwd)}>
          <MaterialIcons
            name={showPwd ? "visibility" : "visibility-off"}
            size={20}
            color="#807A7A"
          />
        </TouchableOpacity>
      </View>

      <View style={styles.remember}>
        <Switch
          value={remember}
          onValueChange={setRemember}
          trackColor={{ false: "#ccc", true: "#4F46E5" }}
        />
        <Text style={styles.rememberText}>Remember Me</Text>
      </View>

      <TouchableOpacity style={styles.btn}>
        <Text style={styles.btnText}>SIGN IN</Text>
        <Feather name="arrow-right" size={18} color="#fff" />
      </TouchableOpacity>

      <View style={styles.linkRow}>
        <Text style={{ color: "#444" }}>Don't have an account? </Text>
        <TouchableOpacity onPress={() => router.replace("/signin")}>
          <Text style={styles.link}>Sign up</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const base = {
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    paddingHorizontal: 12,
    marginVertical: 6,
    width: "100%",
  },
  input: { flex: 1, paddingVertical: 10 },
  icon: { marginRight: 6 },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#111F4D",
    paddingVertical: 14,
    borderRadius: 16,
    width: "100%",
    marginTop: 26,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
  },
  btnText: { color: "#fff", fontWeight: "700", marginRight: 6 },
};
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    padding: 24,
    alignItems: "center",
  },
  logo: { width: 140, height: 140, marginTop: 60, marginBottom: 30 },
  title: {
    alignSelf: "flex-start",
    fontSize: 22,
    fontWeight: "600",
    marginBottom: 14,
    color: "#111827",
  },
  ...base,
  remember: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginTop: 6,
  },
  rememberText: { marginLeft: 8, color: "#111827" },
  linkRow: { flexDirection: "row", marginTop: 28 },
  link: { color: "#4F46E5", fontWeight: "600" },
});
