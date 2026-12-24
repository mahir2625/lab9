
import * as Location from "expo-location";
import { useState } from "react";
import {
    ActivityIndicator,
    Linking,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { showAlert } from "../services/alert";

interface LocationData {
    label: string;
    latitude: number;
    longitude: number;
}

interface LocationFieldProps {
    value: LocationData | null;
    onChange: (location: LocationData) => void;
}

export default function LocationField({
    value,
    onChange,
}: LocationFieldProps) {
    const [permission, requestPermission] =
        Location.useForegroundPermissions();

    const [isLoading, setIsLoading] = useState(false);

    const detectLocation = async () => {
        try {
            let granted = permission?.granted ?? false;

            if (!granted) {
                const result = await requestPermission();
                granted = result.granted;
            }

            if (!granted) {
                showAlert(
                    "Location permission needed",
                    "Allow location access in your device settings."
                );
                return;
            }

            setIsLoading(true);

            const position = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
            });

            const { latitude, longitude } = position.coords;

            let label = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

            try {
                const [place] = await Location.reverseGeocodeAsync({
                    latitude,
                    longitude,
                });

                const city =
                    place?.city ??
                    place?.subregion ??
                    place?.region;

                if (city) {
                    label = place.country
                        ? `${city}, ${place.country}`
                        : city;
                }
            } catch {
                // Coordinates will be used if reverse geocoding fails.
            }

            onChange({
                label,
                latitude,
                longitude,
            });
        } catch {
            showAlert(
                "Error",
                "Could not get your location. Check whether location services are turned on."
            );
        } finally {
            setIsLoading(false);
        }
    };

    const openInMaps = async () => {
        if (!value) return;

        const url = `https://www.google.com/maps/search/?api=1&query=${value.latitude},${value.longitude}`;

        try {
            await Linking.openURL(url);
        } catch {
            showAlert("Error", "Could not open Maps.");
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.label}>Location</Text>

            <View style={styles.row}>
                <Pressable
                    style={styles.button}
                    onPress={detectLocation}
                    disabled={isLoading}
                >
                    {isLoading ? (
                        <ActivityIndicator color="#FFFFFF" />
                    ) : (
                        <Text style={styles.buttonText}>
                            Use My Location
                        </Text>
                    )}
                </Pressable>

                <Text style={[styles.value, !value && styles.empty]}>
                    {value?.label || "Not set"}
                </Text>
            </View>

            {value && (
                <>
                    <Text style={styles.coordinates}>
                        Latitude: {value.latitude}
                    </Text>

                    <Text style={styles.coordinates}>
                        Longitude: {value.longitude}
                    </Text>

                    <Pressable
                        style={styles.mapButton}
                        onPress={openInMaps}
                    >
                        <Text style={styles.mapButtonText}>
                            Open in Maps
                        </Text>
                    </Pressable>
                </>
            )}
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
        color: "#0D1F4E",
        marginBottom: 8,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    button: {
        backgroundColor: "#0D9488",
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 10,
        minWidth: 140,
        alignItems: "center",
    },
    buttonText: {
        color: "#FFFFFF",
        fontWeight: "700",
        fontSize: 13,
    },
    value: {
        flex: 1,
        fontSize: 14,
        color: "#0D1F4E",
    },
    empty: {
        color: "#94A3B8",
    },
    coordinates: {
        fontSize: 12,
        color: "#64748B",
        marginTop: 6,
    },
    mapButton: {
        backgroundColor: "#2563EB",
        padding: 11,
        borderRadius: 10,
        alignItems: "center",
        marginTop: 10,
    },
    mapButtonText: {
        color: "#FFFFFF",
        fontSize: 13,
        fontWeight: "700",
    },
});
