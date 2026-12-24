import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { useRef, useState } from "react";
import {
  Image,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { showAlert } from "../services/alert";

interface PhotoCaptureProps {
  value: string | null;
  onChange: (photo: string | null) => void;
}

export default function PhotoCapture({ value, onChange }: PhotoCaptureProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [isTaking, setIsTaking] = useState(false);
  const [gallerySettingsRequired, setGallerySettingsRequired] = useState(false);

  // Open camera
  const openCamera = async () => {
    try {
      if (!permission?.granted) {
        const result = await requestPermission();

        if (!result.granted) {
          showAlert(
            "Camera permission needed",
            "Please allow camera access to take a profile photo."
          );
          return;
        }
      }

      setCameraOpen(true);
    } catch {
      showAlert("Error", "Could not access the camera.");
    }
  };

  // Capture photo
  const takePhoto = async () => {
    if (!cameraRef.current || isTaking) return;

    setIsTaking(true);

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.2,
        base64: true,
      });

      if (photo?.base64) {
        onChange(`data:image/jpeg;base64,${photo.base64}`);
      }

      setCameraOpen(false);
    } catch {
      showAlert("Error", "Could not take the photo.");
    } finally {
      setIsTaking(false);
    }
  };

  // Choose photo from gallery
  const chooseFromLibrary = async () => {
    try {
      let permissionResult =
        await ImagePicker.getMediaLibraryPermissionsAsync();

      if (!permissionResult.granted) {
        permissionResult =
          await ImagePicker.requestMediaLibraryPermissionsAsync();
      }

      if (!permissionResult.granted) {
        setGallerySettingsRequired(!permissionResult.canAskAgain);

        showAlert(
          "Gallery permission needed",
          permissionResult.canAskAgain
            ? "Please allow gallery access to select a profile photo."
            : "Gallery permission is permanently denied. Open Settings and allow photo access."
        );

        return;
      }

      setGallerySettingsRequired(false);

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.2,
        base64: true,
      });

      if (!result.canceled && result.assets[0]?.base64) {
        onChange(`data:image/jpeg;base64,${result.assets[0].base64}`);
      }
    } catch {
      showAlert("Error", "Could not open the photo library.");
    }
  };

  const cameraBlocked =
    permission?.granted === false && permission?.canAskAgain === false;

  // Camera screen
  if (cameraOpen) {
    return (
      <View style={styles.container}>
        <Text style={styles.label}>Profile Photo</Text>

        <CameraView ref={cameraRef} style={styles.camera} facing="front" />

        <View style={styles.row}>
          <Pressable
            style={[styles.primary, isTaking && styles.disabled]}
            onPress={takePhoto}
            disabled={isTaking}
          >
            <Text style={styles.primaryText}>
              {isTaking ? "Capturing..." : "Capture"}
            </Text>
          </Pressable>

          <Pressable
            style={styles.secondary}
            onPress={() => setCameraOpen(false)}
          >
            <Text>Cancel</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // Photo selection screen
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Profile Photo</Text>

      <View style={styles.row}>
        {value ? (
          <Image source={{ uri: value }} style={styles.preview} />
        ) : (
          <View style={[styles.preview, styles.placeholder]}>
            <Text>No photo</Text>
          </View>
        )}

        <View style={styles.column}>
          <Pressable style={styles.primary} onPress={openCamera}>
            <Text style={styles.primaryText}>
              {value ? "Retake Photo" : "Take Photo"}
            </Text>
          </Pressable>

          <Pressable style={styles.primary} onPress={chooseFromLibrary}>
            <Text style={styles.primaryText}>Choose from Library</Text>
          </Pressable>

          {(cameraBlocked || gallerySettingsRequired) && (
            <Pressable
              style={styles.secondary}
              onPress={() => Linking.openSettings()}
            >
              <Text>Open Settings</Text>
            </Pressable>
          )}

          {value && (
            <Pressable style={styles.secondary} onPress={() => onChange(null)}>
              <Text>Remove</Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  column: {
    flex: 1,
    gap: 8,
  },
  camera: {
    height: 300,
    marginBottom: 12,
  },
  preview: {
    width: 88,
    height: 88,
    borderRadius: 44,
  },
  placeholder: {
    backgroundColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  primary: {
    backgroundColor: "#0D9488",
    padding: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  primaryText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  secondary: {
    backgroundColor: "#F0F4F8",
    padding: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  disabled: {
    opacity: 0.5,
  },
});