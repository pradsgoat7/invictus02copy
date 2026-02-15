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

const getReorderPoint = (row) =>
  Math.ceil((Number(row.monthly_required || 0) * Number(row.reorder_threshold || 0)) / 100);
const needsProcurement = (row) => Number(row.current_stock || 0) < getReorderPoint(row);
const xmlEscape = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const downloadExcelFile = ({ fileName, sheetName, columns, rows }) => {
  const headerXml = columns
    .map((column) => `<Cell><Data ss:Type="String">${xmlEscape(column.header)}</Data></Cell>`)
    .join("");

  const bodyXml = rows
    .map((row) => {
      const cells = columns
        .map((column) => {
          const rawValue = row[column.key];
          const numericValue = Number(rawValue);
          const isNumeric =
            rawValue !== null &&
            rawValue !== undefined &&
            rawValue !== "" &&
            Number.isFinite(numericValue) &&
            !Number.isNaN(numericValue);

          if (isNumeric) {
            return `<Cell><Data ss:Type="Number">${numericValue}</Data></Cell>`;
          }
          return `<Cell><Data ss:Type="String">${xmlEscape(rawValue ?? "")}</Data></Cell>`;
        })
        .join("");
      return `<Row>${cells}</Row>`;
    })
    .join("");

  const workbookXml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Worksheet ss:Name="${xmlEscape(sheetName)}">
  <Table>
   <Row>${headerXml}</Row>
   ${bodyXml}
  </Table>
 </Worksheet>
</Workbook>`;

  const blob = new Blob([workbookXml], { type: "application/vnd.ms-excel;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileName}.xls`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const Inventory = () => {
  const inventoryFetch = useFetch(fetchInventory);
  const movementFetch = useFetch(fetchMovements);
  const pcbCatalogFetch = useFetch(fetchPcbCatalog);

  const [inventoryForm, setInventoryForm] = useState({ componentName: "", quantityChange: "", reason: "" });
  const [productionForm, setProductionForm] = useState({ pcbId: "", partCode: "", quantity: "" });
  const [bomMapForm, setBomMapForm] = useState({
    partCode: "",
    componentName: "",
    componentDescription: "",
    quantityRequired: "",
    monthlyRequired: "",
    currentStock: ""
  });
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
      { key: "part_number", header: "Part Number", render: (row) => row.part_number || "-" },
      { key: "name", header: "Component" },
      { key: "description", header: "Description", render: (row) => row.description || "-" },
      { key: "current_stock", header: "Current Stock (Feb)", render: (row) => `${formatNumber(row.current_stock)} piece` },
      { key: "monthly_required", header: "Monthly Required (Feb)", render: (row) => `${formatNumber(row.monthly_required)} piece` },
      {
        key: "reorder_point",
        header: "Reorder Point (Feb)",
        render: (row) => `${formatNumber(getReorderPoint(row))} piece`
      },
      { key: "reorder_threshold", header: "Threshold %" },
      {
        key: "remark",
        header: "Remark",
        render: (row) => (needsProcurement(row) ? "Procurement needed" : "Sufficient Stock")
      }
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

  const exportComponentInventory = () => {
    const rows = (inventoryFetch.data?.data || []).map((row) => ({
      part_number: row.part_number || "",
      name: row.name,
      description: row.description || "",
      current_stock: Number(row.current_stock || 0),
      monthly_required: Number(row.monthly_required || 0),
      reorder_point: Number(getReorderPoint(row)),
      reorder_threshold: Number(row.reorder_threshold || 0),
      remark: needsProcurement(row) ? "Procurement needed" : "Sufficient Stock"
    }));

    downloadExcelFile({
      fileName: "component_inventory",
      sheetName: "Component Inventory",
      columns: [
        { key: "part_number", header: "Part Number" },
        { key: "name", header: "Component" },
        { key: "description", header: "Description" },
        { key: "current_stock", header: "Current Stock" },
        { key: "monthly_required", header: "Monthly Required" },
        { key: "reorder_point", header: "Reorder Point" },
        { key: "reorder_threshold", header: "Threshold %" },
        { key: "remark", header: "Remark" }
      ],
      rows
    });
  };

  const exportConsumptionResult = () => {
    const rows = (consumptionRows || []).map((row) => ({
      component_id: row.componentId,
      component: row.componentName,
      consumed: Number(row.consumed || 0),
      balance: Number(row.balance || 0)
    }));

    downloadExcelFile({
      fileName: "consumption_result",
      sheetName: "Consumption Result",
      columns: [
        { key: "component_id", header: "Component ID" },
        { key: "component", header: "Component" },
        { key: "consumed", header: "Consumed" },
        { key: "balance", header: "Balance" }
      ],
      rows
    });
  };

  const exportStockMovementHistory = () => {
    const rows = (movementFetch.data?.data || []).map((row) => ({
      component: row.component_name,
      quantity_change: Number(row.quantity_change || 0),
      balance_after: Number(row.balance_after || 0),
      movement_type: row.movement_type,
      time: formatDateTime(row.created_at)
    }));

    downloadExcelFile({
      fileName: "stock_movement_history",
      sheetName: "Stock Movements",
      columns: [
        { key: "component", header: "Component" },
        { key: "quantity_change", header: "Change" },
        { key: "balance_after", header: "Balance" },
        { key: "movement_type", header: "Type" },
        { key: "time", header: "Time" }
      ],
      rows
    });
  };

  const refresh = async () => {
    await Promise.all([inventoryFetch.execute(), movementFetch.execute(), pcbCatalogFetch.execute()]);
  };

  const onInventoryUpdate = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");
    try {
      await updateInventory({
        componentName: inventoryForm.componentName,
        quantityChange: Number(inventoryForm.quantityChange),
        reason: inventoryForm.reason
      });
      setMessage("Inventory updated successfully");
      setInventoryForm({ componentName: "", quantityChange: "", reason: "" });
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
        componentDescription: bomMapForm.componentDescription,
        quantityRequired: Number(bomMapForm.quantityRequired),
        monthlyRequired: Number(bomMapForm.monthlyRequired),
        currentStock: Number(bomMapForm.currentStock)
      });

      setMessage(
        `BOM updated: ${data.component.name} mapped to PCB ${data.pcb.partCode} with qty ${data.mapping.quantity_required}, monthly required ${data.component.monthlyRequired}, current stock ${data.component.currentStock}`
      );
      setBomMapForm({
        partCode: "",
        componentName: "",
        componentDescription: "",
        quantityRequired: "",
        monthlyRequired: "",
        currentStock: ""
      });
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
                    {item.component_name}: {formatNumber(item.quantity_required)} piece
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </form>

        <form onSubmit={onInventoryUpdate} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="text-lg font-semibold text-slate-900">Manual Stock Update</h2>
          <input
            type="text"
            placeholder="Component (e.g. BZ)"
            value={inventoryForm.componentName}
            onChange={(e) => setInventoryForm((prev) => ({ ...prev, componentName: e.target.value }))}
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
          <h2 className="text-lg font-semibold text-slate-900">Add Component To PCB Component Mapping</h2>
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
            type="text"
            placeholder="Component Description"
            value={bomMapForm.componentDescription}
            onChange={(e) => setBomMapForm((prev) => ({ ...prev, componentDescription: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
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
          <input
            type="number"
            step="0.01"
            placeholder="Monthly Required"
            value={bomMapForm.monthlyRequired}
            onChange={(e) => setBomMapForm((prev) => ({ ...prev, monthlyRequired: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            required
          />
          <input
            type="number"
            step="0.01"
            placeholder="Current Stock"
            value={bomMapForm.currentStock}
            onChange={(e) => setBomMapForm((prev) => ({ ...prev, currentStock: e.target.value }))}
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
                    {item.component_name}: {formatNumber(item.quantity_required)} piece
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
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-slate-900">Components Inventory</h3>
          <button
            type="button"
            onClick={exportComponentInventory}
            className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white"
          >
            Export Excel
          </button>
        </div>
        <Table
          columns={inventoryColumns}
          rows={inventoryFetch.data?.data || []}
          getRowClassName={(row) =>
            needsProcurement(row)
              ? "bg-rose-50 hover:bg-rose-100"
              : "bg-emerald-50 hover:bg-emerald-100"
          }
        />
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-slate-900">Consumption Result</h3>
          <button
            type="button"
            onClick={exportConsumptionResult}
            className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white"
          >
            Export Excel
          </button>
        </div>
        <Table columns={consumptionColumns} rows={consumptionRows} emptyText="No production run in this session" rowKey="componentId" />
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-slate-900">Stock Movement History</h3>
          <button
            type="button"
            onClick={exportStockMovementHistory}
            className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white"
          >
            Export Excel
          </button>
        </div>
        <Table columns={movementColumns} rows={movementFetch.data?.data || []} emptyText="No movements found" />
      </section>
    </div>
  );
};

export default Inventory;
