import { MaterialIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useSQLiteContext } from "expo-sqlite";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { EmptyState } from "@/components/ui/empty-state";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { FloatingActionButton } from "@/components/ui/floating-action-button";
import { PageHeader } from "@/components/ui/page-header";
import { colors, radius, shadow, spacing } from "@/src/theme";
import {
  deleteImage,
  saveCategoryImagePermanently,
} from "@/src/utils/imageHelper";

// Định nghĩa khuôn mẫu (Kiểu dữ liệu) cho Loại sản phẩm
interface Category {
  id: number;
  name: string;
  image_uri: string | null;
  product_count: number;
}

export default function InventoryScreen() {
  // 1. Lấy bộ kết nối Database mà ta đã cài đặt ở _layout.tsx
  const db = useSQLiteContext();

  // 2. Tạo các biến trạng thái (State) để lưu dữ liệu trên màn hình
  const [categories, setCategories] = useState<Category[]>([]); // Danh sách loại SP
  const [categoryName, setCategoryName] = useState(""); // Chữ mà người dùng gõ vào ô nhập
  const [categoryImageUri, setCategoryImageUri] = useState<string | null>(null);
  const [isCreateVisible, setIsCreateVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingImageUri, setEditingImageUri] = useState<string | null>(null);

  // 3. Hàm tải danh sách từ Database lên màn hình
  const loadCategories = useCallback(async () => {
    try {
      // Dùng lệnh SELECT của SQL để lấy toàn bộ dữ liệu bảng Categories
      const result = await db.getAllAsync<Category>(
        `SELECT c.id, c.name, c.image_uri, COUNT(p.id) AS product_count
         FROM Categories c
         LEFT JOIN Products p ON p.category_id = c.id
         GROUP BY c.id
         ORDER BY c.id DESC`,
      );
      setCategories(result);
    } catch (error) {
      console.error("Lỗi khi tải danh mục:", error);
    }
  }, [db]);

  // 4. Lệnh này giúp tự động chạy hàm loadCategories() ngay khi vừa mở màn hình lên
  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // 5. Hàm Thêm loại sản phẩm mới vào Database
  const addCategory = async () => {
    if (categoryName.trim() === "") {
      Alert.alert("Thông báo", "Vui lòng nhập tên loại sản phẩm!");
      return;
    }

    try {
      const finalImageUri = await saveCategoryImagePermanently(categoryImageUri);
      await db.runAsync("INSERT INTO Categories (name, image_uri) VALUES (?, ?)", [
        categoryName.trim(),
        finalImageUri,
      ]);

      setCategoryName(""); // Xóa trắng ô nhập liệu sau khi thêm xong
      setCategoryImageUri(null);
      setIsCreateVisible(false);
      loadCategories(); // Tải lại danh sách để hiện cái mới thêm
      Alert.alert("Thành công", "Đã thêm loại sản phẩm!");
    } catch (error) {
      console.error("Lỗi khi thêm danh mục:", error);
    }
  };

  // 6. Hàm Xóa loại sản phẩm
  const deleteCategory = async (category: Category) => {
    try {
      // Kiểm tra xem có sản phẩm nào thuộc danh mục này không
      const countResult = await db.getFirstAsync<{ count: number }>(
        "SELECT COUNT(*) as count FROM Products WHERE category_id = ?",
        [category.id],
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
              await db.runAsync("DELETE FROM Categories WHERE id = ?", [category.id]);
              await deleteImage(category.image_uri);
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
      const finalImageUri =
        editingImageUri === editingCategory.image_uri
          ? editingImageUri
          : await saveCategoryImagePermanently(editingImageUri);

      await db.runAsync(
        "UPDATE Categories SET name = ?, image_uri = ? WHERE id = ?",
        [trimmed, finalImageUri, editingCategory.id],
      );

      if (editingCategory.image_uri && editingCategory.image_uri !== finalImageUri) {
        await deleteImage(editingCategory.image_uri);
      }
      setEditingCategory(null);
      setEditingImageUri(null);
      loadCategories();
    } catch (error) {
      Alert.alert("Lỗi", "Không thể đổi tên danh mục.");
      console.error("Lỗi khi đổi tên danh mục:", error);
    }
  };

  const chooseCategoryImage = async (
    source: "camera" | "library",
    onSelected: (uri: string) => void,
  ) => {
    if (source === "camera") {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Cần quyền camera", "Vui lòng cho phép ứng dụng sử dụng camera.");
        return;
      }
    }

    const result =
      source === "camera"
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ["images"],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.7,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.7,
          });

    if (!result.canceled) {
      onSelected(result.assets[0].uri);
    }
  };

  const openImageMenu = (
    onSelected: (uri: string) => void,
    onRemove?: () => void,
  ) => {
    Alert.alert("Ảnh danh mục", "Chọn nguồn ảnh", [
      {
        text: "Chụp ảnh",
        onPress: () => chooseCategoryImage("camera", onSelected),
      },
      {
        text: "Chọn từ thư viện",
        onPress: () => chooseCategoryImage("library", onSelected),
      },
      ...(onRemove
        ? [{ text: "Xóa ảnh", style: "destructive" as const, onPress: onRemove }]
        : []),
      { text: "Hủy", style: "cancel" },
    ]);
  };

  return (
    <View style={styles.container}>
      <PageHeader
        title="Danh mục"
        subtitle={`${categories.length} nhóm sản phẩm`}
        icon="category"
      />

      <View style={styles.summaryStrip}>
        <View style={styles.summaryIcon}>
          <MaterialIcons name="photo-library" size={20} color={colors.primary} />
        </View>
        <View style={styles.summaryCopy}>
          <Text style={styles.summaryTitle}>Bộ sưu tập danh mục</Text>
          <Text style={styles.summaryText}>Dùng ảnh rõ ràng để tìm đồ uống nhanh hơn</Text>
        </View>
      </View>

      <FlatList
        data={categories}
        numColumns={2}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.categoryRow}
        renderItem={({ item }) => (
          <View style={styles.categoryItem}>
            {item.image_uri ? (
              <Image source={{ uri: item.image_uri }} style={styles.categoryThumbnail} />
            ) : (
              <View style={styles.categoryIcon}>
                <MaterialIcons name="local-drink" size={34} color={colors.primary} />
              </View>
            )}
            <Text style={styles.categoryName} numberOfLines={2}>{item.name}</Text>
            <View style={styles.categoryFooter}>
              <Text style={styles.categoryCount}>{item.product_count} sản phẩm</Text>
              <View style={styles.categoryActions}>
              <TouchableOpacity
                style={styles.iconButton}
                onPress={() => {
                  setEditingCategory(item);
                  setEditingName(item.name);
                  setEditingImageUri(item.image_uri);
                }}
              >
                <MaterialIcons name="edit" size={20} color={colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.iconButton, styles.deleteIconButton]} onPress={() => deleteCategory(item)}>
                <MaterialIcons name="delete-outline" size={21} color={colors.danger} />
              </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="create-new-folder"
            title="Chưa có danh mục"
            description="Tạo nhóm đầu tiên để quản lý sản phẩm dễ dàng hơn."
          />
        }
      />

      <FloatingActionButton
        label="Danh mục mới"
        icon="add"
        onPress={() => setIsCreateVisible(true)}
      />

      <BottomSheet
        visible={isCreateVisible}
        title="Thêm danh mục"
        scrollable
        onClose={() => {
          setIsCreateVisible(false);
          setCategoryName("");
          setCategoryImageUri(null);
        }}
      >
        <TouchableOpacity
          style={styles.sheetImagePicker}
          onPress={() => openImageMenu(setCategoryImageUri, categoryImageUri ? () => setCategoryImageUri(null) : undefined)}
          accessibilityLabel="Chọn ảnh cho danh mục mới"
        >
          {categoryImageUri ? (
            <Image source={{ uri: categoryImageUri }} style={styles.sheetImagePreview} />
          ) : (
            <View style={styles.sheetImagePlaceholder}>
              <MaterialIcons name="add-a-photo" size={34} color={colors.primary} />
              <Text style={styles.sheetImageText}>Thêm ảnh đại diện</Text>
              <Text style={styles.sheetImageHint}>Ảnh vuông sẽ hiển thị đẹp nhất</Text>
            </View>
          )}
        </TouchableOpacity>
        <Text style={styles.fieldLabel}>Tên danh mục</Text>
        <TextInput
          style={styles.modalInput}
          placeholder="Ví dụ: Trà trái cây"
          placeholderTextColor={colors.textMuted}
          value={categoryName}
          onChangeText={setCategoryName}
          returnKeyType="done"
          onSubmitEditing={addCategory}
          autoFocus
        />
        <TouchableOpacity style={styles.sheetSaveButton} onPress={addCategory}>
          <Text style={styles.sheetSaveText}>Tạo danh mục</Text>
          <MaterialIcons name="arrow-forward" size={20} color={colors.surface} />
        </TouchableOpacity>
      </BottomSheet>

      <BottomSheet
        visible={editingCategory !== null}
        title="Chỉnh sửa danh mục"
        scrollable
        onClose={() => {
          setEditingCategory(null);
          setEditingImageUri(null);
        }}
      >
        <View>
            <TouchableOpacity
              style={styles.editImagePicker}
              onPress={() =>
                openImageMenu(
                  setEditingImageUri,
                  editingImageUri ? () => setEditingImageUri(null) : undefined,
                )
              }
              accessibilityLabel="Thay ảnh danh mục"
            >
              {editingImageUri ? (
                <Image source={{ uri: editingImageUri }} style={styles.editImagePreview} />
              ) : (
                <View style={styles.editImagePlaceholder}>
                  <MaterialIcons name="add-a-photo" size={30} color={colors.primary} />
                  <Text style={styles.editImageText}>Thêm ảnh danh mục</Text>
                </View>
              )}
              <View style={styles.editImageBadge}>
                <MaterialIcons name="edit" size={15} color={colors.surface} />
              </View>
            </TouchableOpacity>
            <TextInput
              style={styles.modalInput}
              value={editingName}
              onChangeText={setEditingName}
              autoFocus
              selectTextOnFocus
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => {
                  setEditingCategory(null);
                  setEditingImageUri(null);
                }}
              >
                <Text style={styles.modalCancelText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={renameCategory}>
                <Text style={styles.modalSaveText}>Lưu</Text>
              </TouchableOpacity>
            </View>
        </View>
      </BottomSheet>
    </View>
  );
}

// Phần trang trí giao diện (CSS)
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  title: { fontSize: 22, fontWeight: "bold", marginBottom: 20, color: colors.ink },
  summaryStrip: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: spacing.xl,
    marginBottom: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
  },
  summaryIcon: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  summaryCopy: { flex: 1, marginLeft: spacing.md },
  summaryTitle: { color: colors.ink, fontSize: 14, fontWeight: "800" },
  summaryText: { color: colors.textMuted, fontSize: 11, lineHeight: 16, marginTop: 2 },
  createRow: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: spacing.xl,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  categoryImagePicker: {
    width: 58,
    height: 58,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
    borderStyle: "dashed",
    overflow: "hidden",
  },
  categoryImagePickerPreview: {
    width: "100%",
    height: "100%",
  },
  categoryImagePickerText: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: "700",
    marginTop: 2,
  },
  inputContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    ...shadow.card,
  },
  input: {
    flex: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: 14,
    color: colors.text,
    fontSize: 15,
  },
  addButton: {
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
    width: 42,
    height: 42,
    borderRadius: radius.sm,
  },
  addButtonText: { color: colors.surface, fontWeight: "bold", fontSize: 16 },
  listContent: { paddingHorizontal: spacing.xl, paddingBottom: 100 },
  categoryRow: { gap: spacing.md },
  categoryItem: {
    width: "48%",
    minWidth: 0,
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  categoryInfo: { flexDirection: "row", alignItems: "center", flex: 1 },
  categoryIcon: {
    width: "100%",
    height: 106,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryThumbnail: {
    width: "100%",
    height: 106,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
  },
  categoryCopy: { flex: 1 },
  categoryName: {
    minHeight: 40,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "800",
    color: colors.ink,
    marginTop: spacing.md,
  },
  categoryFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.sm,
  },
  categoryCount: { flex: 1, fontSize: 10, color: colors.textMuted },
  categoryActions: { flexDirection: "row", gap: spacing.xs },
  iconButton: { width: 30, height: 30, borderRadius: radius.sm, alignItems: "center", justifyContent: "center", backgroundColor: colors.primarySoft },
  deleteIconButton: { backgroundColor: colors.dangerSoft },
  emptyText: {
    textAlign: "center",
    color: colors.textMuted,
    marginTop: 30,
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: "center",
    alignItems: "center",
  },
  modalBox: {
    width: "86%",
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xxl,
    ...shadow.raised,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.ink,
    marginBottom: 14,
    textAlign: "center",
  },
  sheetImagePicker: {
    width: "100%",
    height: 170,
    marginBottom: spacing.xl,
    borderRadius: radius.lg,
    overflow: "hidden",
    backgroundColor: colors.primarySoft,
  },
  sheetImagePreview: {
    width: "100%",
    height: "100%",
  },
  sheetImagePlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.primary,
    borderStyle: "dashed",
    borderRadius: radius.lg,
  },
  sheetImageText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "800",
    marginTop: spacing.sm,
  },
  sheetImageHint: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: spacing.xs,
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: spacing.sm,
  },
  sheetSaveButton: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    marginBottom: spacing.sm,
  },
  sheetSaveText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: "800",
  },
  editImagePicker: {
    width: 104,
    height: 104,
    borderRadius: radius.lg,
    alignSelf: "center",
    marginBottom: spacing.lg,
    backgroundColor: colors.primarySoft,
  },
  editImagePreview: {
    width: "100%",
    height: "100%",
    borderRadius: radius.lg,
  },
  editImagePlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.primary,
    borderStyle: "dashed",
    borderRadius: radius.lg,
  },
  editImageText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: "700",
    marginTop: spacing.xs,
  },
  editImageBadge: {
    position: "absolute",
    right: -4,
    bottom: -4,
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: 16,
    backgroundColor: colors.background,
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  modalCancelText: { color: colors.text, fontWeight: "700" },
  modalSaveBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: "center",
  },
  modalSaveText: { color: colors.surface, fontWeight: "700" },
});
