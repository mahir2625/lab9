import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { useStudents } from "../context/students-context";
import { api } from "../services/api";
import { showAlert } from "../services/alert";
import { Student } from "../data/students";
import FormField from "./form-field";
import PhotoCapture from "./photo-capture";
import LocationField from "./location-field";

interface FormData {
    name: string;
    studentId: string;
    department: string;
    bio: string;
    skillsText: string;
}

interface FormErrors {
    name?: string;
    studentId?: string;
    department?: string;
    bio?: string;
}

function validateForm(data: FormData): FormErrors {
    const newErrors: FormErrors = {};

    if (data.name.trim().length === 0) {
        newErrors.name = "Name is required.";
    } else if (data.name.trim().length < 3) {
        newErrors.name = "Name must be at least 3 characters.";
    }

    const idPattern = /^\d{2}-\d{5}-\d$/;

    if (data.studentId.trim().length === 0) {
        newErrors.studentId = "Student ID is required.";
    } else if (!idPattern.test(data.studentId.trim())) {
        newErrors.studentId = "Format must be NN-NNNNN-N (e.g. 22-12345-1).";
    }

    if (data.department.trim().length === 0) {
        newErrors.department = "Department is required.";
    }

    if (data.bio.trim().length === 0) {
        newErrors.bio = "Bio is required.";
    } else if (data.bio.trim().length < 10) {
        newErrors.bio = "Bio must be at least 10 characters.";
    }

    return newErrors;
}

export default function AddStudentForm() {
    const { dispatch } = useStudents();

    const params = useLocalSearchParams<{
        scannedId?: string;
    }>();

    const [formData, setFormData] = useState<FormData>({
        name: "",
        studentId: "",
        department: "",
        bio: "",
        skillsText: "",
    });

    const [errors, setErrors] = useState<FormErrors>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [photo, setPhoto] = useState<string | null>(null);
    const [location, setLocation] = useState<{
        label: string;
        latitude: number;
        longitude: number;
    } | null>(null);

    const [touched, setTouched] = useState<Record<string, boolean>>({});
    const [submitAttempted, setSubmitAttempted] = useState(false);
    const [submitTrigger, setSubmitTrigger] = useState(false);

    // Receive scanned Student ID
    useEffect(() => {
        if (params.scannedId) {
            updateField("studentId", params.scannedId);

            setTouched((prev) => ({
                ...prev,
                studentId: true,
            }));

            router.setParams({
                scannedId: undefined,
            });
        }
    }, [params.scannedId]);

    const updateField = (field: keyof FormData, value: string) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const markTouched = (field: keyof FormData) => {
        setTouched((prev) => ({
            ...prev,
            [field]: true,
        }));
    };

    const getFieldError = (field: keyof FormErrors) => {
        return touched[field] || submitAttempted ? errors[field] : undefined;
    };

    useEffect(() => {
        setErrors(validateForm(formData));
    }, [formData]);

    const isFormValid =
        Object.keys(errors).length === 0 &&
        formData.name.trim().length > 0 &&
        formData.studentId.trim().length > 0;

    const handleScanID = () => {
        router.push("/scan-id");
    };

    const handleSubmitPress = () => {
        setTouched((prev) => ({
            ...prev,
            name: true,
            studentId: true,
            department: true,
            bio: true,
        }));

        setSubmitAttempted(true);

        const validationErrors = validateForm(formData);
        setErrors(validationErrors);

        if (Object.keys(validationErrors).length === 0) {
            setIsSubmitting(true);
            setSubmitTrigger(true);
        }
    };

    useEffect(() => {
        if (!submitTrigger) return;

        let cancelled = false;

        api.post<Student>("/students", {
            name: formData.name.trim(),
            studentId: formData.studentId.trim(),
            department: formData.department.trim(),
            bio: formData.bio.trim(),

            skills: formData.skillsText
                .split(",")
                .map((s) => s.trim())
                .filter((s) => s.length > 0),

            avatarUrl: photo ?? undefined,

            // FIX: location is sent as a string, coordinates separately
            location: location?.label,
            latitude: location?.latitude,
            longitude: location?.longitude,
        })
            .then(({ data }) => {
                if (cancelled) return;

                dispatch({
                    type: "ADD_STUDENT",
                    payload: data,
                });

                router.back();
            })
            .catch(() => {
                if (!cancelled) {
                    showAlert(
                        "Error",
                        "Could not save student. Is the server running?"
                    );
                }
            })
            .finally(() => {
                if (cancelled) return;

                setIsSubmitting(false);
                setSubmitTrigger(false);
            });

        return () => {
            cancelled = true;
        };
    }, [submitTrigger]);

    return (
        <ScrollView
            style={styles.container}
            keyboardShouldPersistTaps="handled"
        >
            <Text style={styles.heading}>Join the Directory</Text>

            <Text style={styles.subheading}>
                Fill in your details below to add yourself to StudentDirectory.
            </Text>

            {/* Feature 1: Photo Capture */}
            <PhotoCapture value={photo} onChange={setPhoto} />

            <FormField
                label="Full Name"
                value={formData.name}
                onChangeText={(text) => updateField("name", text)}
                onBlur={() => markTouched("name")}
                placeholder="e.g. Ashraful Haque"
                error={getFieldError("name")}
            />

            {/* Feature 2: Scan Student ID */}
            <Text style={styles.label}>Student ID</Text>

            <View style={styles.studentIdContainer}>
                <View style={styles.studentIdInput}>
                    <FormField
                        label=""
                        value={formData.studentId}
                        onChangeText={(text) => updateField("studentId", text)}
                        onBlur={() => markTouched("studentId")}
                        placeholder="e.g. 22-12345-1"
                        autoCapitalize="none"
                        error={getFieldError("studentId")}
                    />
                </View>

                <Pressable
                    style={styles.scanButton}
                    onPress={handleScanID}
                    disabled={isSubmitting}
                >
                    <Text style={styles.scanButtonText}>Scan ID</Text>
                </Pressable>
            </View>

            <FormField
                label="Department"
                value={formData.department}
                onChangeText={(text) => updateField("department", text)}
                onBlur={() => markTouched("department")}
                placeholder="e.g. Computer Science"
                error={getFieldError("department")}
            />

            {/* Feature 3: Location */}
            <LocationField value={location} onChange={setLocation} />

            <FormField
                label="Bio"
                value={formData.bio}
                onChangeText={(text) => updateField("bio", text)}
                onBlur={() => markTouched("bio")}
                placeholder="A short sentence about yourself..."
                multiline
                error={getFieldError("bio")}
            />

            <FormField
                label="Skills (comma-separated)"
                value={formData.skillsText}
                onChangeText={(text) => updateField("skillsText", text)}
                onBlur={() => markTouched("skillsText")}
                placeholder="e.g. React Native, TypeScript, Figma"
                autoCapitalize="none"
            />

            <Pressable
                style={[styles.button, !isFormValid && styles.buttonDisabled]}
                onPress={handleSubmitPress}
                disabled={!isFormValid || isSubmitting}
            >
                {isSubmitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                ) : (
                    <Text style={styles.buttonText}>Join Directory</Text>
                )}
            </Pressable>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#FFFFFF",
        padding: 20,
    },
    heading: {
        fontSize: 20,
        fontWeight: "800",
        color: "#0D1F4E",
        marginBottom: 4,
    },
    subheading: {
        fontSize: 13,
        color: "#64748B",
        marginBottom: 24,
        lineHeight: 19,
    },
    label: {
        fontSize: 14,
        fontWeight: "600",
        color: "#334155",
        marginBottom: 8,
    },
    studentIdContainer: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 8,
    },
    studentIdInput: {
        flex: 1,
    },
    scanButton: {
        backgroundColor: "#2563EB",
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 13,
        marginTop: 0,
    },
    scanButtonText: {
        color: "#FFFFFF",
        fontSize: 13,
        fontWeight: "700",
    },
    button: {
        backgroundColor: "#0D9488",
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: "center",
        marginTop: 8,
        marginBottom: 32,
    },
    buttonDisabled: {
        backgroundColor: "#CBD5E1",
    },
    buttonText: {
        color: "#FFFFFF",
        fontSize: 15,
        fontWeight: "700",
    },
});