import axios from "axios";

const authApi = axios.create({
  baseURL: "http://localhost:5001"
});

authApi.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

authApi.interceptors.response.use(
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

export const getHealth = async () => {
  const { data } = await authApi.get("/health");
  return data;
};

export const registerUser = async (payload) => {
  const { data } = await authApi.post("/api/auth/register", payload);
  return data;
};

export const loginUser = async (payload) => {
  const { data } = await authApi.post("/api/auth/login", payload);
  return data;
};

export const getMe = async () => {
  const { data } = await authApi.get("/api/auth/me");
  return data;
};

