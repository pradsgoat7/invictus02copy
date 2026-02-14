import { useMemo, useState } from "react";
import {
  fetchInventory,
  fetchMovements,
  updateInventory,
  createProduction
} from "../api/inventoryApi";
import useFetch from "../hooks/useFetch";
import { formatDateTime, formatNumber } from "../utils/formatters";
import Table from "../components/Table";

const Inventory = () => {
  const inventoryFetch = useFetch(fetchInventory);
  const movementFetch = useFetch(fetchMovements);

  const [inventoryForm, setInventoryForm] = useState({ componentId: "", quantityChange: "", reason: "" });
  const [productionForm, setProductionForm] = useState({ pcbId: "", partCode: "", quantity: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [consumptionRows, setConsumptionRows] = useState([]);

  const inventoryColumns = useMemo(
    () => [
      { key: "id", header: "ID" },
      { key: "name", header: "Component" },
      { key: "current_stock", header: "Current Stock", render: (row) => formatNumber(row.current_stock) },
      { key: "monthly_required", header: "Monthly Required", render: (row) => formatNumber(row.monthly_required) },
      { key: "reorder_threshold", header: "Threshold %" }
    ],
    []
  );

  const movementColumns = useMemo(
    () => [
      { key: "component_name", header: "Component" },
      { key: "quantity_change", header: "Change", render: (row) => formatNumber(row.quantity_change) },
      { key: "balance_after", header: "Balance", render: (row) => formatNumber(row.balance_after) },
      { key: "movement_type", header: "Type" },
      { key: "created_at", header: "Time", render: (row) => formatDateTime(row.created_at) }
    ],
    []
  );

  const consumptionColumns = [
    { key: "componentId", header: "Component ID" },
    { key: "componentName", header: "Component" },
    { key: "consumed", header: "Consumed", render: (row) => formatNumber(row.consumed) },
    { key: "balance", header: "Balance", render: (row) => formatNumber(row.balance) }
  ];

  const refresh = async () => {
    await Promise.all([inventoryFetch.execute(), movementFetch.execute()]);
  };

  const onInventoryUpdate = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");
    try {
      await updateInventory({
        componentId: Number(inventoryForm.componentId),
        quantityChange: Number(inventoryForm.quantityChange),
        reason: inventoryForm.reason
      });
      setMessage("Inventory updated successfully");
      setInventoryForm({ componentId: "", quantityChange: "", reason: "" });
      await refresh();
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to update inventory");
    }
  };

  const onProduction = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");
    try {
      const payload = productionForm.partCode
        ? { partCode: productionForm.partCode, quantity: Number(productionForm.quantity) }
        : { pcbId: Number(productionForm.pcbId), quantity: Number(productionForm.quantity) };

      const data = await createProduction(payload);
      setConsumptionRows(data.consumption || []);
      setMessage("Production recorded and inventory consumed");
      setProductionForm({ pcbId: "", partCode: "", quantity: "" });
      await refresh();
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to record production");
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 xl:grid-cols-2">
        <form onSubmit={onProduction} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="text-lg font-semibold text-slate-900">Record Production</h2>
          <input
            type="text"
            placeholder="Part Code (preferred with current backend)"
            value={productionForm.partCode}
            onChange={(e) => setProductionForm((prev) => ({ ...prev, partCode: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
          <input
            type="number"
            placeholder="PCB ID (optional)"
            value={productionForm.pcbId}
            onChange={(e) => setProductionForm((prev) => ({ ...prev, pcbId: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
          <input
            type="number"
            placeholder="Quantity"
            value={productionForm.quantity}
            onChange={(e) => setProductionForm((prev) => ({ ...prev, quantity: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            required
          />
          <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white">Run Consumption</button>
        </form>

        <form onSubmit={onInventoryUpdate} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="text-lg font-semibold text-slate-900">Manual Stock Update</h2>
          <input
            type="number"
            placeholder="Component ID"
            value={inventoryForm.componentId}
            onChange={(e) => setInventoryForm((prev) => ({ ...prev, componentId: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            required
          />
          <input
            type="number"
            placeholder="Quantity Change (+/-)"
            value={inventoryForm.quantityChange}
            onChange={(e) => setInventoryForm((prev) => ({ ...prev, quantityChange: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            required
          />
          <input
            type="text"
            placeholder="Reason"
            value={inventoryForm.reason}
            onChange={(e) => setInventoryForm((prev) => ({ ...prev, reason: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            required
          />
          <button className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-slate-900">Update Stock</button>
        </form>
      </div>

      {message ? <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</p> : null}
      {error ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}

      {inventoryFetch.loading ? <p className="text-sm text-slate-600">Loading inventory...</p> : null}

      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-slate-900">Components Inventory</h3>
        <Table columns={inventoryColumns} rows={inventoryFetch.data?.data || []} />
      </section>

      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-slate-900">Consumption Result</h3>
        <Table columns={consumptionColumns} rows={consumptionRows} emptyText="No production run in this session" rowKey="componentId" />
      </section>

      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-slate-900">Stock Movement History</h3>
        <Table columns={movementColumns} rows={movementFetch.data?.data || []} emptyText="No movements found" />
      </section>
    </div>
  );
};

export default Inventory;
