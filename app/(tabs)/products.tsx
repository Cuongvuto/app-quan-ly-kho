import { MaterialIcons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import * as ImagePicker from "expo-image-picker";
import { Stack, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import React, { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

// Hàm định dạng tiền tệ
const formatPrice = (price: number) => {
  return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};

export default function ProductsScreen() {
  const db = useSQLiteContext();

  // ĐIỀU HƯỚNG MÀN HÌNH: 'list' (danh sách) | 'add' (thêm) | 'edit' (sửa)
  const [currentView, setCurrentView] = useState<"list" | "add" | "edit">(
    "list",
  );

  // Dữ liệu
  const [categories, setCategories] = useState<{ id: number; name: string }[]>(
    [],
  );
  const [products, setProducts] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  // Trạng thái cho Form (Thêm/Sửa)
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [importPrice, setImportPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);

  // Trạng thái cho Modal Chi tiết
  const [isDetailModalVisible, setIsDetailModalVisible] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);

  // Filter low stock
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);

  const formatInputPrice = (text: string) => {
    const digitsOnly = text.replace(/[^0-9]/g, "");
    if (digitsOnly === "") return "";
    return digitsOnly.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  const handlePriceChange = (text: string) => {
    setPrice(formatInputPrice(text));
  };

  const handleImportPriceChange = (text: string) => {
    setImportPrice(formatInputPrice(text));
  };

  useFocusEffect(
    useCallback(() => {
      loadCategories();
      loadProducts();
    }, []),
  );

  const loadCategories = async () => {
    const result = await db.getAllAsync<{ id: number; name: string }>(
      "SELECT * FROM Categories ORDER BY id DESC",
    );
    setCategories(result);
  };

  const loadProducts = async () => {
    const query = `
      SELECT p.*, c.name as category_name 
      FROM Products p 
      LEFT JOIN Categories c ON p.category_id = c.id 
      ORDER BY p.id DESC
    `;
    const result = await db.getAllAsync(query);
    setProducts(result);
  };

  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<number | null>(null);

  // Lọc sản phẩm theo tìm kiếm và loại sản phẩm
  const filteredProducts = products.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategoryFilter === null || p.category_id === selectedCategoryFilter;
    const matchesLowStock = !showLowStockOnly || (p.quantity <= 5);
    return matchesSearch && matchesCategory && matchesLowStock;
  });

  // ----- XỬ LÝ HÌNH ẢNH -----
  const takePhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert("Từ chối quyền", "Bạn cần cho phép ứng dụng sử dụng Camera!");
      return;
    }
    let result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });
    if (!result.canceled) setImageUri(result.assets[0].uri);
  };

  const choosePhotoFromLibrary = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });
    if (!result.canceled) setImageUri(result.assets[0].uri);
  };

  const handleImageSelection = () => {
    Alert.alert("Ảnh sản phẩm", "Bạn muốn lấy ảnh từ đâu?", [
      { text: "Chụp ảnh mới", onPress: takePhoto },
      { text: "Chọn từ thư viện", onPress: choosePhotoFromLibrary },
      { text: "Hủy", style: "cancel" },
    ]);
  };

  // ----- ĐIỀU HƯỚNG & NÚT BẤM -----
  const openAddScreen = () => {
    setName("");
    setPrice("");
    setImportPrice("");
    setQuantity("");
    setImageUri(null);
    setCategoryId(categories.length > 0 ? categories[0].id : null);
    setCurrentView("add");
  };

  const openEditScreen = () => {
    if (!selectedProduct) return;
    setEditingId(selectedProduct.id);
    setName(selectedProduct.name);
    setPrice(formatInputPrice(selectedProduct.price.toString()));
    setImportPrice(formatInputPrice((selectedProduct.import_price || 0).toString()));
    setQuantity(selectedProduct.quantity.toString());
    setCategoryId(selectedProduct.category_id);
    setImageUri(selectedProduct.image_uri);

    setIsDetailModalVisible(false);
    setCurrentView("edit");
  };

  const openDetailModal = (product: any) => {
    setSelectedProduct(product);
    setIsDetailModalVisible(true);
  };

  // ----- THAO TÁC DATABASE -----
  const handleSaveProduct = async () => {
    const cleanPrice = price.replace(/[^0-9]/g, "");
    const cleanImportPrice = importPrice.replace(/[^0-9]/g, "");
    const cleanQuantity = quantity.replace(/[^0-9]/g, "");

    if (!name || !cleanPrice || !cleanQuantity || !cleanImportPrice || categoryId === null) {
      Alert.alert(
        "Thiếu thông tin",
        "Vui lòng nhập đủ tên, giá nhập, giá bán, số lượng và loại!",
      );
      return;
    }

    try {
      if (currentView === "add") {
        await db.runAsync(
          "INSERT INTO Products (name, category_id, image_uri, price, quantity, import_price) VALUES (?, ?, ?, ?, ?, ?)",
          [
            name,
            categoryId,
            imageUri,
            parseFloat(cleanPrice),
            parseInt(cleanQuantity, 10),
            parseFloat(cleanImportPrice),
          ],
        );
        Alert.alert("Thành công", "Đã thêm sản phẩm mới!");
      } else if (currentView === "edit") {
        await db.runAsync(
          "UPDATE Products SET name = ?, category_id = ?, image_uri = ?, price = ?, quantity = ?, import_price = ? WHERE id = ?",
          [
            name,
            categoryId,
            imageUri,
            parseFloat(cleanPrice),
            parseInt(cleanQuantity, 10),
            parseFloat(cleanImportPrice),
            editingId,
          ],
        );
        Alert.alert("Thành công", "Đã cập nhật sản phẩm!");
      }

      loadProducts();
      setCurrentView("list");
    } catch (error) {
      Alert.alert("Lỗi", "Không thể lưu sản phẩm.");
    }
  };

  const handleDeleteProduct = () => {
    Alert.alert(
      "Xác nhận xóa vĩnh viễn",
      `Bạn có chắc chắn muốn xóa "${selectedProduct?.name}"?\n\nLưu ý: Thao tác này không thể hoàn tác. Lịch sử các hóa đơn đã bán sản phẩm này vẫn sẽ được giữ lại.`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa",
          style: "destructive",
          onPress: async () => {
            try {
              // Chỉ xóa sản phẩm ở bảng Products, SQLite tự động SET NULL ở Order_Items nhờ foreign key
              await db.runAsync("DELETE FROM Products WHERE id = ?", [
                selectedProduct.id,
              ]);

              setIsDetailModalVisible(false); // Đóng modal
              loadProducts(); // Tải lại danh sách
              Alert.alert("Thành công", "Đã xóa sản phẩm thành công!");
            } catch (error) {
              Alert.alert("Lỗi", "Đã xảy ra lỗi khi xóa. Vui lòng thử lại.");
              console.log("Lỗi xóa sản phẩm: ", error);
            }
          },
        },
      ],
    );
  };

  // ----- GIAO DIỆN (RENDER) -----

  if (currentView === "add" || currentView === "edit") {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.headerForm}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setCurrentView("list")}
          >
            <MaterialIcons name="arrow-back" size={26} color="#2e64e5" />
            <Text style={styles.backButtonText}>Quay lại</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitleForm}>
            {currentView === "add" ? "Thêm Sản Phẩm" : "Sửa Sản Phẩm"}
          </Text>
          <View style={{ width: 80 }} />
        </View>

        <ScrollView
          style={styles.formContent}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity
            style={styles.imagePicker}
            onPress={handleImageSelection}
          >
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.previewImage} />
            ) : (
              <View style={styles.imagePlaceholder}>
                <MaterialIcons name="add-a-photo" size={40} color="#888" />
                <Text style={{ color: "#888", marginTop: 5 }}>
                  Ảnh sản phẩm
                </Text>
              </View>
            )}
          </TouchableOpacity>

          <Text style={styles.inputLabel}>Tên sản phẩm *</Text>
          <TextInput
            style={styles.input}
            placeholder="Ví dụ: Cà phê sữa..."
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.inputLabel}>Giá nhập (đ) *</Text>
          <TextInput
            style={styles.input}
            placeholder="0"
            keyboardType="numeric"
            value={importPrice}
            onChangeText={handleImportPriceChange}
          />

          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: 10 }}>
              <Text style={styles.inputLabel}>Giá bán (đ) *</Text>
              <TextInput
                style={styles.input}
                placeholder="0"
                keyboardType="numeric"
                value={price}
                onChangeText={handlePriceChange}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.inputLabel}>Số lượng kho *</Text>
              <TextInput
                style={styles.input}
                placeholder="0"
                keyboardType="numeric"
                value={quantity}
                onChangeText={setQuantity}
              />
            </View>
          </View>

          <Text style={styles.inputLabel}>Loại sản phẩm *</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={categoryId}
              onValueChange={(itemValue) => setCategoryId(itemValue)}
            >
              {categories.length === 0 ? (
                <Picker.Item label="Chưa có loại SP" value={null} />
              ) : (
                categories.map((cat) => (
                  <Picker.Item key={cat.id} label={cat.name} value={cat.id} />
                ))
              )}
            </Picker>
          </View>

          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSaveProduct}
          >
            <Text style={styles.saveButtonText}>LƯU THÔNG TIN</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{ headerShown: true, title: "Danh sách sản phẩm" }}
      />
      <View style={styles.topBar}>
        <View style={styles.searchBox}>
          <MaterialIcons name="search" size={24} color="#888" />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm kiếm mặt hàng..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <MaterialIcons name="close" size={20} color="#888" />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity style={styles.btnAddMain} onPress={openAddScreen}>
          <MaterialIcons name="add" size={28} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          <TouchableOpacity
            style={[styles.filterChip, selectedCategoryFilter === null && styles.filterChipActive]}
            onPress={() => setSelectedCategoryFilter(null)}
          >
            <Text style={[styles.filterChipText, selectedCategoryFilter === null && styles.filterChipTextActive]}>
              Tất cả
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, showLowStockOnly && styles.filterChipLowStockActive]}
            onPress={() => setShowLowStockOnly(!showLowStockOnly)}
          >
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <MaterialIcons
                name="warning"
                size={16}
                color={showLowStockOnly ? "#fff" : "#ffa500"}
                style={{ marginRight: 4 }}
              />
              <Text style={[styles.filterChipText, showLowStockOnly && styles.filterChipTextActive]}>
                Sắp hết hàng
              </Text>
            </View>
          </TouchableOpacity>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.filterChip, selectedCategoryFilter === cat.id && styles.filterChipActive]}
              onPress={() => setSelectedCategoryFilter(cat.id)}
            >
              <Text style={[styles.filterChipText, selectedCategoryFilter === cat.id && styles.filterChipTextActive]}>
                {cat.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={filteredProducts}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={{ padding: 15 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.listItem}
            onPress={() => openDetailModal(item)}
          >
            {item.image_uri ? (
              <Image
                source={{ uri: item.image_uri }}
                style={styles.listImage}
              />
            ) : (
              <View style={[styles.listImage, styles.noImage]}>
                <MaterialIcons name="image" size={30} color="#ccc" />
              </View>
            )}
            <View style={styles.listInfo}>
              <Text style={styles.listName} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.listCategory}>{item.category_name || "Chưa phân loại"}</Text>
            </View>
            <View style={styles.listPriceStock}>
              <Text style={styles.listPrice}>{formatPrice(item.price)}đ</Text>
              <Text
                style={[
                  styles.listStock,
                  item.quantity <= 0 && { color: "#ff4d4d", fontWeight: "bold" },
                  item.quantity > 0 && item.quantity <= 5 && { color: "#ffa500", fontWeight: "bold" },
                ]}
              >
                {item.quantity <= 0 ? "Hết hàng" : item.quantity <= 5 ? `Sắp hết: ${item.quantity}` : `Kho: ${item.quantity}`}
              </Text>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            Chưa có sản phẩm nào hoặc không tìm thấy.
          </Text>
        }
      />

      <Modal
        visible={isDetailModalVisible}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.closeModalBtn}
              onPress={() => setIsDetailModalVisible(false)}
            >
              <MaterialIcons name="close" size={24} color="#555" />
            </TouchableOpacity>

            {selectedProduct?.image_uri ? (
              <Image
                source={{ uri: selectedProduct.image_uri }}
                style={styles.modalImage}
              />
            ) : (
              <View style={[styles.modalImage, styles.noImage]}>
                <MaterialIcons name="image" size={50} color="#ccc" />
              </View>
            )}

            <Text style={styles.modalName}>{selectedProduct?.name}</Text>
            <Text style={styles.modalCategory}>
              Loại: {selectedProduct?.category_name}
            </Text>

            <View style={styles.modalRow}>
              <Text style={styles.modalLabel}>Giá nhập:</Text>
              <Text style={styles.modalImportPrice}>
                {selectedProduct ? formatPrice(selectedProduct.import_price || 0) : 0}đ
              </Text>
            </View>

            <View style={styles.modalRow}>
              <Text style={styles.modalLabel}>Giá bán:</Text>
              <Text style={styles.modalPrice}>
                {selectedProduct ? formatPrice(selectedProduct.price) : 0}đ
              </Text>
            </View>

            <View style={styles.modalRow}>
              <Text style={styles.modalLabel}>Tồn kho:</Text>
              <Text style={styles.modalStock}>
                {selectedProduct?.quantity} sản phẩm
              </Text>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.actionBtn, styles.deleteBtn]}
                onPress={handleDeleteProduct}
              >
                <MaterialIcons name="delete" size={20} color="#ff4d4d" />
                <Text style={styles.deleteBtnText}>XÓA</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionBtn, styles.editBtn]}
                onPress={openEditScreen}
              >
                <MaterialIcons name="edit" size={20} color="#fff" />
                <Text style={styles.editBtnText}>SỬA</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ----- CSS GIAO DIỆN -----
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f6f8" },

  headerForm: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    padding: 15,
    paddingTop: 50,
    elevation: 2,
  },
  backButton: { flexDirection: "row", alignItems: "center", width: 100 },
  backButtonText: {
    color: "#2e64e5",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 5,
  },
  headerTitleForm: { fontSize: 18, fontWeight: "bold", color: "#333" },

  formContent: { padding: 20 },
  imagePicker: { alignSelf: "center", marginBottom: 20 },
  previewImage: { width: 120, height: 120, borderRadius: 15 },
  imagePlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 15,
    backgroundColor: "#eef2ff",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#c7d2fe",
    borderStyle: "dashed",
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#555",
    marginBottom: 5,
  },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
  },
  row: { flexDirection: "row", justifyContent: "space-between" },
  pickerContainer: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    marginBottom: 25,
  },
  saveButton: {
    backgroundColor: "#28a745",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    elevation: 2,
    marginBottom: 40,
  },
  saveButtonText: { color: "#fff", fontSize: 16, fontWeight: "bold" },

  filterContainer: {
    backgroundColor: "#fff",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  filterScroll: {
    paddingHorizontal: 15,
    flexDirection: "row",
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#f0f2f5",
    borderWidth: 1,
    borderColor: "#e4e6eb",
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: "#2e64e5",
    borderColor: "#2e64e5",
  },
  filterChipText: {
    fontSize: 14,
    color: "#555",
    fontWeight: "600",
  },
  filterChipTextActive: {
    color: "#fff",
  },

  topBar: {
    flexDirection: "row",
    padding: 15,
    backgroundColor: "#fff",
    alignItems: "center",
    elevation: 2,
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f0f0f0",
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 45,
    marginRight: 10,
  },
  searchInput: { flex: 1, fontSize: 16, marginLeft: 8 },
  btnAddMain: {
    backgroundColor: "#2e64e5",
    width: 45,
    height: 45,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },

  listItem: {
    flexDirection: "row",
    backgroundColor: "#fff",
    marginBottom: 10,
    padding: 12,
    borderRadius: 12,
    alignItems: "center",
    elevation: 1,
  },
  listImage: { width: 60, height: 60, borderRadius: 8, marginRight: 12 },
  noImage: {
    backgroundColor: "#eee",
    justifyContent: "center",
    alignItems: "center",
  },
  listInfo: { flex: 1, justifyContent: "center" },
  listName: { fontSize: 16, fontWeight: "bold", color: "#333" },
  listCategory: { fontSize: 13, color: "#888", marginTop: 4 },
  listPriceStock: { alignItems: "flex-end" },
  listPrice: { fontSize: 15, fontWeight: "bold", color: "#e52e2e" },
  listStock: { fontSize: 13, color: "#666", marginTop: 4 },
  emptyText: {
    textAlign: "center",
    marginTop: 30,
    color: "#888",
    fontStyle: "italic",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "85%",
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 20,
    alignItems: "center",
    position: "relative",
  },
  closeModalBtn: {
    position: "absolute",
    top: 15,
    right: 15,
    zIndex: 10,
    padding: 5,
  },
  modalImage: { width: 100, height: 100, borderRadius: 15, marginBottom: 15 },
  modalName: {
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 5,
    color: "#333",
  },
  modalCategory: { fontSize: 14, color: "#888", marginBottom: 20 },
  modalRow: {
    flexDirection: "row",
    width: "100%",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  modalLabel: { fontSize: 16, color: "#555" },
  modalPrice: { fontSize: 18, fontWeight: "bold", color: "#e52e2e" },
  modalImportPrice: { fontSize: 18, fontWeight: "bold", color: "#2e64e5" },
  modalStock: { fontSize: 16, fontWeight: "bold", color: "#333" },
  filterChipLowStockActive: {
    backgroundColor: "#ffa500",
    borderColor: "#ffa500",
  },

  modalActions: {
    flexDirection: "row",
    width: "100%",
    marginTop: 25,
    justifyContent: "space-between",
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    padding: 12,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 5,
  },
  deleteBtn: {
    backgroundColor: "#ffe6e6",
    borderWidth: 1,
    borderColor: "#ff4d4d",
  },
  deleteBtnText: { color: "#ff4d4d", fontWeight: "bold", marginLeft: 5 },
  editBtn: { backgroundColor: "#2e64e5" },
  editBtnText: { color: "#fff", fontWeight: "bold", marginLeft: 5 },
});
