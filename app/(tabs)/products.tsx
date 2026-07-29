import { MaterialIcons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import React, { useCallback, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { saveImagePermanently, deleteImage } from "../../src/utils/imageHelper";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { EmptyState } from "@/components/ui/empty-state";
import { FloatingActionButton } from "@/components/ui/floating-action-button";
import { PageHeader } from "@/components/ui/page-header";
import { colors, radius, shadow, spacing } from "@/src/theme";
import {
  Alert,
  FlatList,
  Image,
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
  const insets = useSafeAreaInsets();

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
  const [priceS, setPriceS] = useState("");
  const [priceM, setPriceM] = useState("");
  const [priceL, setPriceL] = useState("");
  const [importPrice, setImportPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [lowStockThreshold, setLowStockThreshold] = useState("5");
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

  const loadCategories = useCallback(async () => {
    const result = await db.getAllAsync<{ id: number; name: string }>(
      "SELECT * FROM Categories ORDER BY id DESC",
    );
    setCategories(result);
  }, [db]);

  const loadProducts = useCallback(async () => {
    const query = `
      SELECT p.*, c.name as category_name 
      FROM Products p 
      LEFT JOIN Categories c ON p.category_id = c.id 
      ORDER BY p.id DESC
    `;
    const result = await db.getAllAsync(query);
    setProducts(result);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      loadCategories();
      loadProducts();
    }, [loadCategories, loadProducts]),
  );

  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<number | null>(null);

  // Lọc sản phẩm theo tìm kiếm và loại sản phẩm
  const filteredProducts = products.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategoryFilter === null || p.category_id === selectedCategoryFilter;
    const matchesLowStock =
      !showLowStockOnly ||
      p.quantity <= (p.low_stock_threshold ?? 5);
    return matchesSearch && matchesCategory && matchesLowStock;
  });
  const lowStockCount = products.filter(
    (product) =>
      product.quantity <= (product.low_stock_threshold ?? 5),
  ).length;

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
    setPriceS("");
    setPriceM("");
    setPriceL("");
    setImportPrice("");
    setQuantity("");
    setLowStockThreshold("5");
    setImageUri(null);
    setCategoryId(categories.length > 0 ? categories[0].id : null);
    setCurrentView("add");
  };

  const openEditScreen = () => {
    if (!selectedProduct) return;
    setEditingId(selectedProduct.id);
    setName(selectedProduct.name);
    setPrice(formatInputPrice(selectedProduct.price.toString()));
    setPriceS(
      selectedProduct.price_s == null
        ? ""
        : formatInputPrice(selectedProduct.price_s.toString()),
    );
    setPriceM(
      selectedProduct.price_m == null
        ? ""
        : formatInputPrice(selectedProduct.price_m.toString()),
    );
    setPriceL(
      selectedProduct.price_l == null
        ? ""
        : formatInputPrice(selectedProduct.price_l.toString()),
    );
    setImportPrice(formatInputPrice((selectedProduct.import_price || 0).toString()));
    setQuantity(selectedProduct.quantity.toString());
    setLowStockThreshold(
      (selectedProduct.low_stock_threshold ?? 5).toString(),
    );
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
    const cleanPriceS = priceS.replace(/[^0-9]/g, "");
    const cleanPriceM = priceM.replace(/[^0-9]/g, "");
    const cleanPriceL = priceL.replace(/[^0-9]/g, "");
    const cleanImportPrice = importPrice.replace(/[^0-9]/g, "");
    const cleanQuantity = quantity.replace(/[^0-9]/g, "");
    const cleanLowStockThreshold =
      lowStockThreshold.replace(/[^0-9]/g, "") || "5";

    if (!name || !cleanPrice || !cleanQuantity || !cleanImportPrice || categoryId === null) {
      Alert.alert(
        "Thiếu thông tin",
        "Vui lòng nhập đủ tên, giá nhập, giá bán, số lượng và loại!",
      );
      return;
    }

    try {
      // Save image permanently if selected
      const finalImageUri = imageUri ? await saveImagePermanently(imageUri) : null;

      if (currentView === "add") {
        await db.runAsync(
          `INSERT INTO Products
            (name, category_id, image_uri, price, price_s, price_m, price_l, quantity, import_price, low_stock_threshold)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            name,
            categoryId,
            finalImageUri,
            parseFloat(cleanPrice),
            cleanPriceS ? parseFloat(cleanPriceS) : null,
            cleanPriceM ? parseFloat(cleanPriceM) : null,
            cleanPriceL ? parseFloat(cleanPriceL) : null,
            parseInt(cleanQuantity, 10),
            parseFloat(cleanImportPrice),
            parseInt(cleanLowStockThreshold, 10),
          ],
        );
        Alert.alert("Thành công", "Đã thêm sản phẩm mới!");
      } else if (currentView === "edit") {
        // If image was replaced, clean up old permanent image file
        if (selectedProduct && selectedProduct.image_uri && selectedProduct.image_uri !== finalImageUri) {
          await deleteImage(selectedProduct.image_uri);
        }

        await db.runAsync(
          `UPDATE Products
           SET name = ?, category_id = ?, image_uri = ?, price = ?,
               price_s = ?, price_m = ?, price_l = ?, quantity = ?,
               import_price = ?, low_stock_threshold = ?
           WHERE id = ?`,
          [
            name,
            categoryId,
            finalImageUri,
            parseFloat(cleanPrice),
            cleanPriceS ? parseFloat(cleanPriceS) : null,
            cleanPriceM ? parseFloat(cleanPriceM) : null,
            cleanPriceL ? parseFloat(cleanPriceL) : null,
            parseInt(cleanQuantity, 10),
            parseFloat(cleanImportPrice),
            parseInt(cleanLowStockThreshold, 10),
            editingId,
          ],
        );
        Alert.alert("Thành công", "Đã cập nhật sản phẩm!");
      }

      loadProducts();
      setCurrentView("list");
    } catch {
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
              // Delete the persistent image from storage if it exists
              if (selectedProduct && selectedProduct.image_uri) {
                await deleteImage(selectedProduct.image_uri);
              }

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
        <View style={[styles.headerForm, { paddingTop: Math.max(insets.top, spacing.md) + spacing.xs }]}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setCurrentView("list")}
          >
            <MaterialIcons name="arrow-back" size={22} color={colors.primary} />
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
                <MaterialIcons name="add-a-photo" size={34} color={colors.primary} />
                <Text style={styles.imagePlaceholderText}>
                  Chọn ảnh sản phẩm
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
              <Text style={styles.inputLabel}>Giá bán mặc định (đ) *</Text>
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

          <View style={styles.formSection}>
            <Text style={styles.formSectionTitle}>
              Giá theo size (không bắt buộc)
            </Text>
            <Text style={styles.formSectionHint}>
              Bỏ trống nếu sản phẩm không có size.
            </Text>
            <View style={styles.sizeInputRow}>
              {[
                { label: "S", value: priceS, setter: setPriceS },
                { label: "M", value: priceM, setter: setPriceM },
                { label: "L", value: priceL, setter: setPriceL },
              ].map((size) => (
                <View key={size.label} style={styles.sizeInputWrap}>
                  <Text style={styles.sizeInputLabel}>Size {size.label}</Text>
                  <TextInput
                    style={styles.sizeInput}
                    placeholder="0"
                    keyboardType="numeric"
                    value={size.value}
                    onChangeText={(text) =>
                      size.setter(formatInputPrice(text))
                    }
                  />
                </View>
              ))}
            </View>
          </View>

          <Text style={styles.inputLabel}>
            Cảnh báo sắp hết khi tồn kho còn
          </Text>
          <TextInput
            style={styles.input}
            placeholder="5"
            keyboardType="numeric"
            value={lowStockThreshold}
            onChangeText={setLowStockThreshold}
          />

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
            <Text style={styles.saveButtonText}>Lưu thông tin</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <PageHeader
        title="Sản phẩm"
        subtitle={`${products.length} mặt hàng trong kho`}
        icon="inventory-2"
      />
      <View style={styles.topBar}>
        <View style={styles.searchBox}>
          <MaterialIcons name="search" size={22} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm kiếm mặt hàng..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <MaterialIcons name="close" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {lowStockCount > 0 && (
        <TouchableOpacity
          style={styles.lowStockBanner}
          onPress={() => setShowLowStockOnly(true)}
          activeOpacity={0.85}
        >
          <View style={styles.lowStockBannerIcon}>
            <MaterialIcons
              name="notification-important"
              size={20}
              color={colors.warning}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.lowStockBannerTitle}>
              {lowStockCount} sản phẩm cần nhập thêm
            </Text>
            <Text style={styles.lowStockBannerText}>
              Chạm để xem hàng đã chạm ngưỡng cảnh báo.
            </Text>
          </View>
          <MaterialIcons
            name="chevron-right"
            size={22}
            color={colors.warning}
          />
        </TouchableOpacity>
      )}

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
                color={showLowStockOnly ? colors.warning : colors.warning}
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
        contentContainerStyle={styles.listContent}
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
                <MaterialIcons name="image" size={30} color={colors.borderStrong} />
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
              <View
                style={[
                  styles.stockBadge,
                  item.quantity <= 0 && { backgroundColor: colors.dangerSoft },
                  item.quantity > 0 &&
                    item.quantity <= (item.low_stock_threshold ?? 5) && {
                      backgroundColor: colors.warningSoft,
                    },
                ]}
              >
                <Text
                  style={[
                    styles.listStock,
                    item.quantity <= 0 && { color: colors.danger },
                    item.quantity > 0 &&
                      item.quantity <= (item.low_stock_threshold ?? 5) && {
                        color: colors.warning,
                      },
                  ]}
                >
                  {item.quantity <= 0
                    ? "Hết hàng"
                    : item.quantity <= (item.low_stock_threshold ?? 5)
                      ? `Còn ${item.quantity}`
                      : `Kho ${item.quantity}`}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <EmptyState
            icon={searchQuery || showLowStockOnly ? "search-off" : "inventory-2"}
            title={searchQuery || showLowStockOnly ? "Không có kết quả phù hợp" : "Kho chưa có sản phẩm"}
            description={searchQuery || showLowStockOnly ? "Thử thay đổi từ khóa hoặc bộ lọc." : "Nhấn nút + để thêm mặt hàng đầu tiên."}
          />
        }
      />

      <FloatingActionButton
        label="Sản phẩm mới"
        icon="add"
        onPress={openAddScreen}
      />

      <BottomSheet
        visible={isDetailModalVisible}
        title={selectedProduct?.name || "Chi tiết sản phẩm"}
        onClose={() => setIsDetailModalVisible(false)}
      >
          <View style={styles.modalContent}>
            {selectedProduct?.image_uri ? (
              <Image
                source={{ uri: selectedProduct.image_uri }}
                style={styles.modalImage}
              />
            ) : (
              <View style={[styles.modalImage, styles.noImage]}>
                <MaterialIcons name="image" size={50} color={colors.borderStrong} />
              </View>
            )}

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

            {(selectedProduct?.price_s != null ||
              selectedProduct?.price_m != null ||
              selectedProduct?.price_l != null) && (
              <View style={styles.sizeSummary}>
                {(["s", "m", "l"] as const).map((size) => {
                  const sizePrice = selectedProduct?.[`price_${size}`];
                  if (sizePrice == null) return null;
                  return (
                    <View key={size} style={styles.sizeSummaryChip}>
                      <Text style={styles.sizeSummaryLabel}>
                        {size.toUpperCase()}
                      </Text>
                      <Text style={styles.sizeSummaryPrice}>
                        {formatPrice(sizePrice)}đ
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}

            <View style={styles.modalRow}>
              <Text style={styles.modalLabel}>Tồn kho:</Text>
              <Text style={styles.modalStock}>
                {selectedProduct?.quantity} sản phẩm
              </Text>
            </View>

            <View style={styles.modalRow}>
              <Text style={styles.modalLabel}>Ngưỡng cảnh báo:</Text>
              <Text style={styles.modalStock}>
                {selectedProduct?.low_stock_threshold ?? 5} sản phẩm
              </Text>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.actionBtn, styles.deleteBtn]}
                onPress={handleDeleteProduct}
              >
                <MaterialIcons name="delete-outline" size={20} color={colors.danger} />
                <Text style={styles.deleteBtnText}>Xóa</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionBtn, styles.editBtn]}
                onPress={openEditScreen}
              >
                <MaterialIcons name="edit" size={20} color={colors.surface} />
                <Text style={styles.editBtnText}>Chỉnh sửa</Text>
              </TouchableOpacity>
            </View>
          </View>
      </BottomSheet>
    </View>
  );
}

// ----- CSS GIAO DIỆN -----
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  headerForm: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: { flexDirection: "row", alignItems: "center", width: 100 },
  backButtonText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "700",
    marginLeft: spacing.xs,
  },
  headerTitleForm: { fontSize: 18, fontWeight: "800", color: colors.ink },

  formContent: { padding: spacing.xl },
  imagePicker: { alignSelf: "center", marginBottom: spacing.xxl },
  previewImage: { width: 136, height: 136, borderRadius: radius.lg },
  imagePlaceholder: {
    width: 136,
    height: 136,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.primary,
    borderStyle: "dashed",
  },
  imagePlaceholderText: { color: colors.primary, marginTop: spacing.sm, fontSize: 13, fontWeight: "700" },
  inputLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
    marginBottom: spacing.sm,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 13,
    marginBottom: spacing.lg,
    fontSize: 15,
    color: colors.text,
  },
  row: { flexDirection: "row", justifyContent: "space-between" },
  formSection: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  formSectionTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "800",
  },
  formSectionHint: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  sizeInputRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  sizeInputWrap: { flex: 1 },
  sizeInputLabel: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: spacing.xs,
  },
  sizeInput: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 11,
    color: colors.text,
    textAlign: "center",
  },
  pickerContainer: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    marginBottom: spacing.xxl,
    overflow: "hidden",
  },
  saveButton: {
    backgroundColor: colors.primary,
    padding: 15,
    borderRadius: radius.md,
    alignItems: "center",
    ...shadow.card,
    marginBottom: 40,
  },
  saveButtonText: { color: colors.surface, fontSize: 15, fontWeight: "800" },

  filterContainer: {
    paddingVertical: spacing.sm,
  },
  lowStockBanner: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: spacing.xl,
    marginBottom: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.warning,
    backgroundColor: colors.warningSoft,
  },
  lowStockBannerIcon: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    marginRight: spacing.md,
  },
  lowStockBannerTitle: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "800",
  },
  lowStockBannerText: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  filterScroll: {
    paddingHorizontal: spacing.xl,
    flexDirection: "row",
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.sm,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: 14,
    color: colors.textMuted,
    fontWeight: "700",
  },
  filterChipTextActive: {
    color: colors.surface,
  },

  topBar: {
    flexDirection: "row",
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.sm,
    alignItems: "center",
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 50,
    marginRight: spacing.sm,
    ...shadow.card,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.text, marginLeft: spacing.sm },
  btnAddMain: {
    backgroundColor: colors.primary,
    width: 50,
    height: 50,
    borderRadius: radius.md,
    justifyContent: "center",
    alignItems: "center",
    ...shadow.card,
  },
  listContent: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: 100,
  },

  listItem: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    marginBottom: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  listImage: { width: 64, height: 64, borderRadius: radius.md, marginRight: spacing.md },
  noImage: {
    backgroundColor: colors.surfaceMuted,
    justifyContent: "center",
    alignItems: "center",
  },
  listInfo: { flex: 1, justifyContent: "center" },
  listName: { fontSize: 16, fontWeight: "700", color: colors.ink },
  listCategory: { fontSize: 13, color: colors.textMuted, marginTop: spacing.xs },
  listPriceStock: { alignItems: "flex-end" },
  listPrice: { fontSize: 15, fontWeight: "800", color: colors.primary },
  stockBadge: {
    alignSelf: "flex-end",
    marginTop: spacing.xs,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  listStock: { fontSize: 10, color: colors.primary, fontWeight: "800" },
  emptyText: {
    textAlign: "center",
    marginTop: 30,
    color: colors.textMuted,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "100%",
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
  modalImage: { width: 128, height: 128, borderRadius: radius.lg, marginBottom: spacing.md },
  modalName: {
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 5,
    color: colors.ink,
  },
  modalCategory: { fontSize: 14, color: colors.textMuted, marginBottom: 20, alignSelf: "flex-start" },
  modalRow: {
    flexDirection: "row",
    width: "100%",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalLabel: { fontSize: 15, color: colors.textMuted },
  modalPrice: { fontSize: 17, fontWeight: "800", color: colors.primary },
  sizeSummary: {
    width: "100%",
    flexDirection: "row",
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  sizeSummaryChip: {
    flex: 1,
    alignItems: "center",
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
  },
  sizeSummaryLabel: {
    color: colors.primary,
    fontWeight: "900",
    fontSize: 12,
  },
  sizeSummaryPrice: {
    color: colors.ink,
    fontWeight: "700",
    fontSize: 12,
    marginTop: 2,
  },
  modalImportPrice: { fontSize: 17, fontWeight: "700", color: colors.info },
  modalStock: { fontSize: 16, fontWeight: "700", color: colors.ink },
  filterChipLowStockActive: {
    backgroundColor: colors.warningSoft,
    borderColor: colors.warning,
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
    borderRadius: radius.md,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 5,
  },
  deleteBtn: {
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  deleteBtnText: { color: colors.danger, fontWeight: "700", marginLeft: 5 },
  editBtn: { backgroundColor: colors.primary },
  editBtnText: { color: colors.surface, fontWeight: "700", marginLeft: 5 },
});
