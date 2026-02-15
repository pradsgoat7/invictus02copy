import axios from "axios";

const inventoryApi = axios.create({
  baseURL: "http://localhost:5001"
});

inventoryApi.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

inventoryApi.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error?.response?.data?.message;
    if (message === "Invalid or expired token") {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.dispatchEvent(new Event("auth:invalid"));
    }
    return Promise.reject(error);
  }
);

export const fetchComponents = async () => {
  const { data } = await inventoryApi.get("/api/components");
  return data;
};

export const fetchPcbCatalog = async () => {
  const { data } = await inventoryApi.get("/api/components/pcbs");
  return data;
};

export const mapComponentToPcb = async (payload) => {
  const { data } = await inventoryApi.post("/api/components/bom-map", payload);
  return data;
};

export const createProduction = async (payload) => {
  const { data } = await inventoryApi.post("/api/production", payload);
  return data;
};

export const fetchProductionLogs = async () => {
  const { data } = await inventoryApi.get("/api/production");
  return data;
};

export const fetchInventory = async () => {
  const { data } = await inventoryApi.get("/api/inventory");
  return data;
};

export const fetchLowStock = async () => {
  const { data } = await inventoryApi.get("/api/inventory/low-stock");
  return data;
};

export const updateInventory = async (payload) => {
  const { data } = await inventoryApi.post("/api/inventory/update", payload);
  return data;
};

export const fetchMovements = async () => {
  const { data } = await inventoryApi.get("/api/inventory/movements");
  return data;
};
