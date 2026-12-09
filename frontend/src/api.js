import axios from "axios";

const sessionToken = sessionStorage.getItem("token");
//runs before every request  : attach the token if we have one
if (sessionToken) {
  if (!localStorage.getItem("token")) {
    localStorage.setItem("token", sessionToken);
  }
  sessionStorage.removeItem("token");
}

const api = axios.create({
  baseURL: "http://localhost:3000/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;
