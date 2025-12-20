import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";

const API = "https://otp-backend-geog.onrender.com";

export default function SendOtp() {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const { email, password, username } = useLocalSearchParams<{
    email: string;
    password: string;
    username: string;
  }>();

  const sendOtp = async () => {
    if (!email) {
      Alert.alert("Error", "Email missing");
      return;
    }

    try {
      setLoading(true);

      const res = await fetch(`${API}/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (!res.ok) throw new Error();

      router.push({
        pathname: "/verify-otp",
        params: { email, password, username },
      });

    } catch {
      Alert.alert("Error", "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Verify Email</Text>

      <Text style={styles.emailText}>{email}</Text>

      <Pressable style={styles.button} onPress={sendOtp}>
        <Text>{loading ? "Sending..." : "Send OTP"}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 24, marginBottom: 10 },
  emailText: { fontSize: 16, marginBottom: 20, color: "#333" },
  button: {
    backgroundColor: "#eec33d",
    padding: 12,
    borderRadius: 10,
    width: 300,
    alignItems: "center",
  },
});
