import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true, // lets the browser send auth cookies
  timeout: 30000,
});

// AuthContext registers a function here that logs the user out locally.
let onUnauthorized = null;
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

// For these requests a 401 is normal (wrong password, or "not logged in yet"),
// so it must NOT be treated as an expired session.
const NORMAL_401_PATHS = ["/auth/login", "/auth/register", "/auth/me", "/auth/logout", "/auth/password"];

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url ?? "";
    const isNormal401 = NORMAL_401_PATHS.some((path) => url.startsWith(path));

    if (error.response?.status === 401 && !isNormal401 && onUnauthorized) {
      onUnauthorized(); // session expired: the route guard will send them to /login
    }
    return Promise.reject(error);
  }
);

export default api;
