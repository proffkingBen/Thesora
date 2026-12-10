import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true, // lets the browser send auth cookies, if the backend uses them
  timeout: 30000,
});

// Runs on every failed response. In Phase 3 we'll use it to handle expired logins.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.warn("Unauthorized: user is not logged in or session expired.");
    }
    return Promise.reject(error);
  },
);

export default api;
