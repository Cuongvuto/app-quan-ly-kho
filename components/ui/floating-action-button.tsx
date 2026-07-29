import { MaterialIcons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, shadow, spacing } from "@/src/theme";

type MaterialIconName = React.ComponentProps<typeof MaterialIcons>["name"];

interface FloatingActionButtonProps {
  label: string;
  icon?: MaterialIconName;
  onPress: () => void;
}

export function FloatingActionButton({
  label,
  icon = "add",
  onPress,
}: FloatingActionButtonProps) {
  const insets = useSafeAreaInsets();

  return (
    <TouchableOpacity
      style={[styles.button, { bottom: Math.max(insets.bottom, spacing.sm) + spacing.lg }]}
      onPress={onPress}
      activeOpacity={0.86}
    >
      <MaterialIcons name={icon} size={22} color={colors.surface} />
      <Text style={styles.label}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    position: "absolute",
    right: spacing.xl,
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    ...shadow.raised,
  },
  label: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: "800",
  },
});

