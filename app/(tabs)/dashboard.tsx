import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import React, { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Dimensions,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { BarChart } from "react-native-chart-kit";

const screenWidth = Dimensions.get("window").width;

export default function Dashboard() {
  const db = useSQLiteContext();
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

  const periods = [
    { label: "Ngày", value: "day" },
    { label: "Tuần", value: "week" },
    { label: "Tháng", value: "month" },
    { label: "Năm", value: "year" },
  ];

  const loadData = async () => {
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
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [period]),
  );

  const formatCurrency = (num: number) => num.toLocaleString("vi-VN") + " đ";

  const chartConfig = {
    backgroundGradientFrom: "#fff",
    backgroundGradientTo: "#fff",
    decimalPlaces: 0,
    color: (opacity = 1) => displayType === "revenue"
      ? `rgba(46, 100, 229, ${opacity})` // #2e64e5
      : `rgba(40, 167, 69, ${opacity})`, // #28a745
    labelColor: (opacity = 1) => `rgba(85, 85, 85, ${opacity})`,
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: "6",
      strokeWidth: "2",
      stroke: "#ffa726",
    },
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Báo cáo Thống kê</Text>
      </View>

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
          color="#2e64e5"
          style={{ margin: 50 }}
        />
      ) : chartData.length === 0 ? (
        <Text style={styles.empty}>Chưa có dữ liệu doanh thu.</Text>
      ) : (
        <>
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Tổng doanh thu</Text>
              <Text style={styles.statValue}>
                {formatCurrency(totalRevenue)}
              </Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Tổng lợi nhuận</Text>
              <Text style={[styles.statValue, { color: "#28a745" }]}>
                {formatCurrency(totalProfit)}
              </Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Số đơn</Text>
              <Text style={[styles.statValue, { color: "#333" }]}>{totalOrders}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Trung bình/đơn</Text>
              <Text style={[styles.statValue, { color: "#007bff" }]}>{formatCurrency(avgOrder)}</Text>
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
              width={screenWidth - 32}
              height={320}
              yAxisLabel=""
              yAxisSuffix=""
              chartConfig={chartConfig}
              verticalLabelRotation={-45}
              fromZero
              showBarTops
              showValuesOnTopOfBars
              style={{ borderRadius: 12 }}
            />
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  header: {
    backgroundColor: "#2e64e5",
    padding: 20,
    alignItems: "center",
  },
  title: { fontSize: 24, fontWeight: "700", color: "#fff" },
  periodContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    padding: 12,
    backgroundColor: "#fff",
  },
  periodBtn: {
    paddingVertical: 8,
    paddingHorizontal: 18,
    margin: 6,
    borderRadius: 20,
    backgroundColor: "#f0f2f5",
  },
  periodBtnActive: { backgroundColor: "#2e64e5" },
  periodText: { fontSize: 14, color: "#555", fontWeight: "600" },
  periodTextActive: { color: "#fff" },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    padding: 16,
    flexWrap: "wrap",
  },
  statCard: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    margin: 8,
    width: "45%",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  statLabel: { fontSize: 13, color: "#666", marginBottom: 6 },
  statValue: { fontSize: 20, fontWeight: "700", color: "#e52e2e" },
  chartBox: {
    backgroundColor: "#fff",
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  empty: {
    textAlign: "center",
    fontSize: 18,
    color: "#888",
    marginTop: 100,
  },
  toggleContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: "#e4e6eb",
    borderRadius: 8,
    padding: 3,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 6,
  },
  toggleBtnActive: {
    backgroundColor: "#fff",
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
  },
  toggleText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#555",
  },
  toggleTextActive: {
    color: "#333",
  },
});
