import { MaterialIcons } from "@expo/vector-icons";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, shadow, spacing } from "@/src/theme";

type MaterialIconName = React.ComponentProps<typeof MaterialIcons>["name"];

const TAB_META: Record<string, { label: string; icon: MaterialIconName }> = {
  index: { label: "Bán hàng", icon: "point-of-sale" },
  products: { label: "Sản phẩm", icon: "inventory-2" },
  explore: { label: "Danh mục", icon: "category" },
  history: { label: "Đơn hàng", icon: "receipt-long" },
  dashboard: { label: "Báo cáo", icon: "insights" },
};

export function SummerTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, spacing.sm) },
      ]}
    >
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const options = descriptors[route.key].options;
          const meta = TAB_META[route.name] ?? {
            label:
              typeof options.tabBarLabel === "string"
                ? options.tabBarLabel
                : options.title ?? route.name,
            icon: "circle" as MaterialIconName,
          };

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: "tabLongPress",
              target: route.key,
            });
          };

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              testID={options.tabBarButtonTestID}
              onPress={onPress}
              onLongPress={onLongPress}
              activeOpacity={0.82}
              style={styles.item}
            >
              {isFocused ? (
                <>
                  <View style={styles.activeCutout} />
                  <View style={styles.activeBubble}>
                    <MaterialIcons
                      name={meta.icon}
                      size={25}
                      color={colors.surface}
                    />
                  </View>
                </>
              ) : (
                <MaterialIcons
                  name={meta.icon}
                  size={22}
                  color={colors.textMuted}
                  style={styles.inactiveIcon}
                />
              )}
              <Text
                numberOfLines={1}
                style={[styles.label, isFocused && styles.activeLabel]}
              >
                {meta.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 26,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
  },
  bar: {
    height: 64,
    flexDirection: "row",
    alignItems: "stretch",
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.raised,
  },
  item: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 8,
  },
  activeCutout: {
    position: "absolute",
    top: -32,
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
  },
  activeBubble: {
    position: "absolute",
    top: -25,
    width: 58,
    height: 58,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    borderWidth: 4,
    borderColor: colors.surface,
    shadowColor: colors.primaryPressed,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 10,
    elevation: 8,
  },
  inactiveIcon: {
    marginBottom: 4,
  },
  label: {
    maxWidth: "100%",
    color: colors.textMuted,
    fontSize: 9,
    lineHeight: 12,
    fontWeight: "700",
  },
  activeLabel: {
    color: colors.primary,
    fontWeight: "900",
  },
});

