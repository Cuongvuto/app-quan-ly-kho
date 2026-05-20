import { MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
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

interface CartItem {
  id: number;
  name: string;
  price: number;
  image_uri: string | null;
  quantity: number;
  max_quantity: number;
  import_price: number;
}

// Định dạng tiền tệ: 100000 -> 100.000
const formatPrice = (price: number) => {
  return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};

export default function POSScreen() {
  const db = useSQLiteContext();

  const [categories, setCategories] = useState<any[]>([]);
  const [bestSellers, setBestSellers] = useState<any[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[] | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<any | null>(null);
  const [categoryProducts, setCategoryProducts] = useState<any[]>([]);

  const [isInvoiceVisible, setIsInvoiceVisible] = useState(false);
  const [transactionTime, setTransactionTime] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "transfer">("cash");

  useFocusEffect(
    useCallback(() => {
      loadInitialData();
      setSearchQuery("");
      setSearchResults(null);
      setSelectedCategory(null);
    }, []),
  );

  const loadInitialData = async () => {
    try {
      const cats = await db.getAllAsync("SELECT * FROM Categories ORDER BY id DESC");
      setCategories(cats);

      const bestSellersQuery = `
        SELECT p.*, COALESCE(SUM(oi.quantity), 0) as total_sold 
        FROM Products p 
        LEFT JOIN Order_Items oi ON p.id = oi.product_id 
        GROUP BY p.id 
        ORDER BY total_sold DESC 
        LIMIT 4
      `;
      const bests = await db.getAllAsync(bestSellersQuery);
      setBestSellers(bests);
    } catch (err) {
      console.error("Lỗi load initial data:", err);
    }
  };

  const handleSearch = async (text: string) => {
    setSearchQuery(text);
    if (text.trim() === "") {
      setSearchResults(null);
      return;
    }
    try {
      const results = await db.getAllAsync("SELECT * FROM Products WHERE name LIKE ?", [`%${text}%`]);
      setSearchResults(results);
    } catch (err) {
      console.error("Lỗi tìm kiếm:", err);
    }
  };

  const handleSelectCategory = async (category: any) => {
    setSelectedCategory(category);
    try {
      const products = await db.getAllAsync(
        "SELECT * FROM Products WHERE category_id = ? ORDER BY id DESC",
        [category.id],
      );
      setCategoryProducts(products);
    } catch (err) {
      console.error("Lỗi load sản phẩm theo danh mục:", err);
    }
  };

  const addToCart = (product: any) => {
    if (product.quantity <= 0) {
      Alert.alert("Hết hàng", "Sản phẩm này hiện không còn trong kho!");
      return;
    }

    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.id === product.id);
      if (existingItem) {
        if (existingItem.quantity >= product.quantity) {
          Alert.alert("Giới hạn", `Trong kho chỉ còn ${product.quantity} sản phẩm!`);
          return prevCart;
        }
        return prevCart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      } else {
        return [
          ...prevCart,
          {
            id: product.id,
            name: product.name,
            price: product.price,
            image_uri: product.image_uri,
            quantity: 1,
            max_quantity: product.quantity,
            import_price: product.import_price || 0,
          },
        ];
      }
    });
  };

  const decreaseQuantity = (productId: number) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.id === productId);
      if (existingItem && existingItem.quantity > 1) {
        return prevCart.map((item) =>
          item.id === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item,
        );
      } else {
        return prevCart.filter((item) => item.id !== productId);
      }
    });
  };

  const increaseQuantity = (productId: number) => {
    setCart((prevCart) =>
      prevCart.map((item) =>
        item.id === productId
          ? { ...item, quantity: item.quantity + 1 }
          : item,
      ),
    );
  };

  const totalAmount = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const openInvoice = () => {
    if (cart.length === 0) return;
    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, "0");
    setTransactionTime(
      `${pad(now.getHours())}:${pad(now.getMinutes())} - ${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`,
    );
    setIsInvoiceVisible(true);
  };

  const confirmCheckout = async () => {
    try {
      // Kiểm tra tồn kho thực tế trước khi lưu
      for (const item of cart) {
        const product = await db.getFirstAsync<{ quantity: number }>(
          "SELECT quantity FROM Products WHERE id = ?",
          [item.id],
        );
        if (!product || product.quantity < item.quantity) {
          Alert.alert("Lỗi", `Sản phẩm ${item.name} không còn đủ số lượng trong kho!`);
          return;
        }
      }

      const now = new Date();
      const pad = (n: number) => n.toString().padStart(2, "0");
      // Store as ISO datetime so SQLite strftime() works for grouping
      const isoString = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

      await db.withTransactionAsync(async () => {
        const orderResult = await db.runAsync(
          "INSERT INTO Orders (created_at, total_amount, status, payment_method) VALUES (?, ?, ?, ?)",
          [isoString, totalAmount, "completed", paymentMethod],
        );
        const orderId = orderResult.lastInsertRowId;

        for (const item of cart) {
          await db.runAsync(
            "INSERT INTO Order_Items (order_id, product_id, product_name_at_sale, quantity, price_at_sale, import_price_per_item) VALUES (?, ?, ?, ?, ?, ?)",
            [orderId, item.id, item.name, item.quantity, item.price, item.import_price],
          );
          await db.runAsync(
            "UPDATE Products SET quantity = quantity - ? WHERE id = ?",
            [item.quantity, item.id],
          );
        }
      });

      setIsInvoiceVisible(false);
      setCart([]);
      setPaymentMethod("cash");
      await loadInitialData();

      if (selectedCategory) {
        await handleSelectCategory(selectedCategory);
      }

      Alert.alert("Thành công", "Đã lưu hóa đơn thành công!");
    } catch (error) {
      console.log("Lỗi lưu hóa đơn:", error);
      Alert.alert("Lỗi", "Không thể hoàn tất giao dịch.");
    }
  };

  const renderProductCard = ({ item }: { item: any }) => {
    const isOutOfStock = item.quantity <= 0;
    const isLowStock = item.quantity > 0 && item.quantity <= 5;
    return (
      <TouchableOpacity
        style={[styles.productCard, isOutOfStock && styles.productCardDisabled]}
        onPress={() => addToCart(item)}
        activeOpacity={isOutOfStock ? 1 : 0.7}
      >
        {item.image_uri ? (
          <Image source={{ uri: item.image_uri }} style={styles.productImage} />
        ) : (
          <View style={[styles.productImage, styles.noImage]}>
            <MaterialIcons name="image" size={30} color="#ccc" />
          </View>
        )}
        <Text style={styles.productName} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.productPrice}>{formatPrice(item.price)}đ</Text>
        {isOutOfStock ? (
          <Text style={styles.outOfStockText}>Hết hàng</Text>
        ) : isLowStock ? (
          <Text style={styles.lowStockText}>Sắp hết: {item.quantity}</Text>
        ) : (
          <Text style={styles.productStock}>Kho: {item.quantity}</Text>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <MaterialIcons
          name="search"
          size={24}
          color="#888"
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Tìm kiếm sản phẩm..."
          value={searchQuery}
          onChangeText={handleSearch}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => handleSearch("")}>
            <MaterialIcons name="close" size={24} color="#888" />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        style={styles.mainContent}
        showsVerticalScrollIndicator={false}
      >
        {searchResults !== null ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Kết quả tìm kiếm ({searchResults.length})
            </Text>
            {searchResults.length === 0 ? (
              <Text style={styles.emptyText}>
                Không có sản phẩm nào phù hợp.
              </Text>
            ) : (
              <FlatList
                data={searchResults}
                keyExtractor={(item) => item.id.toString()}
                numColumns={2}
                renderItem={renderProductCard}
                scrollEnabled={false}
              />
            )}
          </View>
        ) : selectedCategory !== null ? (
          <View style={styles.section}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => setSelectedCategory(null)}
            >
              <MaterialIcons name="arrow-back" size={24} color="#2e64e5" />
              <Text style={styles.backButtonText}>
                Quay lại / {selectedCategory.name}
              </Text>
            </TouchableOpacity>

            {categoryProducts.length === 0 ? (
              <Text style={styles.emptyText}>
                Chưa có sản phẩm trong loại này.
              </Text>
            ) : (
              <FlatList
                data={categoryProducts}
                keyExtractor={(item) => item.id.toString()}
                numColumns={2}
                renderItem={renderProductCard}
                scrollEnabled={false}
              />
            )}
          </View>
        ) : (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>🔥 Bán Chạy Nhất</Text>
              {bestSellers.length === 0 ? (
                <Text style={styles.emptyText}>Chưa có dữ liệu bán hàng.</Text>
              ) : (
                <FlatList
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  data={bestSellers}
                  keyExtractor={(item) => item.id.toString()}
                  renderItem={renderProductCard}
                  contentContainerStyle={{ gap: 10 }}
                />
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Danh Mục Sản Phẩm</Text>
              <View style={styles.categoryGrid}>
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    style={styles.categoryCard}
                    onPress={() => handleSelectCategory(cat)}
                  >
                    <MaterialIcons name="category" size={30} color="#2e64e5" />
                    <Text style={styles.categoryName} numberOfLines={1}>
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                ))}
                {categories.length === 0 && (
                  <Text style={styles.emptyText}>
                    Hãy thêm loại sản phẩm ở Tab Phân Loại.
                  </Text>
                )}
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* GIỎ HÀNG */}
      {cart.length > 0 && (
        <View style={styles.cartContainer}>
          <Text style={styles.cartTitle}>Giỏ hàng ({totalItems} món)</Text>

          <FlatList
            data={cart}
            keyExtractor={(item) => item.id.toString()}
            style={{ maxHeight: 180 }}
            renderItem={({ item }) => (
              <View style={styles.cartItem}>
                {item.image_uri ? (
                  <Image
                    source={{ uri: item.image_uri }}
                    style={styles.cartItemImage}
                  />
                ) : (
                  <View style={[styles.cartItemImage, styles.noImage]}>
                    <MaterialIcons name="image" size={20} color="#ccc" />
                  </View>
                )}

                <View style={styles.cartItemInfo}>
                  <Text style={styles.cartItemName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.cartItemPriceUnit}>
                    {formatPrice(item.price)}đ
                  </Text>
                </View>

                <View style={styles.cartAction}>
                  <TouchableOpacity
                    onPress={() => decreaseQuantity(item.id)}
                    style={styles.btnAction}
                  >
                    <MaterialIcons name="remove" size={20} color="#fff" />
                  </TouchableOpacity>
                  <Text style={styles.cartItemQuantity}>{item.quantity}</Text>
                  <TouchableOpacity
                    onPress={() => increaseQuantity(item.id)}
                    style={styles.btnAction}
                  >
                    <MaterialIcons name="add" size={20} color="#fff" />
                  </TouchableOpacity>
                </View>

                <Text style={styles.cartItemPrice}>
                  {formatPrice(item.price * item.quantity)}đ
                </Text>
              </View>
            )}
          />

          <View style={styles.checkoutSection}>
            <View>
              <Text style={styles.totalText}>Tổng cộng:</Text>
              <Text style={styles.totalAmount}>
                {formatPrice(totalAmount)}đ
              </Text>
            </View>
            <TouchableOpacity style={styles.checkoutBtn} onPress={openInvoice}>
              <Text style={styles.checkoutBtnText}>THANH TOÁN</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* MODAL HÓA ĐƠN */}
      <Modal
        visible={isInvoiceVisible}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.invoiceContainer}>
            <Text style={styles.invoiceHeader}>HÓA ĐƠN BÁN HÀNG</Text>
            <Text style={styles.invoiceTime}>{transactionTime}</Text>

            <Text style={styles.invoiceBigTotal}>
              {formatPrice(totalAmount)}đ
            </Text>

            <View style={styles.invoiceDivider} />

            <ScrollView style={styles.invoiceItems}>
              {cart.map((item) => (
                <View key={item.id} style={styles.invoiceItemRow}>
                  <Text style={styles.invoiceItemName}>
                    {item.name} (x{item.quantity})
                  </Text>
                  <Text style={styles.invoiceItemPrice}>
                    {formatPrice(item.price * item.quantity)}đ
                  </Text>
                </View>
              ))}
            </ScrollView>

            <View style={styles.invoiceDivider} />

            <Text style={styles.paymentLabel}>Phương thức thanh toán</Text>
            <View style={styles.paymentMethodContainer}>
              <TouchableOpacity
                style={[
                  styles.paymentBtn,
                  paymentMethod === "cash" && styles.paymentBtnActive,
                ]}
                onPress={() => setPaymentMethod("cash")}
              >
                <MaterialIcons
                  name="payments"
                  size={24}
                  color={paymentMethod === "cash" ? "#fff" : "#555"}
                />
                <Text
                  style={[
                    styles.paymentBtnText,
                    paymentMethod === "cash" && styles.paymentBtnTextActive,
                  ]}
                >
                  Tiền mặt
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.paymentBtn,
                  paymentMethod === "transfer" && styles.paymentBtnActive,
                ]}
                onPress={() => setPaymentMethod("transfer")}
              >
                <MaterialIcons
                  name="account-balance"
                  size={24}
                  color={paymentMethod === "transfer" ? "#fff" : "#555"}
                />
                <Text
                  style={[
                    styles.paymentBtnText,
                    paymentMethod === "transfer" && styles.paymentBtnTextActive,
                  ]}
                >
                  Chuyển khoản
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.invoiceActions}>
              <TouchableOpacity
                style={[styles.invoiceBtn, styles.btnCancel]}
                onPress={() => setIsInvoiceVisible(false)}
              >
                <Text style={styles.btnCancelText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.invoiceBtn, styles.btnDone]}
                onPress={confirmCheckout}
              >
                <Text style={styles.btnDoneText}>Xong</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f6f8" },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    margin: 15,
    paddingHorizontal: 15,
    borderRadius: 10,
    elevation: 2,
    height: 50,
  },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, fontSize: 16 },

  mainContent: { flex: 1, paddingHorizontal: 15 },
  section: { marginBottom: 25 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#333",
  },
  emptyText: { color: "#888", fontStyle: "italic" },

  backButton: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
    backgroundColor: "#eef2ff",
    padding: 10,
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  backButtonText: {
    color: "#2e64e5",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 5,
  },

  categoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 15 },
  categoryCard: {
    width: "47%",
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 12,
    alignItems: "center",
    elevation: 2,
  },
  categoryName: {
    marginTop: 10,
    fontSize: 16,
    fontWeight: "600",
    color: "#444",
  },

  productCard: {
    width: 150,
    backgroundColor: "#fff",
    margin: 5,
    borderRadius: 10,
    padding: 10,
    alignItems: "center",
    elevation: 2,
  },
  productCardDisabled: { opacity: 0.6 },
  productImage: { width: 70, height: 70, borderRadius: 10, marginBottom: 10 },
  noImage: {
    backgroundColor: "#eee",
    justifyContent: "center",
    alignItems: "center",
  },
  productName: { fontSize: 15, fontWeight: "bold", textAlign: "center" },
  productPrice: {
    fontSize: 14,
    color: "#e52e2e",
    fontWeight: "bold",
    marginTop: 5,
  },
  productStock: { fontSize: 12, color: "#666", marginTop: 3 },
  outOfStockText: {
    fontSize: 12,
    color: "#ff4d4d",
    fontWeight: "bold",
    marginTop: 3,
  },
  lowStockText: {
    fontSize: 12,
    color: "#ffa500",
    fontWeight: "bold",
    marginTop: 3,
  },

  cartContainer: {
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderColor: "#ddd",
    padding: 15,
    elevation: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  cartTitle: { fontSize: 16, fontWeight: "bold", marginBottom: 10 },
  cartItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  cartItemImage: { width: 40, height: 40, borderRadius: 6, marginRight: 10 },
  cartItemInfo: { flex: 1, justifyContent: "center" },
  cartItemName: { fontSize: 15, fontWeight: "500" },
  cartItemPriceUnit: { fontSize: 12, color: "#888", marginTop: 2 },

  cartAction: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 10,
  },
  btnAction: { backgroundColor: "#2e64e5", borderRadius: 5, padding: 2 },
  cartItemQuantity: { marginHorizontal: 10, fontSize: 16, fontWeight: "bold" },
  cartItemPrice: {
    width: 80,
    textAlign: "right",
    fontWeight: "bold",
    color: "#e52e2e",
    fontSize: 15,
  },

  checkoutSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: "#eee",
  },
  totalText: { fontSize: 14, color: "#666" },
  totalAmount: { fontSize: 22, fontWeight: "bold", color: "#e52e2e" },
  checkoutBtn: {
    backgroundColor: "#28a745",
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 8,
  },
  checkoutBtnText: { color: "#fff", fontSize: 16, fontWeight: "bold" },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  invoiceContainer: {
    width: "85%",
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 20,
    maxHeight: "80%",
  },
  invoiceHeader: {
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
    color: "#333",
  },
  invoiceTime: {
    textAlign: "center",
    color: "#888",
    marginBottom: 20,
    fontSize: 13,
  },
  invoiceBigTotal: {
    fontSize: 36,
    fontWeight: "bold",
    textAlign: "center",
    color: "#e52e2e",
    marginBottom: 20,
  },
  invoiceDivider: {
    height: 1,
    backgroundColor: "#eee",
    marginVertical: 15,
    borderStyle: "dashed",
    borderWidth: 1,
    borderColor: "#ccc",
  },
  invoiceItems: { flexGrow: 0 },
  invoiceItemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  invoiceItemName: { flex: 1, fontSize: 15, color: "#444" },
  invoiceItemPrice: { fontSize: 15, fontWeight: "bold", color: "#333" },
  invoiceActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  invoiceBtn: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginHorizontal: 5,
  },
  btnCancel: { backgroundColor: "#f4f6f8" },
  btnCancelText: { color: "#ff4d4d", fontWeight: "bold", fontSize: 16 },
  btnDone: { backgroundColor: "#2e64e5" },
  btnDoneText: { color: "#fff", fontWeight: "bold", fontSize: 16 },

  // Thêm style cho phần chọn phương thức thanh toán
  paymentLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#444",
    marginBottom: 12,
    textAlign: "center",
  },
  paymentMethodContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 24,
    gap: 12,
  },
  paymentBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f0f2f5",
    paddingVertical: 14,
    borderRadius: 10,
    gap: 8,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  paymentBtnActive: {
    backgroundColor: "#2e64e5",
    borderColor: "#2e64e5",
  },
  paymentBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#555",
  },
  paymentBtnTextActive: {
    color: "#fff",
  },
});