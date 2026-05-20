import { Stack, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import React, { useState, useCallback } from "react";
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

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
  const loadOrders = async () => {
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
  };

  // Tự động load lại dữ liệu mỗi khi mở màn hình này
  useFocusEffect(
    useCallback(() => {
      loadOrders();
    }, [dateFilter]),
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
    const statusColor = isCompleted ? "#4CAF50" : "#F44336"; // Xanh cho thành công, Đỏ cho đã hủy

    const paymentText =
      item.payment_method === "cash" ? "Tiền mặt" : "Chuyển khoản";

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => viewOrderDetails(item)}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.orderId}>Mã đơn: #{item.id}</Text>
          <Text style={styles.orderDate}>{formatDate(item.created_at)}</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.cardBody}>
          <View>
            <Text style={styles.totalAmount}>
              {formatCurrency(item.total_amount)}
            </Text>
            <Text style={styles.paymentMethod}>Thanh toán: {paymentText}</Text>
          </View>

          <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
            <Text style={styles.statusText}>{statusText}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Tiêu đề màn hình */}
      <Stack.Screen
        options={{ title: "Lịch sử bán hàng", headerTitleAlign: "center" }}
      />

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
          color="#0000ff"
          style={{ marginTop: 50 }}
        />
      ) : orders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Chưa có hóa đơn nào.</Text>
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
      <Modal
        visible={isDetailModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setIsDetailModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.closeModalBtn}
              onPress={() => setIsDetailModalVisible(false)}
            >
              <MaterialIcons name="close" size={24} color="#555" />
            </TouchableOpacity>

            <Text style={styles.modalTitle}>CHI TIẾT HÓA ĐƠN</Text>
            <Text style={styles.modalSubTitle}>Mã đơn: #{selectedOrder?.id}</Text>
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
                  <Text style={[styles.receiptTotalAmount, { color: "#28a745" }]}>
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
                  { backgroundColor: selectedOrder?.status === "completed" ? "#4CAF50" : "#F44336" },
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
                  <MaterialIcons name="delete-forever" size={22} color="#fff" />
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
        </View>
      </Modal>
    </View>
  );
}

// ==========================================
// PHẦN CSS (STYLESHEET)
// ==========================================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  filterBar: {
    flexDirection: "row",
    backgroundColor: "#fff",
    padding: 8,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: 8,
    backgroundColor: "#f0f2f5",
  },
  filterTabActive: {
    backgroundColor: "#2e64e5",
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#555",
  },
  filterTabTextActive: {
    color: "#fff",
  },
  listContainer: {
    padding: 15,
  },
  card: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3, // Bóng đổ cho Android
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  orderId: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  orderDate: {
    fontSize: 14,
    color: "#666",
  },
  divider: {
    height: 1,
    backgroundColor: "#EEEEEE",
    marginBottom: 10,
  },
  cardBody: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#E53935", // Màu đỏ cho nổi bật số tiền
    marginBottom: 4,
  },
  paymentMethod: {
    fontSize: 13,
    color: "#757575",
  },
  statusBadge: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  statusText: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "bold",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    fontSize: 16,
    color: "#999",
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
    maxHeight: "80%",
    position: "relative",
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
    color: "#333",
    marginTop: 10,
  },
  modalSubTitle: {
    textAlign: "center",
    fontSize: 15,
    fontWeight: "600",
    color: "#555",
    marginTop: 5,
  },
  modalTime: {
    textAlign: "center",
    color: "#888",
    fontSize: 13,
    marginTop: 2,
  },
  receiptDivider: {
    height: 1,
    backgroundColor: "#eee",
    marginVertical: 15,
    borderStyle: "dashed",
    borderWidth: 1,
    borderColor: "#ccc",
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
    color: "#333",
  },
  receiptItemSubText: {
    fontSize: 13,
    color: "#888",
    marginTop: 2,
  },
  receiptItemTotal: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#333",
  },
  receiptRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  receiptLabel: {
    fontSize: 15,
    color: "#666",
  },
  receiptValue: {
    fontSize: 15,
    fontWeight: "500",
    color: "#333",
  },
  receiptTotalAmount: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#E53935",
  },
  statusBadgeModal: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  statusTextModal: {
    color: "#FFF",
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
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 5,
  },
  btnCancelOrder: {
    backgroundColor: "#d32f2f",
  },
  btnCancelOrderText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 14,
  },
  btnCloseOrder: {
    backgroundColor: "#f5f5f5",
    borderWidth: 1,
    borderColor: "#ddd",
  },
  btnCloseOrderText: {
    color: "#555",
    fontWeight: "bold",
    fontSize: 14,
  },
});
