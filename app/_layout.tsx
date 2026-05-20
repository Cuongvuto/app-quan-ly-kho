import { Stack } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";
import { initDatabase } from "../src/database/dbSetup";

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="quanlykho.db" onInit={initDatabase}>
      <Stack>
        {/* Đi thẳng vào thư mục (tabs) và ẩn chữ (tabs) trên cùng đi */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </SQLiteProvider>
  );
}
