import { CameraView, useCameraPermissions } from "expo-camera";
import { router } from "expo-router";
import { useRef } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const ID_PATTERN = /^\d{2}-\d{5}-\d$/;

export default function ScanIdScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  // useRef updates immediately, so one code is accepted only once
  const scannedRef = useRef(false);

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    if (scannedRef.current) return;

    const id = data.trim();

    // Ignore codes that are not NN-NNNNN-N
    if (!ID_PATTERN.test(id)) return;

    scannedRef.current = true;

    // Go back to the existing form, so typed data and photo are kept
    router.dismissTo({
      pathname: "/(tabs)/add-student",
      params: { scannedId: id },
    });
  };

  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text>Checking camera permission...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.title}>Camera Permission Required</Text>
        <Text style={styles.description}>
          Allow camera access to scan the Student ID.
        </Text>

        {permission.canAskAgain ? (
          <Pressable style={styles.button} onPress={requestPermission}>
            <Text style={styles.buttonText}>Allow Camera</Text>
          </Pressable>
        ) : (
          <Pressable style={styles.button} onPress={() => Linking.openSettings()}>
            <Text style={styles.buttonText}>Open Settings</Text>
          </Pressable>
        )}

        <Pressable style={styles.cancelButton} onPress={() => router.back()}>
          <Text>Cancel</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Scan Student ID</Text>
      <Text style={styles.description}>
        Place the QR code inside the camera view.
      </Text>

      <CameraView
        style={styles.camera}
        facing="back"
        onBarcodeScanned={handleBarcodeScanned}
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
      />

      <Text style={styles.instruction}>
        Only a Student ID like 22-12345-1 is accepted.
      </Text>

      <Pressable style={styles.cancelButton} onPress={() => router.back()}>
        <Text>Cancel</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    padding: 20,
  },
  center: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    gap: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 8,
    textAlign: "center",
  },
  description: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    marginBottom: 20,
  },
  camera: {
    width: "100%",
    height: 400,
    borderRadius: 12,
    overflow: "hidden",
  },
  instruction: {
    textAlign: "center",
    color: "#64748B",
    marginTop: 16,
    marginBottom: 20,
  },
  button: {
    backgroundColor: "#0D9488",
    padding: 14,
    borderRadius: 10,
    minWidth: 160,
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  cancelButton: {
    backgroundColor: "#F0F4F8",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    minWidth: 120,
  },
});