import { MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import React, { useCallback, useEffect, useRef, useState } from "react";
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
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { colors, radius, shadow, spacing } from "@/src/theme";

interface CartItem {
  cart_key: string;
  id: number;
  name: string;
  size: string | null;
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
  const [isCartVisible, setIsCartVisible] = useState(false);
  const [transactionTime, setTransactionTime] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "transfer">("cash");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [sizeProduct, setSizeProduct] = useState<any | null>(null);
  const recommendationsRef = useRef<FlatList<any>>(null);
  const recommendationIndex = useRef(0);
  const recommendationDirection = useRef(1);

  const loadInitialData = useCallback(async () => {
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
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      loadInitialData();
      setSearchQuery("");
      setSearchResults(null);
      setSelectedCategory(null);
    }, [loadInitialData]),
  );

  useEffect(() => {
    recommendationIndex.current = 0;
    recommendationDirection.current = 1;
    if (bestSellers.length <= 1) return;

    const timer = setInterval(() => {
      let next =
        recommendationIndex.current + recommendationDirection.current;

      if (next >= bestSellers.length) {
        recommendationDirection.current = -1;
        next = bestSellers.length - 2;
      } else if (next < 0) {
        recommendationDirection.current = 1;
        next = 1;
      }

      recommendationIndex.current = next;
      recommendationsRef.current?.scrollToIndex({
        index: next,
        animated: true,
        viewPosition: 0.08,
      });
    }, 2800);

    return () => clearInterval(timer);
  }, [bestSellers.length]);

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

  const getProductSizes = (product: any) =>
    (["S", "M", "L"] as const)
      .map((label) => ({
        label,
        price: product[`price_${label.toLowerCase()}`],
      }))
      .filter((option) => option.price != null);

  const addVariantToCart = (
    product: any,
    size: string | null,
    unitPrice: number,
  ) => {
    if (product.quantity <= 0) {
      Alert.alert("Hết hàng", "Sản phẩm này hiện không còn trong kho!");
      return;
    }

    const cartKey = `${product.id}-${size ?? "default"}`;
    setCart((prevCart) => {
      const totalProductQuantity = prevCart
        .filter((item) => item.id === product.id)
        .reduce((sum, item) => sum + item.quantity, 0);
      if (totalProductQuantity >= product.quantity) {
        Alert.alert(
          "Giới hạn",
          `Trong kho chỉ còn ${product.quantity} sản phẩm!`,
        );
        return prevCart;
      }

      const existingItem = prevCart.find(
        (item) => item.cart_key === cartKey,
      );
      if (existingItem) {
        return prevCart.map((item) =>
          item.cart_key === cartKey
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }

      return [
        ...prevCart,
        {
          cart_key: cartKey,
          id: product.id,
          name: product.name,
          size,
          price: unitPrice,
          image_uri: product.image_uri,
          quantity: 1,
          max_quantity: product.quantity,
          import_price: product.import_price || 0,
        },
      ];
    });
    setSizeProduct(null);
  };

  const addToCart = (product: any) => {
    if (product.quantity <= 0) {
      Alert.alert("Hết hàng", "Sản phẩm này hiện không còn trong kho!");
      return;
    }

    const sizes = getProductSizes(product);
    if (sizes.length > 0) {
      setSizeProduct(product);
      return;
    }
    addVariantToCart(product, null, product.price);
  };

  const decreaseQuantity = (cartKey: string) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.cart_key === cartKey);
      if (existingItem && existingItem.quantity > 1) {
        return prevCart.map((item) =>
          item.cart_key === cartKey
            ? { ...item, quantity: item.quantity - 1 }
            : item,
        );
      }
      return prevCart.filter((item) => item.cart_key !== cartKey);
    });
  };

  const increaseQuantity = (cartKey: string) => {
    setCart((prevCart) => {
      const selected = prevCart.find((item) => item.cart_key === cartKey);
      if (!selected) return prevCart;

      const totalProductQuantity = prevCart
        .filter((item) => item.id === selected.id)
        .reduce((sum, item) => sum + item.quantity, 0);
      if (totalProductQuantity >= selected.max_quantity) {
        Alert.alert(
          "Giới hạn",
          `Trong kho chỉ còn ${selected.max_quantity} sản phẩm!`,
        );
        return prevCart;
      }

      return prevCart.map((item) =>
        item.cart_key === cartKey
          ? { ...item, quantity: item.quantity + 1 }
          : item,
      );
    });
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
    setIsCartVisible(false);
    setIsInvoiceVisible(true);
  };

  const confirmCheckout = async () => {
    try {
      const now = new Date();
      const pad = (n: number) => n.toString().padStart(2, "0");
      // Store as ISO datetime so SQLite strftime() works for grouping
      const isoString = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

      await db.withTransactionAsync(async () => {
        const requestedByProduct = cart.reduce<Record<number, number>>(
          (totals, item) => {
            totals[item.id] = (totals[item.id] ?? 0) + item.quantity;
            return totals;
          },
          {},
        );

        // Kiểm tra tổng số lượng của mọi size trước khi lưu.
        for (const [productId, requestedQuantity] of Object.entries(
          requestedByProduct,
        )) {
          const product = await db.getFirstAsync<{ quantity: number }>(
            "SELECT quantity FROM Products WHERE id = ?",
            [Number(productId)],
          );
          if (!product || product.quantity < requestedQuantity) {
            const item = cart.find(
              (cartItem) => cartItem.id === Number(productId),
            );
            throw new Error(
              `Sản phẩm ${item?.name ?? ""} không còn đủ số lượng trong kho!`,
            );
          }
        }

        const orderResult = await db.runAsync(
          `INSERT INTO Orders
            (created_at, total_amount, status, payment_method, customer_name, customer_phone)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            isoString,
            totalAmount,
            "completed",
            paymentMethod,
            customerName.trim() || null,
            customerPhone.trim() || null,
          ],
        );
        const orderId = orderResult.lastInsertRowId;

        for (const item of cart) {
          await db.runAsync(
            "INSERT INTO Order_Items (order_id, product_id, product_name_at_sale, quantity, price_at_sale, import_price_per_item) VALUES (?, ?, ?, ?, ?, ?)",
            [
              orderId,
              item.id,
              item.size ? `${item.name} - Size ${item.size}` : item.name,
              item.quantity,
              item.price,
              item.import_price,
            ],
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
      setCustomerName("");
      setCustomerPhone("");
      await loadInitialData();

      if (selectedCategory) {
        await handleSelectCategory(selectedCategory);
      }

      Alert.alert("Thành công", "Đã lưu hóa đơn thành công!");
    } catch (error: any) {
      console.log("Lỗi lưu hóa đơn:", error);
      Alert.alert("Lỗi", error.message || "Không thể hoàn tất giao dịch.");
    }
  };

  const renderProductCard = ({ item }: { item: any }) => {
    const isOutOfStock = item.quantity <= 0;
    const isLowStock =
      item.quantity > 0 &&
      item.quantity <= (item.low_stock_threshold ?? 5);
    const configuredSizes = getProductSizes(item);
    const displayedPrice =
      configuredSizes.length > 0
        ? Math.min(...configuredSizes.map((option) => Number(option.price)))
        : item.price;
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
            <MaterialIcons name="image" size={30} color={colors.borderStrong} />
          </View>
        )}
        <Text style={styles.productName} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.productPrice}>
          {configuredSizes.length > 0 ? "Từ " : ""}
          {formatPrice(displayedPrice)}đ
        </Text>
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
      <PageHeader
        title="Bán hàng"
        subtitle="Chọn sản phẩm và tạo đơn nhanh"
        icon="point-of-sale"
      />
      <View style={styles.searchContainer}>
        <MaterialIcons
          name="search"
          size={24}
          color={colors.textMuted}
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
            <MaterialIcons name="close" size={22} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        style={styles.mainContent}
        contentContainerStyle={cart.length > 0 ? styles.mainContentWithCart : undefined}
        showsVerticalScrollIndicator={false}
      >
        {searchResults !== null ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Kết quả tìm kiếm ({searchResults.length})
            </Text>
            {searchResults.length === 0 ? (
              <EmptyState
                icon="search-off"
                title="Không tìm thấy sản phẩm"
                description="Thử tìm bằng tên khác hoặc kiểm tra lại từ khóa."
              />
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
              <MaterialIcons name="arrow-back" size={22} color={colors.primary} />
              <Text style={styles.backButtonText}>
                Quay lại / {selectedCategory.name}
              </Text>
            </TouchableOpacity>

            {categoryProducts.length === 0 ? (
              <EmptyState
                title="Danh mục đang trống"
                description="Thêm sản phẩm mới từ tab Sản phẩm."
              />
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
              <View style={styles.sectionHeading}>
                <View>
                  <Text style={styles.sectionTitle}>Gợi ý hôm nay</Text>
                  <Text style={styles.sectionCaption}>Chạm để thêm nhanh vào giỏ</Text>
                </View>
                <MaterialIcons name="auto-awesome" size={20} color={colors.accent} />
              </View>
              {bestSellers.length === 0 ? (
                <EmptyState
                  icon="trending-up"
                  title="Chưa có dữ liệu bán hàng"
                  description="Sản phẩm nổi bật sẽ xuất hiện sau khi có đơn đầu tiên."
                />
              ) : (
                <FlatList
                  ref={recommendationsRef}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  data={bestSellers}
                  keyExtractor={(item) => item.id.toString()}
                  renderItem={renderProductCard}
                  contentContainerStyle={{ gap: 10 }}
                  getItemLayout={(_, index) => ({
                    length: 168,
                    offset: 168 * index,
                    index,
                  })}
                  onScrollToIndexFailed={({ index }) => {
                    recommendationsRef.current?.scrollToOffset({
                      offset: index * 160,
                      animated: true,
                    });
                  }}
                />
              )}
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeading}>
                <View>
                  <Text style={styles.sectionTitle}>Danh mục</Text>
                  <Text style={styles.sectionCaption}>Chọn nhóm đồ uống</Text>
                </View>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryGrid}
              >
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    style={styles.categoryCard}
                    onPress={() => handleSelectCategory(cat)}
                  >
                    {cat.image_uri ? (
                      <Image source={{ uri: cat.image_uri }} style={styles.categoryImage} />
                    ) : (
                      <View style={styles.categoryIcon}>
                        <MaterialIcons name="category" size={24} color={colors.primary} />
                      </View>
                    )}
                    <Text style={styles.categoryName} numberOfLines={2}>
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                ))}
                {categories.length === 0 && (
                  <EmptyState
                    icon="create-new-folder"
                    title="Chưa có danh mục"
                    description="Tạo danh mục ở tab Danh mục để sắp xếp sản phẩm."
                  />
                )}
              </ScrollView>
            </View>
          </>
        )}
      </ScrollView>

      {/* THANH GIỎ HÀNG NỔI */}
      {cart.length > 0 && (
        <TouchableOpacity
          style={styles.cartSummaryBar}
          onPress={() => setIsCartVisible(true)}
          activeOpacity={0.9}
        >
          <View style={styles.cartSummaryIcon}>
            <MaterialIcons name="shopping-bag" size={22} color={colors.surface} />
            <View style={styles.cartSummaryBadge}>
              <Text style={styles.cartSummaryBadgeText}>{totalItems}</Text>
            </View>
          </View>
          <View style={styles.cartSummaryCopy}>
            <Text style={styles.cartSummaryLabel}>Giỏ hàng</Text>
            <Text style={styles.cartSummaryAmount}>{formatPrice(totalAmount)}đ</Text>
          </View>
          <View style={styles.cartSummaryAction}>
            <Text style={styles.cartSummaryActionText}>Xem giỏ</Text>
            <MaterialIcons name="arrow-forward" size={18} color={colors.primary} />
          </View>
        </TouchableOpacity>
      )}

      <BottomSheet
        visible={isCartVisible}
        title={`Giỏ hàng · ${totalItems} món`}
        onClose={() => setIsCartVisible(false)}
      >
        <View style={styles.cartContainer}>
          <FlatList
            data={cart}
            keyExtractor={(item) => item.cart_key}
            style={{ maxHeight: 300 }}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <View style={styles.cartItem}>
                {item.image_uri ? (
                  <Image
                    source={{ uri: item.image_uri }}
                    style={styles.cartItemImage}
                  />
                ) : (
                  <View style={[styles.cartItemImage, styles.noImage]}>
                    <MaterialIcons name="image" size={20} color={colors.borderStrong} />
                  </View>
                )}

                <View style={styles.cartItemInfo}>
                  <Text style={styles.cartItemName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  {item.size && (
                    <Text style={styles.cartItemSize}>Size {item.size}</Text>
                  )}
                  <Text style={styles.cartItemPriceUnit}>
                    {formatPrice(item.price)}đ
                  </Text>
                </View>

                <View style={styles.cartAction}>
                  <TouchableOpacity
                    onPress={() => decreaseQuantity(item.cart_key)}
                    style={styles.btnAction}
                  >
                    <MaterialIcons name="remove" size={18} color={colors.primary} />
                  </TouchableOpacity>
                  <Text style={styles.cartItemQuantity}>{item.quantity}</Text>
                  <TouchableOpacity
                    onPress={() => increaseQuantity(item.cart_key)}
                    style={styles.btnAction}
                  >
                    <MaterialIcons name="add" size={18} color={colors.primary} />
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
              <Text style={styles.totalText}>Tổng thanh toán</Text>
              <Text style={styles.totalAmount}>
                {formatPrice(totalAmount)}đ
              </Text>
            </View>
            <TouchableOpacity style={styles.checkoutBtn} onPress={openInvoice}>
              <Text style={styles.checkoutBtnText}>Thanh toán</Text>
            </TouchableOpacity>
          </View>
        </View>
      </BottomSheet>

      <BottomSheet
        visible={isInvoiceVisible}
        title="Xác nhận thanh toán"
        onClose={() => setIsInvoiceVisible(false)}
        scrollable
      >
        <View style={styles.invoiceContainer}>
            <Text style={styles.invoiceTime}>{transactionTime}</Text>

            <Text style={styles.invoiceBigTotal}>
              {formatPrice(totalAmount)}đ
            </Text>

            <View style={styles.invoiceDivider} />

            <View style={styles.invoiceItems}>
              {cart.map((item) => (
                <View key={item.cart_key} style={styles.invoiceItemRow}>
                  <Text style={styles.invoiceItemName}>
                    {item.name}
                    {item.size ? ` · Size ${item.size}` : ""} (x
                    {item.quantity})
                  </Text>
                  <Text style={styles.invoiceItemPrice}>
                    {formatPrice(item.price * item.quantity)}đ
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.invoiceDivider} />

            <Text style={styles.customerTitle}>
              Thông tin người mua (không bắt buộc)
            </Text>
            <View style={styles.customerInputRow}>
              <TextInput
                style={styles.customerInput}
                value={customerName}
                onChangeText={setCustomerName}
                placeholder="Tên người mua"
                returnKeyType="next"
              />
              <TextInput
                style={styles.customerInput}
                value={customerPhone}
                onChangeText={setCustomerPhone}
                placeholder="Số điện thoại"
                keyboardType="phone-pad"
              />
            </View>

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
                  color={paymentMethod === "cash" ? colors.primary : colors.textMuted}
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
                  color={paymentMethod === "transfer" ? colors.primary : colors.textMuted}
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
                <Text style={styles.btnDoneText}>Hoàn tất</Text>
              </TouchableOpacity>
            </View>
        </View>
      </BottomSheet>

      <BottomSheet
        visible={sizeProduct !== null}
        title={sizeProduct ? `Chọn size · ${sizeProduct.name}` : "Chọn size"}
        onClose={() => setSizeProduct(null)}
      >
        <View style={styles.sizePickerContent}>
          <Text style={styles.sizePickerHint}>
            Mỗi size có thể có mức giá riêng.
          </Text>
          {sizeProduct &&
            getProductSizes(sizeProduct).map((option) => (
              <TouchableOpacity
                key={option.label}
                style={styles.sizeOption}
                onPress={() =>
                  addVariantToCart(
                    sizeProduct,
                    option.label,
                    Number(option.price),
                  )
                }
              >
                <View style={styles.sizeOptionBadge}>
                  <Text style={styles.sizeOptionBadgeText}>
                    {option.label}
                  </Text>
                </View>
                <Text style={styles.sizeOptionText}>
                  Size {option.label}
                </Text>
                <Text style={styles.sizeOptionPrice}>
                  {formatPrice(Number(option.price))}đ
                </Text>
                <MaterialIcons
                  name="add-circle"
                  size={24}
                  color={colors.primary}
                />
              </TouchableOpacity>
            ))}
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    marginHorizontal: spacing.xl,
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    height: 52,
    ...shadow.card,
  },
  searchIcon: { marginRight: spacing.sm },
  searchInput: { flex: 1, fontSize: 15, color: colors.text },

  mainContent: { flex: 1, paddingHorizontal: spacing.xl },
  mainContentWithCart: { paddingBottom: 88 },
  section: { marginBottom: spacing.xxxl },
  sectionHeading: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "800",
    color: colors.ink,
    letterSpacing: -0.2,
  },
  sectionCaption: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 1,
  },
  emptyText: { color: colors.textMuted },

  backButton: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.lg,
    backgroundColor: colors.primarySoft,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    alignSelf: "flex-start",
  },
  backButtonText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "700",
    marginLeft: spacing.xs,
  },

  categoryGrid: { flexDirection: "row", gap: spacing.md, paddingRight: spacing.xl },
  categoryCard: {
    width: 86,
    alignItems: "center",
  },
  categoryIcon: {
    width: 66,
    height: 66,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.surfaceStrong,
  },
  categoryImage: {
    width: 66,
    height: 66,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  categoryName: {
    marginTop: spacing.sm,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    color: colors.ink,
    textAlign: "center",
  },

  productCard: {
    width: 150,
    backgroundColor: colors.surface,
    margin: spacing.xs,
    borderRadius: radius.lg,
    padding: spacing.md,
    alignItems: "flex-start",
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  productCardDisabled: { opacity: 0.6 },
  productImage: { width: "100%", height: 108, borderRadius: radius.md, marginBottom: spacing.md },
  noImage: {
    backgroundColor: colors.surfaceMuted,
    justifyContent: "center",
    alignItems: "center",
  },
  productName: { fontSize: 15, fontWeight: "700", color: colors.ink },
  productPrice: {
    fontSize: 15,
    color: colors.primary,
    fontWeight: "800",
    marginTop: spacing.xs,
  },
  productStock: { fontSize: 12, color: colors.textMuted, marginTop: 3 },
  outOfStockText: {
    fontSize: 12,
    color: colors.danger,
    fontWeight: "bold",
    marginTop: 3,
  },
  lowStockText: {
    fontSize: 12,
    color: colors.warning,
    fontWeight: "bold",
    marginTop: 3,
  },

  cartContainer: {
    paddingBottom: spacing.xs,
  },
  cartSummaryBar: {
    position: "absolute",
    left: spacing.xl,
    right: spacing.xl,
    bottom: spacing.md,
    height: 64,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.ink,
    ...shadow.raised,
  },
  cartSummaryIcon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  cartSummaryBadge: {
    position: "absolute",
    top: -5,
    right: -5,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.ink,
  },
  cartSummaryBadgeText: {
    color: colors.ink,
    fontSize: 10,
    fontWeight: "900",
  },
  cartSummaryCopy: { flex: 1, marginLeft: spacing.md },
  cartSummaryLabel: { color: colors.borderStrong, fontSize: 11, fontWeight: "700" },
  cartSummaryAmount: { color: colors.surface, fontSize: 18, fontWeight: "800", marginTop: 1 },
  cartSummaryAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingVertical: 9,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  cartSummaryActionText: { color: colors.primary, fontSize: 12, fontWeight: "800" },
  cartItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  cartItemImage: { width: 40, height: 40, borderRadius: 6, marginRight: 10 },
  cartItemInfo: { flex: 1, justifyContent: "center" },
  cartItemName: { fontSize: 15, fontWeight: "700", color: colors.text },
  cartItemSize: {
    alignSelf: "flex-start",
    color: colors.primary,
    fontSize: 11,
    fontWeight: "800",
    marginTop: 2,
  },
  cartItemPriceUnit: { fontSize: 12, color: colors.textMuted, marginTop: 2 },

  cartAction: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 10,
  },
  btnAction: { backgroundColor: colors.primarySoft, borderRadius: radius.sm, padding: 5 },
  cartItemQuantity: { marginHorizontal: 10, fontSize: 15, fontWeight: "800", color: colors.ink },
  cartItemPrice: {
    width: 80,
    textAlign: "right",
    fontWeight: "bold",
    color: colors.primary,
    fontSize: 15,
  },

  checkoutSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  totalText: { fontSize: 13, color: colors.textMuted },
  totalAmount: { fontSize: 24, fontWeight: "800", color: colors.ink, letterSpacing: -0.4 },
  checkoutBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 13,
    paddingHorizontal: spacing.xxl,
    borderRadius: radius.md,
  },
  checkoutBtnText: { color: colors.surface, fontSize: 15, fontWeight: "800" },

  invoiceContainer: {
    width: "100%",
    paddingBottom: spacing.xs,
  },
  invoiceTime: {
    textAlign: "center",
    color: colors.textMuted,
    marginBottom: 20,
    fontSize: 13,
  },
  invoiceBigTotal: {
    fontSize: 34,
    fontWeight: "800",
    textAlign: "center",
    color: colors.primary,
    marginBottom: 20,
  },
  invoiceDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 15,
    borderStyle: "dashed",
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  invoiceItems: { flexGrow: 0 },
  invoiceItemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  invoiceItemName: { flex: 1, fontSize: 15, color: colors.text },
  invoiceItemPrice: { fontSize: 15, fontWeight: "700", color: colors.ink },
  customerTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
    marginBottom: spacing.sm,
  },
  customerInputRow: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  customerInput: {
    height: 48,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 14,
  },
  invoiceActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  invoiceBtn: {
    flex: 1,
    padding: 15,
    borderRadius: radius.md,
    alignItems: "center",
    marginHorizontal: 5,
  },
  btnCancel: { backgroundColor: colors.dangerSoft },
  btnCancelText: { color: colors.danger, fontWeight: "700", fontSize: 15 },
  btnDone: { backgroundColor: colors.primary },
  btnDoneText: { color: colors.surface, fontWeight: "800", fontSize: 15 },

  // Thêm style cho phần chọn phương thức thanh toán
  paymentLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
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
    backgroundColor: colors.surfaceMuted,
    paddingVertical: 14,
    borderRadius: radius.md,
    gap: 8,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  paymentBtnActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  paymentBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.textMuted,
  },
  paymentBtnTextActive: {
    color: colors.primary,
  },
  sizePickerContent: {
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  sizePickerHint: {
    color: colors.textMuted,
    fontSize: 13,
    marginBottom: spacing.xs,
  },
  sizeOption: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sizeOptionBadge: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  sizeOptionBadgeText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: "900",
  },
  sizeOptionText: {
    flex: 1,
    color: colors.ink,
    fontSize: 15,
    fontWeight: "700",
  },
  sizeOptionPrice: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: "800",
  },
});
