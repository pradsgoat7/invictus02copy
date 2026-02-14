import axios from "axios";

const analyticsApi = axios.create({
  baseURL: "http://localhost:5001"
});

analyticsApi.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

analyticsApi.interceptors.response.use(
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

export const fetchConsumptionAnalytics = async () => {
  const { data } = await analyticsApi.get("/api/analytics/consumption");
  return data;
};

export const fetchTopComponentsAnalytics = async () => {
  const { data } = await analyticsApi.get("/api/analytics/top-components");
  return data;
};

export const fetchProductionSummaryAnalytics = async () => {
  const { data } = await analyticsApi.get("/api/analytics/production-summary");
  return data;
};

export const fetchLowStockAnalytics = async () => {
  const { data } = await analyticsApi.get("/api/analytics/low-stock");
  return data;
};

