import { Tabs } from "expo-router";
import { Text } from "react-native";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarStyle: {
          backgroundColor: "#111827",
          borderTopColor: "#1e2d45",
          borderTopWidth: 1,
          height: 60,
          paddingBottom: 8,
          paddingTop: 4,
        },
        tabBarActiveTintColor: "#00d4ff",
        tabBarInactiveTintColor: "#64748b",
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        headerStyle: { backgroundColor: "#111827" },
        headerTintColor: "#00d4ff",
        headerTitleStyle: { fontWeight: "bold" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "فاتورة",
          tabBarLabel: "فاتورة",
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20 }}>🧾</Text>,
          headerTitle: "🧾 فاتورة ذكية",
        }}
      />
      <Tabs.Screen
        name="products"
        options={{
          title: "الأصناف",
          tabBarLabel: "الأصناف",
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20 }}>📦</Text>,
          headerTitle: "📦 الأصناف والأسعار",
        }}
      />
    </Tabs>
  );
}
