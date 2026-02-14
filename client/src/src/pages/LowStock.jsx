import { fetchLowStock } from "../api/inventoryApi";
import useFetch from "../hooks/useFetch";
import Table from "../components/Table";
import { formatDateTime, formatNumber } from "../utils/formatters";

const LowStock = () => {
  const { data, loading, error } = useFetch(fetchLowStock);

  const columns = [
    { key: "id", header: "ID" },
    { key: "name", header: "Component" },
    { key: "current_stock", header: "Current Stock", render: (row) => formatNumber(row.current_stock) },
    { key: "threshold_stock", header: "Threshold Stock", render: (row) => formatNumber(row.threshold_stock) },
    { key: "alert_created_at", header: "Alert Time", render: (row) => formatDateTime(row.alert_created_at) }
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-slate-900">Low Stock Alerts</h2>
        <p className="mt-1 text-sm text-slate-600">These components are below monthly threshold-based reorder levels.</p>
      </div>

      {loading ? <p className="text-sm text-slate-600">Loading low stock data...</p> : null}
      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      <Table columns={columns} rows={data?.data || []} emptyText="No low stock components" />
    </div>
  );
};

export default LowStock;
