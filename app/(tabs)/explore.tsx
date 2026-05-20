import { MaterialIcons } from "@expo/vector-icons";
import { useSQLiteContext } from "expo-sqlite";
import React, { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

// Định nghĩa khuôn mẫu (Kiểu dữ liệu) cho Loại sản phẩm
interface Category {
  id: number;
  name: string;
}

export default function InventoryScreen() {
  // 1. Lấy bộ kết nối Database mà ta đã cài đặt ở _layout.tsx
  const db = useSQLiteContext();

  // 2. Tạo các biến trạng thái (State) để lưu dữ liệu trên màn hình
  const [categories, setCategories] = useState<Category[]>([]); // Danh sách loại SP
  const [categoryName, setCategoryName] = useState(""); // Chữ mà người dùng gõ vào ô nhập
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingName, setEditingName] = useState("");

  // 3. Hàm tải danh sách từ Database lên màn hình
  const loadCategories = async () => {
    try {
      // Dùng lệnh SELECT của SQL để lấy toàn bộ dữ liệu bảng Categories
      const result = await db.getAllAsync<Category>(
        "SELECT * FROM Categories ORDER BY id DESC",
      );
      setCategories(result);
    } catch (error) {
      console.error("Lỗi khi tải danh mục:", error);
    }
  };

  // 4. Lệnh này giúp tự động chạy hàm loadCategories() ngay khi vừa mở màn hình lên
  useEffect(() => {
    loadCategories();
  }, []);

  // 5. Hàm Thêm loại sản phẩm mới vào Database
  const addCategory = async () => {
    if (categoryName.trim() === "") {
      Alert.alert("Thông báo", "Vui lòng nhập tên loại sản phẩm!");
      return;
    }

    try {
      // Dùng lệnh INSERT của SQL để thêm dữ liệu
      await db.runAsync("INSERT INTO Categories (name) VALUES (?)", [
        categoryName,
      ]);

      setCategoryName(""); // Xóa trắng ô nhập liệu sau khi thêm xong
      loadCategories(); // Tải lại danh sách để hiện cái mới thêm
      Alert.alert("Thành công", "Đã thêm loại sản phẩm!");
    } catch (error) {
      console.error("Lỗi khi thêm danh mục:", error);
    }
  };

  // 6. Hàm Xóa loại sản phẩm
  const deleteCategory = async (id: number) => {
    try {
      // Kiểm tra xem có sản phẩm nào thuộc danh mục này không
      const countResult = await db.getFirstAsync<{ count: number }>(
        "SELECT COUNT(*) as count FROM Products WHERE category_id = ?",
        [id],
      );
      const productCount = countResult?.count || 0;

      let message = "Bạn có chắc muốn xóa loại sản phẩm này?";
      if (productCount > 0) {
        message = `Loại sản phẩm này đang có ${productCount} sản phẩm. Nếu xóa, các sản phẩm này sẽ được chuyển thành "Chưa phân loại". Bạn vẫn muốn xóa?`;
      }

      Alert.alert("Xác nhận", message, [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa",
          style: "destructive",
          onPress: async () => {
            try {
              await db.runAsync("DELETE FROM Categories WHERE id = ?", [id]);
              loadCategories(); // Tải lại danh sách sau khi xóa
              Alert.alert("Thành công", "Đã xóa loại sản phẩm thành công!");
            } catch (error) {
              Alert.alert("Lỗi", "Không thể xóa loại sản phẩm này.");
              console.error("Lỗi khi xóa danh mục:", error);
            }
          },
        },
      ]);
    } catch (err) {
      console.error("Lỗi kiểm tra sản phẩm thuộc danh mục:", err);
      Alert.alert("Lỗi", "Đã xảy ra lỗi khi kiểm tra danh mục.");
    }
  };

  // 7. Hàm Đổi tên loại sản phẩm
  const renameCategory = async () => {
    if (!editingCategory) return;
    const trimmed = editingName.trim();
    if (!trimmed) {
      Alert.alert("Thông báo", "Tên không được để trống!");
      return;
    }
    try {
      await db.runAsync("UPDATE Categories SET name = ? WHERE id = ?", [trimmed, editingCategory.id]);
      setEditingCategory(null);
      loadCategories();
    } catch (error) {
      Alert.alert("Lỗi", "Không thể đổi tên danh mục.");
      console.error("Lỗi khi đổi tên danh mục:", error);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Quản lý Loại Sản Phẩm</Text>

      {/* Khu vực Ô nhập liệu và Nút Thêm */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Nhập loại mới (VD: Đồ uống, Bánh kẹo...)"
          value={categoryName}
          onChangeText={setCategoryName}
        />
        <TouchableOpacity style={styles.addButton} onPress={addCategory}>
          <Text style={styles.addButtonText}>Thêm</Text>
        </TouchableOpacity>
      </View>

      {/* Khu vực hiển thị Danh sách */}
      <FlatList
        data={categories}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <View style={styles.categoryItem}>
            <Text style={styles.categoryName}>{item.name}</Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <TouchableOpacity onPress={() => { setEditingCategory(item); setEditingName(item.name); }}>
                <MaterialIcons name="edit" size={22} color="#2e64e5" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => deleteCategory(item.id)}>
                <MaterialIcons name="delete" size={24} color="#ff4d4d" />
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            Chưa có loại sản phẩm nào. Hãy thêm mới!
          </Text>
        }
      />

      {/* MODAL ĐỔI TÊN */}
      <Modal
        visible={editingCategory !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingCategory(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Đổi tên danh mục</Text>
            <TextInput
              style={styles.modalInput}
              value={editingName}
              onChangeText={setEditingName}
              autoFocus
              selectTextOnFocus
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setEditingCategory(null)}>
                <Text style={styles.modalCancelText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={renameCategory}>
                <Text style={styles.modalSaveText}>Lưu</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// Phần trang trí giao diện (CSS)
const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#f4f6f8" },
  title: { fontSize: 22, fontWeight: "bold", marginBottom: 20, color: "#333" },
  inputContainer: { flexDirection: "row", marginBottom: 20 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    backgroundColor: "#fff",
    marginRight: 10,
    fontSize: 16,
  },
  addButton: {
    backgroundColor: "#2e64e5",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  addButtonText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  categoryItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 10,
    marginBottom: 10,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  categoryName: { fontSize: 17, fontWeight: "500", color: "#444" },
  emptyText: {
    textAlign: "center",
    color: "#888",
    marginTop: 30,
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalBox: {
    width: "80%",
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 22,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#333",
    marginBottom: 14,
    textAlign: "center",
  },
  modalInput: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: "#f9f9f9",
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    alignItems: "center",
  },
  modalCancelText: { color: "#555", fontWeight: "600" },
  modalSaveBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 8,
    backgroundColor: "#2e64e5",
    alignItems: "center",
  },
  modalSaveText: { color: "#fff", fontWeight: "700" },
});
