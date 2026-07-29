import { Tabs } from "expo-router";
import { SummerTabBar } from "@/components/navigation/summer-tab-bar";

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <SummerTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Bán hàng",
        }}
      />
      <Tabs.Screen
        name="products"
        options={{
          title: "Sản phẩm",
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: "Danh mục",
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: "Đơn hàng",
        }}
      />
      <Tabs.Screen
        name="dashboard"
        options={{
          title: "Báo cáo",
        }}
      />
    </Tabs>
  );
}
