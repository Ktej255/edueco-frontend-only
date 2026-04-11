import axios from "axios";
import { getToken, setToken, removeToken } from "@/lib/token";

const api = axios.create({
  baseURL: (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1").replace(/\/$/, "") + (process.env.NEXT_PUBLIC_API_URL?.includes("/api/v1") ? "" : "/api/v1"),
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
