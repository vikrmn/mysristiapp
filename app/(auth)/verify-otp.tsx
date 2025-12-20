import { useState } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useUserStore } from "@/store/useUserStore";

const API = "https://otp-backend-geog.onrender.com";

export default function VerifyOtp() {
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { signUp } = useUserStore();
  const { email, password, username } = useLocalSearchParams<{
    email: string;
    password: string;
    username: string;
  }>();

  const verifyOtp = async () => {
    if (otp.length !== 6) {
      Alert.alert("Error", "Enter 6 digit OTP");
      return;
    }

    try {
      setLoading(true);

      const res = await fetch(`${API}/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });

      if (!res.ok) throw new Error();
      
      await signUp(email, password, username);

      Alert.alert("Success", "Account created successfully", [
        {
          text: "Continue",
          onPress: () => router.replace("/(tabs)"),
        },
      ]);
    } catch {
      Alert.alert("Error", "Invalid or expired OTP");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Enter OTP</Text>
      <Text style={styles.subtitle}>Sent to {email}</Text>

      <TextInput
        style={styles.otpInput}
        keyboardType="number-pad"
        maxLength={6}
        value={otp}
        onChangeText={setOtp}
        textAlign="center"
      />

      <Pressable style={styles.button} onPress={verifyOtp}>
        <Text>{loading ? "Verifying..." : "Verify OTP"}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 24, marginBottom: 10 },
  subtitle: { color: "#666", marginBottom: 20 },
  otpInput: {
    width: 200,
    borderWidth: 1,
    padding: 15,
    fontSize: 20,
    letterSpacing: 10,
    borderRadius: 10,
    marginBottom: 20,
  },
  button: {
    backgroundColor: "#eec33d",
    padding: 12,
    borderRadius: 10,
    width: 200,
    alignItems: "center",
  },
});
