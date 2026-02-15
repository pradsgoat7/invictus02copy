import { useMemo, useState } from "react";
import {
  fetchInventory,
  fetchMovements,
  updateInventory,
  createProduction,
  mapComponentToPcb,
  fetchPcbCatalog
} from "../api/inventoryApi";
import useFetch from "../hooks/useFetch";
import { formatDateTime, formatNumber } from "../utils/formatters";
import Table from "../components/Table";

const Inventory = () => {
  const inventoryFetch = useFetch(fetchInventory);
  const movementFetch = useFetch(fetchMovements);
  const pcbCatalogFetch = useFetch(fetchPcbCatalog);

  const [inventoryForm, setInventoryForm] = useState({ componentId: "", quantityChange: "", reason: "" });
  const [productionForm, setProductionForm] = useState({ pcbId: "", partCode: "", quantity: "" });
  const [bomMapForm, setBomMapForm] = useState({ partCode: "", componentName: "", quantityRequired: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [consumptionRows, setConsumptionRows] = useState([]);

  const pcbOptions = pcbCatalogFetch.data?.data || [];
  const bomByPartCode = useMemo(() => {
    const map = new Map();
    for (const pcb of pcbOptions) {
      map.set(pcb.part_code, pcb.bom || []);
    }
    return map;
  }, [pcbOptions]);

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
    await Promise.all([inventoryFetch.execute(), movementFetch.execute(), pcbCatalogFetch.execute()]);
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

  const onBomMapSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");

    try {
      const data = await mapComponentToPcb({
        partCode: bomMapForm.partCode,
        componentName: bomMapForm.componentName,
        quantityRequired: Number(bomMapForm.quantityRequired)
      });

      setMessage(
        `BOM updated: ${data.component.name} mapped to PCB ${data.pcb.partCode} with qty ${data.mapping.quantity_required}`
      );
      setBomMapForm({ partCode: "", componentName: "", quantityRequired: "" });
      await refresh();
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to map component to PCB");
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
      <div className="grid gap-4 xl:grid-cols-3">
        <form onSubmit={onProduction} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="text-lg font-semibold text-slate-900">Record Production</h2>
          <select
            value={productionForm.partCode}
            onChange={(e) => setProductionForm((prev) => ({ ...prev, partCode: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          >
            <option value="">Select PCB Part Code</option>
            {pcbOptions.map((pcb) => (
              <option key={pcb.id} value={pcb.part_code}>
                {pcb.part_code}
              </option>
            ))}
          </select>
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
          {productionForm.partCode ? (
            <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
              <p className="mb-1 font-semibold text-slate-900">BOM Preview ({productionForm.partCode})</p>
              <ul className="max-h-28 overflow-auto space-y-1">
                {(bomByPartCode.get(productionForm.partCode) || []).map((item) => (
                  <li key={`${item.component_id}-${item.component_name}`}>
                    {item.component_name}: {formatNumber(item.quantity_required)}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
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

        <form onSubmit={onBomMapSubmit} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="text-lg font-semibold text-slate-900">Add Component To PCB (BOM)</h2>
          <select
            value={bomMapForm.partCode}
            onChange={(e) => setBomMapForm((prev) => ({ ...prev, partCode: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            required
          >
            <option value="">Select PCB Part Code</option>
            {pcbOptions.map((pcb) => (
              <option key={pcb.id} value={pcb.part_code}>
                {pcb.part_code}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Component Name (e.g. CAPACITOR)"
            value={bomMapForm.componentName}
            onChange={(e) => setBomMapForm((prev) => ({ ...prev, componentName: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            required
          />
          <input
            type="number"
            step="0.01"
            placeholder="Quantity Required"
            value={bomMapForm.quantityRequired}
            onChange={(e) => setBomMapForm((prev) => ({ ...prev, quantityRequired: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            required
          />
          <button className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white">Update BOM</button>
          {bomMapForm.partCode ? (
            <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
              <p className="mb-1 font-semibold text-slate-900">Current BOM ({bomMapForm.partCode})</p>
              <ul className="max-h-28 overflow-auto space-y-1">
                {(bomByPartCode.get(bomMapForm.partCode) || []).map((item) => (
                  <li key={`${item.component_id}-${item.component_name}`}>
                    {item.component_name}: {formatNumber(item.quantity_required)}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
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
