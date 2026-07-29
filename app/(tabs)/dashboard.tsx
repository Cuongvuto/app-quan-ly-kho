import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import React, { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from "react-native";
import { BarChart } from "react-native-chart-kit";
import { MaterialIcons } from "@expo/vector-icons";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { colors, radius, shadow, spacing } from "@/src/theme";
import {
  createAndShareBackup,
  pickAndRestoreBackup,
} from "@/src/services/backupService";

export default function Dashboard() {
  const db = useSQLiteContext();
  const { width: screenWidth } = useWindowDimensions();
  const [chartData, setChartData] = useState<number[]>([]);
  const [profitChartData, setProfitChartData] = useState<number[]>([]);
  const [labels, setLabels] = useState<string[]>([]);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [totalProfit, setTotalProfit] = useState(0);
  const [totalOrders, setTotalOrders] = useState(0);
  const [avgOrder, setAvgOrder] = useState(0);
  const [period, setPeriod] = useState<"day" | "week" | "month" | "year">(
    "month",
  );
  const [displayType, setDisplayType] = useState<"revenue" | "profit">("revenue");
  const [isLoading, setIsLoading] = useState(true);
  const [backupBusy, setBackupBusy] = useState(false);

  const periods = [
    { label: "Ngày", value: "day" },
    { label: "Tuần", value: "week" },
    { label: "Tháng", value: "month" },
    { label: "Năm", value: "year" },
  ];

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);

      let groupBy: string;
      switch (period) {
        case "day":
          groupBy = "strftime('%Y-%m-%d', o.created_at)";
          break;
        case "week":
          groupBy = "strftime('%Y-%W', o.created_at)";
          break;
        case "month":
          groupBy = "strftime('%Y-%m', o.created_at)";
          break;
        case "year":
          groupBy = "strftime('%Y', o.created_at)";
          break;
        default:
          groupBy = "strftime('%Y-%m', o.created_at)";
      }

      const query = `
        SELECT 
          ${groupBy} AS period,
          SUM(o.total_amount) AS revenue,
          SUM(profit_sub.order_profit) AS profit,
          COUNT(o.id) AS order_count
        FROM Orders o
        LEFT JOIN (
          SELECT order_id, SUM(quantity * (price_at_sale - import_price_per_item)) AS order_profit
          FROM Order_Items
          GROUP BY order_id
        ) profit_sub ON o.id = profit_sub.order_id
        WHERE o.status = 'completed'
        GROUP BY ${groupBy}
        ORDER BY period DESC
        LIMIT 12;
      `;

      const rows = await db.getAllAsync(query);

      const revenues = rows.map((row: any) => row.revenue || 0).reverse(); // Đảo ngược để mới nhất ở bên phải
      const profits = rows.map((row: any) => row.profit || 0).reverse();
      const periodsLabel = rows.map((row: any) => row.period).reverse();

      const totalRev = revenues.reduce((sum: number, v: number) => sum + v, 0);
      const totalProf = profits.reduce((sum: number, v: number) => sum + v, 0);
      const totalOrd = rows.reduce(
        (sum: number, r: any) => sum + (r.order_count || 0),
        0,
      );
      const avg = totalOrd > 0 ? Math.round(totalRev / totalOrd) : 0;

      setChartData(revenues);
      setProfitChartData(profits);
      setLabels(periodsLabel);
      setTotalRevenue(totalRev);
      setTotalProfit(totalProf);
      setTotalOrders(totalOrd);
      setAvgOrder(avg);
    } catch (err) {
      console.error("Lỗi load dashboard:", err);
    } finally {
      setIsLoading(false);
    }
  }, [db, period]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const formatCurrency = (num: number) => num.toLocaleString("vi-VN") + " đ";

  const handleCreateBackup = async () => {
    try {
      setBackupBusy(true);
      await createAndShareBackup(db);
    } catch (error: any) {
      Alert.alert(
        "Không thể sao lưu",
        error?.message || "Vui lòng thử lại.",
      );
    } finally {
      setBackupBusy(false);
    }
  };

  const handleRestoreBackup = () => {
    Alert.alert(
      "Khôi phục dữ liệu?",
      "Dữ liệu hiện tại sẽ được thay bằng dữ liệu trong file backup. Hãy xuất một bản sao trước khi tiếp tục.",
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Chọn file",
          style: "destructive",
          onPress: async () => {
            try {
              setBackupBusy(true);
              const restored = await pickAndRestoreBackup(db);
              if (restored) {
                await loadData();
                Alert.alert(
                  "Đã khôi phục",
                  "Dữ liệu và hình ảnh đã được nhập thành công.",
                );
              }
            } catch (error: any) {
              Alert.alert(
                "Không thể khôi phục",
                error?.message || "File backup bị lỗi hoặc không hợp lệ.",
              );
            } finally {
              setBackupBusy(false);
            }
          },
        },
      ],
    );
  };

  const chartConfig = {
    backgroundGradientFrom: colors.surface,
    backgroundGradientTo: colors.surface,
    decimalPlaces: 0,
    color: (opacity = 1) => displayType === "revenue"
      ? `rgba(8, 126, 139, ${opacity})`
      : `rgba(39, 122, 182, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(89, 118, 123, ${opacity})`,
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: "6",
      strokeWidth: "2",
      stroke: colors.warning,
    },
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Báo cáo"
        subtitle="Theo dõi hiệu quả kinh doanh"
        icon="insights"
      />

      <View style={styles.periodContainer}>
        {periods.map((p) => (
          <TouchableOpacity
            key={p.value}
            style={[
              styles.periodBtn,
              period === p.value && styles.periodBtnActive,
            ]}
            onPress={() => setPeriod(p.value as any)}
          >
            <Text
              style={[
                styles.periodText,
                period === p.value && styles.periodTextActive,
              ]}
            >
              {p.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <ActivityIndicator
          size="large"
          color={colors.primary}
          style={{ margin: 50 }}
        />
      ) : (
        <>
          <View style={styles.revenueHero}>
            <View style={styles.revenueHeroTop}>
              <View style={styles.revenueIcon}>
                <MaterialIcons name="waterfall-chart" size={23} color={colors.surface} />
              </View>
              <Text style={styles.revenuePeriod}>
                {periods.find((item) => item.value === period)?.label}
              </Text>
            </View>
            <Text style={styles.revenueLabel}>Tổng doanh thu</Text>
            <Text style={styles.revenueValue}>{formatCurrency(totalRevenue)}</Text>
            <View style={styles.revenueFooter}>
              <MaterialIcons name="trending-up" size={16} color={colors.accent} />
              <Text style={styles.revenueFooterText}>
                {totalOrders} đơn đã hoàn tất
              </Text>
            </View>
          </View>

          <View style={styles.secondaryStatsRow}>
            <View style={styles.miniStat}>
              <MaterialIcons name="savings" size={19} color={colors.success} />
              <Text style={styles.miniStatLabel}>Lợi nhuận</Text>
              <Text style={styles.miniStatValue} numberOfLines={1}>{formatCurrency(totalProfit)}</Text>
            </View>
            <View style={styles.miniStat}>
              <MaterialIcons name="receipt-long" size={19} color={colors.info} />
              <Text style={styles.miniStatLabel}>Số đơn</Text>
              <Text style={styles.miniStatValue}>{totalOrders}</Text>
            </View>
            <View style={styles.miniStat}>
              <MaterialIcons name="calculate" size={19} color={colors.warning} />
              <Text style={styles.miniStatLabel}>Trung bình</Text>
              <Text style={styles.miniStatValue} numberOfLines={1}>{formatCurrency(avgOrder)}</Text>
            </View>
          </View>

          <View style={styles.toggleContainer}>
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                displayType === "revenue" && styles.toggleBtnActive,
              ]}
              onPress={() => setDisplayType("revenue")}
            >
              <Text
                style={[
                  styles.toggleText,
                  displayType === "revenue" && styles.toggleTextActive,
                ]}
              >
                Doanh thu
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                displayType === "profit" && styles.toggleBtnActive,
              ]}
              onPress={() => setDisplayType("profit")}
            >
              <Text
                style={[
                  styles.toggleText,
                  displayType === "profit" && styles.toggleTextActive,
                ]}
              >
                Lợi nhuận
              </Text>
            </TouchableOpacity>
          </View>

          {chartData.length === 0 ? (
            <View style={styles.empty}>
              <EmptyState
                icon="insert-chart-outlined"
                title="Chưa có dữ liệu biểu đồ"
                description="Hoàn tất một vài đơn hàng để bắt đầu theo dõi xu hướng."
              />
            </View>
          ) : (
            <View style={styles.chartBox}>
              <BarChart
              data={{
                labels: labels,
                datasets: [
                  {
                    data: displayType === "revenue" ? chartData : profitChartData,
                  },
                ],
              }}
              width={Math.max(screenWidth - 72, 280)}
              height={300}
              yAxisLabel=""
              yAxisSuffix=""
              chartConfig={chartConfig}
              verticalLabelRotation={-45}
              fromZero
              showBarTops
              showValuesOnTopOfBars
              style={{ borderRadius: radius.md }}
              />
            </View>
          )}
        </>
      )}

      <View style={styles.backupSection}>
        <View style={styles.backupHeading}>
          <View style={styles.backupIcon}>
            <MaterialIcons
              name="cloud-sync"
              size={24}
              color={colors.primary}
            />
          </View>
          <View style={styles.backupCopy}>
            <Text style={styles.backupTitle}>Sao lưu & chuyển máy</Text>
            <Text style={styles.backupDescription}>
              Xuất một file gồm sản phẩm, đơn hàng và hình ảnh. Bạn có thể lưu
              file lên Drive hoặc gửi qua Zalo.
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.backupPrimaryButton}
          onPress={handleCreateBackup}
          disabled={backupBusy}
        >
          {backupBusy ? (
            <ActivityIndicator size="small" color={colors.surface} />
          ) : (
            <MaterialIcons
              name="ios-share"
              size={20}
              color={colors.surface}
            />
          )}
          <Text style={styles.backupPrimaryText}>Xuất bản sao lưu</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.backupSecondaryButton}
          onPress={handleRestoreBackup}
          disabled={backupBusy}
        >
          <MaterialIcons
            name="restore"
            size={20}
            color={colors.primary}
          />
          <Text style={styles.backupSecondaryText}>Khôi phục từ file</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  periodContainer: {
    flexDirection: "row",
    marginHorizontal: spacing.xl,
    padding: spacing.xs,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    marginBottom: spacing.lg,
  },
  periodBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: "center",
    borderRadius: radius.sm,
  },
  periodBtnActive: { backgroundColor: colors.surface, ...shadow.card },
  periodText: { fontSize: 13, color: colors.textMuted, fontWeight: "700" },
  periodTextActive: { color: colors.primary },
  revenueHero: {
    marginHorizontal: spacing.xl,
    padding: spacing.xl,
    borderRadius: radius.xl,
    backgroundColor: colors.ink,
    overflow: "hidden",
  },
  revenueHeroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  revenueIcon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  revenuePeriod: {
    color: colors.ink,
    fontSize: 11,
    fontWeight: "800",
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  revenueLabel: {
    color: colors.borderStrong,
    fontSize: 12,
    fontWeight: "700",
    marginTop: spacing.xl,
  },
  revenueValue: {
    color: colors.surface,
    fontSize: 30,
    lineHeight: 38,
    fontWeight: "900",
    letterSpacing: -0.8,
    marginTop: 2,
  },
  revenueFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  revenueFooterText: { color: colors.borderStrong, fontSize: 11, fontWeight: "600" },
  secondaryStatsRow: {
    flexDirection: "row",
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
  },
  miniStat: {
    flex: 1,
    minWidth: 0,
    margin: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  miniStatLabel: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: spacing.sm,
  },
  miniStatValue: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "800",
    marginTop: 2,
  },
  statsRow: {
    flexDirection: "row",
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    flexWrap: "wrap",
  },
  statCard: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radius.lg,
    alignItems: "flex-start",
    margin: spacing.sm,
    width: "45%",
    minHeight: 138,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  statIcon: { width: 38, height: 38, borderRadius: radius.md, alignItems: "center", justifyContent: "center", marginBottom: spacing.md },
  statLabel: { fontSize: 12, color: colors.textMuted, marginBottom: spacing.xs },
  statValue: { fontSize: 18, fontWeight: "800", color: colors.primary, letterSpacing: -0.3 },
  chartBox: {
    backgroundColor: colors.surface,
    margin: spacing.xl,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    ...shadow.card,
  },
  empty: {
    padding: spacing.xl,
    marginTop: spacing.xxl,
  },
  toggleContainer: {
    flexDirection: "row",
    marginHorizontal: spacing.xl,
    marginTop: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: spacing.xs,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: radius.sm,
  },
  toggleBtnActive: {
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  toggleText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textMuted,
  },
  toggleTextActive: {
    color: colors.primary,
  },
  backupSection: {
    marginHorizontal: spacing.xl,
    marginBottom: 120,
    padding: spacing.lg,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  backupHeading: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: spacing.lg,
  },
  backupIcon: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    marginRight: spacing.md,
  },
  backupCopy: { flex: 1 },
  backupTitle: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: "800",
  },
  backupDescription: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: spacing.xs,
  },
  backupPrimaryButton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  backupPrimaryText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: "800",
  },
  backupSecondaryButton: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.md,
    marginTop: spacing.sm,
    backgroundColor: colors.primarySoft,
  },
  backupSecondaryText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "800",
  },
});
