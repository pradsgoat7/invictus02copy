import { useMemo } from "react";
import { fetchInventory, fetchLowStock, fetchProductionLogs } from "../api/inventoryApi";
import useFetch from "../hooks/useFetch";
import { formatDateTime, formatNumber } from "../utils/formatters";
import Table from "../components/Table";

const Dashboard = () => {
  const { data: inventoryData, loading: inventoryLoading, error: inventoryError } = useFetch(fetchInventory);
  const { data: lowStockData, loading: lowStockLoading } = useFetch(fetchLowStock);
  const { data: productionData, loading: productionLoading } = useFetch(fetchProductionLogs);

  const stats = useMemo(() => {
    const inventory = inventoryData?.data || [];
    const lowStock = lowStockData?.data || [];
    const production = productionData?.data || [];
    const totalProduced = production.reduce((sum, row) => sum + Number(row.quantity || 0), 0);

    return [
      { label: "Components", value: formatNumber(inventory.length) },
      { label: "Low Stock Alerts", value: formatNumber(lowStock.length) },
      { label: "Production Events", value: formatNumber(production.length) },
      { label: "Total PCBs Produced", value: formatNumber(totalProduced) }
    ];
  }, [inventoryData, lowStockData, productionData]);

  const productionColumns = [
    { key: "part_code", header: "Part Code" },
    { key: "quantity", header: "Quantity" },
    { key: "source", header: "Source" },
    { key: "created_at", header: "Created At", render: (row) => formatDateTime(row.created_at) }
  ];

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{stat.label}</p>
            <p className="mt-3 text-3xl font-bold text-slate-900">{stat.value}</p>
          </div>
        ))}
      </section>

      {(inventoryLoading || lowStockLoading || productionLoading) ? (
        <p className="text-sm text-slate-600">Loading dashboard...</p>
      ) : null}

      {inventoryError ? <p className="text-sm text-rose-600">{inventoryError}</p> : null}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Recent Production Logs</h2>
        <Table columns={productionColumns} rows={(productionData?.data || []).slice(0, 8)} emptyText="No production yet" />
      </section>
    </div>
  );
};

export default Dashboard;
