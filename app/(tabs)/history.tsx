import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import React, { useState, useCallback } from "react";
import {
    ActivityIndicator,
    Alert,
    FlatList,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { colors, radius, shadow, spacing } from "@/src/theme";

export default function HistoryScreen() {
  const db = useSQLiteContext();
  const [orders, setOrders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "week" | "month">("all");

  // Format ISO date string for display
  const formatDate = (iso: string) => {
    // Handle old locale-string format gracefully
    if (!iso || !iso.includes("-")) return iso;
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    const pad = (n: number) => n.toString().padStart(2, "0");
    return `${pad(d.getHours())}:${pad(d.getMinutes())} - ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  };

  // Hàm tải danh sách hóa đơn từ Database
  const loadOrders = useCallback(async () => {
    try {
      setIsLoading(true);
      let whereClause = "";
      if (dateFilter === "today") {
        whereClause = "WHERE date(created_at) = date('now', 'localtime')";
      } else if (dateFilter === "week") {
        whereClause = "WHERE date(created_at) >= date('now', '-6 days', 'localtime')";
      } else if (dateFilter === "month") {
        whereClause = "WHERE strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now', 'localtime')";
      }
      const result = await db.getAllAsync(
        `SELECT * FROM Orders ${whereClause} ORDER BY id DESC`,
      );
      setOrders(result);
    } catch (error) {
      console.log("Lỗi khi tải lịch sử hóa đơn:", error);
    } finally {
      setIsLoading(false);
    }
  }, [dateFilter, db]);

  // Tự động load lại dữ liệu mỗi khi mở màn hình này
  useFocusEffect(
    useCallback(() => {
      loadOrders();
    }, [loadOrders]),
  );

  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [isDetailModalVisible, setIsDetailModalVisible] = useState(false);
  const [orderItems, setOrderItems] = useState<any[]>([]);

  // Hàm tải chi tiết đơn hàng và mở Modal
  const viewOrderDetails = async (order: any) => {
    try {
      const items = await db.getAllAsync(
        "SELECT * FROM Order_Items WHERE order_id = ?",
        [order.id],
      );
      setOrderItems(items);
      setSelectedOrder(order);
      setIsDetailModalVisible(true);
    } catch (error) {
      console.log("Lỗi khi tải chi tiết hóa đơn:", error);
      Alert.alert("Lỗi", "Không thể tải chi tiết hóa đơn.");
    }
  };

  // Hàm hủy đơn hàng và trả hàng về kho
  const handleCancelOrder = async () => {
    if (!selectedOrder) return;
    
    Alert.alert(
      "Xác nhận hủy đơn",
      `Bạn có chắc chắn muốn hủy hóa đơn #${selectedOrder.id}?\n\nLưu ý: Số lượng các sản phẩm trong hóa đơn sẽ được hoàn lại vào kho.`,
      [
        { text: "Bỏ qua", style: "cancel" },
        {
          text: "Đồng ý hủy",
          style: "destructive",
          onPress: async () => {
            try {
              await db.withTransactionAsync(async () => {
                // 1. Hoàn lại số lượng tồn kho cho các sản phẩm
                for (const item of orderItems) {
                  if (item.product_id) {
                    await db.runAsync(
                      "UPDATE Products SET quantity = quantity + ? WHERE id = ?",
                      [item.quantity, item.product_id],
                    );
                  }
                }

                // 2. Cập nhật trạng thái đơn hàng thành 'cancelled'
                await db.runAsync(
                  "UPDATE Orders SET status = 'cancelled' WHERE id = ?",
                  [selectedOrder.id],
                );
              });

              setIsDetailModalVisible(false);
              setSelectedOrder(null);
              setOrderItems([]);
              
              // Tải lại danh sách đơn hàng
              await loadOrders();
              
              Alert.alert("Thành công", "Đã hủy hóa đơn và hoàn kho thành công!");
            } catch (error) {
              console.log("Lỗi khi hủy hóa đơn:", error);
              Alert.alert("Lỗi", "Không thể hủy hóa đơn này.");
            }
          },
        },
      ],
    );
  };

  // Hàm định dạng tiền tệ VNĐ
  const formatCurrency = (amount: number) => {
    return amount.toLocaleString("vi-VN") + " đ";
  };

  // Giao diện cho từng thẻ Hóa đơn
  const renderOrderItem = ({ item }: { item: any }) => {
    // Xác định màu sắc và chữ dựa trên trạng thái
    const isCompleted = item.status === "completed";
    const statusText = isCompleted ? "Thành công" : "Đã hủy";
    const statusColor = isCompleted ? colors.success : colors.danger;

    const paymentText =
      item.payment_method === "cash" ? "Tiền mặt" : "Chuyển khoản";

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => viewOrderDetails(item)}
      >
        <View style={[styles.orderIcon, !isCompleted && styles.orderIconCancelled]}>
          <MaterialIcons
            name={isCompleted ? "receipt-long" : "receipt"}
            size={22}
            color={isCompleted ? colors.primary : colors.danger}
          />
        </View>
        <View style={styles.orderContent}>
          <View style={styles.cardHeader}>
            <Text style={styles.orderId}>Đơn #{item.id}</Text>
            <View style={[styles.statusBadge, { backgroundColor: isCompleted ? colors.successSoft : colors.dangerSoft }]}>
              <Text style={[styles.statusText, { color: statusColor }]}>{statusText}</Text>
            </View>
          </View>
            <Text style={styles.totalAmount}>
              {formatCurrency(item.total_amount)}
            </Text>
          <View style={styles.orderMeta}>
            <Text style={styles.orderDate}>{formatDate(item.created_at)}</Text>
            <View style={styles.metaDot} />
            <Text style={styles.paymentMethod}>{paymentText}</Text>
          </View>
          {(item.customer_name || item.customer_phone) && (
            <View style={styles.customerMeta}>
              <MaterialIcons
                name="person-outline"
                size={13}
                color={colors.primary}
              />
              <Text style={styles.customerMetaText} numberOfLines={1}>
                {item.customer_name || "Khách lẻ"}
                {item.customer_phone ? ` · ${item.customer_phone}` : ""}
              </Text>
            </View>
          )}
        </View>
        <MaterialIcons name="chevron-right" size={22} color={colors.borderStrong} />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <PageHeader
        title="Đơn hàng"
        subtitle={`${orders.length} hóa đơn theo bộ lọc hiện tại`}
        icon="receipt-long"
      />

      <View style={styles.summaryCard}>
        <View>
          <Text style={styles.summaryLabel}>Doanh thu theo bộ lọc</Text>
          <Text style={styles.summaryValue}>
            {formatCurrency(
              orders
                .filter((order) => order.status === "completed")
                .reduce((sum, order) => sum + order.total_amount, 0),
            )}
          </Text>
        </View>
        <View style={styles.summaryCount}>
          <Text style={styles.summaryCountValue}>
            {orders.filter((order) => order.status === "completed").length}
          </Text>
          <Text style={styles.summaryCountLabel}>đơn thành công</Text>
        </View>
      </View>

      {/* BỘ LỌC NGÀY */}
      <View style={styles.filterBar}>
        {(["all", "today", "week", "month"] as const).map((f) => {
          const label = { all: "Tất cả", today: "Hôm nay", week: "7 ngày", month: "Tháng này" }[f];
          return (
            <TouchableOpacity
              key={f}
              style={[styles.filterTab, dateFilter === f && styles.filterTabActive]}
              onPress={() => setDateFilter(f)}
            >
              <Text style={[styles.filterTabText, dateFilter === f && styles.filterTabTextActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {isLoading ? (
        <ActivityIndicator
          size="large"
          color={colors.primary}
          style={{ marginTop: 50 }}
        />
      ) : orders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <EmptyState
            icon="receipt-long"
            title="Chưa có hóa đơn"
            description="Các giao dịch hoàn tất sẽ được lưu và hiển thị tại đây."
          />
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderOrderItem}
          contentContainerStyle={styles.listContainer}
        />
      )}

      {/* MODAL CHI TIẾT HÓA ĐƠN */}
      <BottomSheet
        visible={isDetailModalVisible}
        title={`Chi tiết đơn #${selectedOrder?.id || ""}`}
        onClose={() => setIsDetailModalVisible(false)}
      >
          <View style={styles.modalContent}>
            <Text style={styles.modalTime}>{formatDate(selectedOrder?.created_at ?? "")}</Text>

            <View style={styles.receiptDivider} />

            <ScrollView style={styles.receiptItems} showsVerticalScrollIndicator={false}>
              {orderItems.map((item) => (
                <View key={item.id} style={styles.receiptItemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.receiptItemName}>{item.product_name_at_sale}</Text>
                    <Text style={styles.receiptItemSubText}>
                      {formatCurrency(item.price_at_sale)} x {item.quantity}
                    </Text>
                  </View>
                  <Text style={styles.receiptItemTotal}>
                    {formatCurrency(item.price_at_sale * item.quantity)}
                  </Text>
                </View>
              ))}
            </ScrollView>

            <View style={styles.receiptDivider} />

            {(selectedOrder?.customer_name ||
              selectedOrder?.customer_phone) && (
              <View style={styles.customerReceipt}>
                <View style={styles.customerReceiptIcon}>
                  <MaterialIcons
                    name="person"
                    size={20}
                    color={colors.primary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.customerReceiptLabel}>Người mua</Text>
                  <Text style={styles.customerReceiptName}>
                    {selectedOrder?.customer_name || "Khách lẻ"}
                  </Text>
                  {selectedOrder?.customer_phone && (
                    <Text style={styles.customerReceiptPhone}>
                      {selectedOrder.customer_phone}
                    </Text>
                  )}
                </View>
              </View>
            )}

            <View style={styles.receiptRow}>
              <Text style={styles.receiptLabel}>Tổng cộng:</Text>
              <Text style={styles.receiptTotalAmount}>
                {selectedOrder ? formatCurrency(selectedOrder.total_amount) : "0 đ"}
              </Text>
            </View>

            {/* Profit row - calculated from order items */}
            {selectedOrder?.status === "completed" && (() => {
              const profit = orderItems.reduce((sum: number, it: any) => {
                return sum + (it.price_at_sale - (it.import_price_per_item || 0)) * it.quantity;
              }, 0);
              return (
                <View style={styles.receiptRow}>
                  <Text style={styles.receiptLabel}>Lợi nhuận:</Text>
                  <Text style={[styles.receiptTotalAmount, { color: colors.success }]}>
                    {formatCurrency(profit)}
                  </Text>
                </View>
              );
            })()}

            <View style={styles.receiptRow}>
              <Text style={styles.receiptLabel}>Thanh toán:</Text>
              <Text style={styles.receiptValue}>
                {selectedOrder?.payment_method === "cash" ? "Tiền mặt" : "Chuyển khoản"}
              </Text>
            </View>

            <View style={styles.receiptRow}>
              <Text style={styles.receiptLabel}>Trạng thái:</Text>
              <View
                style={[
                  styles.statusBadgeModal,
                  { backgroundColor: selectedOrder?.status === "completed" ? colors.success : colors.danger },
                ]}
              >
                <Text style={styles.statusTextModal}>
                  {selectedOrder?.status === "completed" ? "Thành công" : "Đã hủy"}
                </Text>
              </View>
            </View>

            <View style={styles.modalActions}>
              {selectedOrder?.status === "completed" && (
                <TouchableOpacity
                  style={[styles.modalActionBtn, styles.btnCancelOrder]}
                  onPress={handleCancelOrder}
                >
                  <MaterialIcons name="delete-forever" size={22} color={colors.surface} />
                  <Text style={styles.btnCancelOrderText}>HỦY ĐƠN HÀNG</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.modalActionBtn, styles.btnCloseOrder]}
                onPress={() => setIsDetailModalVisible(false)}
              >
                <Text style={styles.btnCloseOrderText}>ĐÓNG</Text>
              </TouchableOpacity>
            </View>
          </View>
      </BottomSheet>
    </View>
  );
}

// ==========================================
// PHẦN CSS (STYLESHEET)
// ==========================================
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  summaryCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: spacing.xl,
    marginBottom: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.ink,
  },
  summaryLabel: { color: colors.borderStrong, fontSize: 11, fontWeight: "700" },
  summaryValue: { color: colors.surface, fontSize: 22, fontWeight: "800", marginTop: spacing.xs },
  summaryCount: { alignItems: "flex-end" },
  summaryCountValue: { color: colors.accent, fontSize: 22, fontWeight: "900" },
  summaryCountLabel: { color: colors.borderStrong, fontSize: 10, marginTop: 1 },
  filterBar: {
    flexDirection: "row",
    marginHorizontal: spacing.xl,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.xs,
    gap: spacing.xs,
    borderRadius: radius.md,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: radius.sm,
  },
  filterTabActive: { backgroundColor: colors.surface, ...shadow.card },
  filterTabText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textMuted,
  },
  filterTabTextActive: { color: colors.primary },
  listContainer: { padding: spacing.xl },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  orderIcon: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    marginRight: spacing.md,
  },
  orderIconCancelled: { backgroundColor: colors.dangerSoft },
  orderContent: { flex: 1 },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  orderId: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.ink,
  },
  orderDate: {
    fontSize: 11,
    color: colors.textMuted,
  },
  orderMeta: { flexDirection: "row", alignItems: "center", marginTop: spacing.xs },
  customerMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginTop: spacing.xs,
  },
  customerMetaText: {
    flex: 1,
    color: colors.primary,
    fontSize: 11,
    fontWeight: "700",
  },
  metaDot: { width: 3, height: 3, borderRadius: radius.pill, backgroundColor: colors.borderStrong, marginHorizontal: spacing.sm },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginBottom: 10,
  },
  totalAmount: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.primary,
    marginTop: 3,
  },
  paymentMethod: {
    fontSize: 11,
    color: colors.textMuted,
  },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: radius.pill,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "800",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    padding: spacing.xl,
  },
  emptyText: {
    fontSize: 16,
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
  },
  closeModalBtn: {
    position: "absolute",
    top: 15,
    right: 15,
    zIndex: 10,
    padding: 5,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
    color: colors.ink,
    marginTop: 10,
  },
  modalSubTitle: {
    textAlign: "center",
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
    marginTop: 5,
  },
  modalTime: {
    textAlign: "left",
    color: colors.textMuted,
    fontSize: 13,
    marginBottom: spacing.sm,
  },
  receiptDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 15,
    borderStyle: "dashed",
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  receiptItems: {
    maxHeight: 200,
  },
  receiptItemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  receiptItemName: {
    fontSize: 15,
    fontWeight: "500",
    color: colors.ink,
  },
  receiptItemSubText: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
  receiptItemTotal: {
    fontSize: 15,
    fontWeight: "bold",
    color: colors.ink,
  },
  receiptRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  customerReceipt: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    marginBottom: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
  },
  customerReceiptIcon: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    marginRight: spacing.md,
  },
  customerReceiptLabel: {
    color: colors.textMuted,
    fontSize: 11,
  },
  customerReceiptName: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "800",
    marginTop: 1,
  },
  customerReceiptPhone: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
  },
  receiptLabel: {
    fontSize: 15,
    color: colors.textMuted,
  },
  receiptValue: {
    fontSize: 15,
    fontWeight: "500",
    color: colors.ink,
  },
  receiptTotalAmount: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.primary,
  },
  statusBadgeModal: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
  },
  statusTextModal: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: "bold",
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
    gap: 10,
  },
  modalActionBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 5,
  },
  btnCancelOrder: {
    backgroundColor: colors.danger,
  },
  btnCancelOrderText: {
    color: colors.surface,
    fontWeight: "bold",
    fontSize: 14,
  },
  btnCloseOrder: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  btnCloseOrderText: {
    color: colors.text,
    fontWeight: "bold",
    fontSize: 14,
  },
});
