import { useMemo } from "react";
import {
  fetchConsumptionAnalytics,
  fetchLowStockAnalytics,
  fetchProductionSummaryAnalytics,
  fetchTopComponentsAnalytics
} from "../api/analyticsApi";
import useFetch from "../hooks/useFetch";
import Chart from "../components/Chart";

const toSortedConsumptionSeries = (rows, limit = 30) =>
  [...(rows || [])]
    .map((item) => ({
      name: item.component_name,
      value: Number(item.consumed_quantity || 0)
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);

const Analytics = () => {
  const consumptionFetch = useFetch(fetchConsumptionAnalytics);
  const topFetch = useFetch(fetchTopComponentsAnalytics);
  const productionFetch = useFetch(fetchProductionSummaryAnalytics);
  const lowStockFetch = useFetch(fetchLowStockAnalytics);

  const consumptionData = useMemo(
    () =>
      (consumptionFetch.data?.data || []).slice(0, 30).map((item) => ({
        name: item.component_name,
        value: Number(item.consumed_quantity || 0)
      })),
    [consumptionFetch.data]
  );

  const topData = useMemo(
    () => toSortedConsumptionSeries(topFetch.data?.data, 30),
    [topFetch.data]
  );

  const productionData = useMemo(
    () => (productionFetch.data?.data || []).slice(0, 30).map((item) => ({
      name: item.part_code,
      value: Number(item.total_produced)
    })),
    [productionFetch.data]
  );

  const lowStockData = useMemo(
    () => (lowStockFetch.data?.data || []).map((item) => ({
      name: item.name,
      value: Number(item.current_stock)
    })),
    [lowStockFetch.data]
  );

  const loading = consumptionFetch.loading || topFetch.loading || productionFetch.loading || lowStockFetch.loading;
  const error = consumptionFetch.error || topFetch.error || productionFetch.error || lowStockFetch.error;

  if (loading) {
    return <p className="text-sm text-slate-600">Loading analytics...</p>;
  }

  if (error) {
    return <p className="text-sm text-rose-600">{error}</p>;
  }

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Chart title="Component Consumption" data={consumptionData} xKey="name" yKey="value" color="#0f766e" />
      <Chart title="Top Consumed Components" data={topData} xKey="name" yKey="value" type="pie" color="#1d4ed8" />
      <Chart title="Production Summary" data={productionData} xKey="name" yKey="value" type="line" color="#b45309" />
      <Chart title="Low Stock Snapshot" data={lowStockData} xKey="name" yKey="value" color="#be123c" />
    </div>
  );
};

export default Analytics;

