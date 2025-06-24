import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Image, StyleSheet, View } from "react-native";

export default function Splash() {
  const router = useRouter();

  useEffect(() => {
    const t = setTimeout(() => {
      router.replace("/signin");
    }, 3000);
    return () => clearTimeout(t);
  }, []);

  return (
    <View style={styles.center}>
      <Image
        source={require("../assets/images/splash.png")}
        style={{ width: 300, height: 300 }}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#bbb",
  },
});
