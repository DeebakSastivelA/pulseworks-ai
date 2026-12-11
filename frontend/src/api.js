import axios from "axios";

const sessionToken = sessionStorage.getItem("token");
// runs before every request : attach the token if we have one
if (sessionToken) {
  if (!localStorage.getItem("token")) {
    localStorage.setItem("token", sessionToken);
  }
  sessionStorage.removeItem("token");
}

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

const api = axios.create({
  baseURL: `${API_BASE}/api`,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;