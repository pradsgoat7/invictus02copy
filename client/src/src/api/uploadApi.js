import axios from "axios";

const uploadApi = axios.create({
  baseURL: "http://localhost:5001"
});

uploadApi.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

uploadApi.interceptors.response.use(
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

const buildFormData = (file) => {
  const formData = new FormData();
  formData.append("file", file);
  return formData;
};

export const uploadBajajFile = async (file) => {
  const { data } = await uploadApi.post("/api/upload/bajaj", buildFormData(file), {
    headers: { "Content-Type": "multipart/form-data" }
  });
  return data;
};

export const uploadAtombergFile = async (file) => {
  const { data } = await uploadApi.post("/api/upload/atomberg", buildFormData(file), {
    headers: { "Content-Type": "multipart/form-data" }
  });
  return data;
};

