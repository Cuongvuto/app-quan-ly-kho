import { Tabs } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ 
      tabBarActiveTintColor: '#2e64e5',
      headerTitleAlign: 'center',
    }}>
      
      {/* Tab 1: Bán Hàng */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'Bán Hàng',
          tabBarIcon: ({ color }) => <MaterialIcons name="point-of-sale" size={28} color={color} />,
        }}
      />

      {/* Tab 2: Sản Phẩm (MỚI THÊM) */}
      <Tabs.Screen
        name="products" // Tí nữa chúng ta sẽ tạo file products.tsx
        options={{
          title: 'Sản Phẩm',
          tabBarIcon: ({ color }) => <MaterialIcons name="local-mall" size={28} color={color} />,
        }}
      />

      {/* Tab 3: Phân Loại (Đổi tên lại từ Kho Hàng cho chuẩn) */}
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Phân Loại',
          tabBarIcon: ({ color }) => <MaterialIcons name="category" size={28} color={color} />,
        }}
      />
      
      {/* Tab 4: Lịch sử hóa đơn */}
      <Tabs.Screen
        name="history"
        options={{
          title: 'Lịch sử',
          tabBarIcon: ({ color }) => <MaterialIcons name="receipt-long" size={28} color={color} />,
        }}
      />
       {/* Tab 5: Dashboard - Báo cáo doanh thu (mới thêm) */}
      <Tabs.Screen
        name="dashboard"
        options={{
          title: "Báo cáo",
          tabBarIcon: ({ color }) => <MaterialIcons name="bar-chart" size={28} color={color} />,
        }}
      />
    </Tabs>
  );
}