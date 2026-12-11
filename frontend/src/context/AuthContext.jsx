import { createContext, useEffect, useState } from "react";
import * as authService from "../services/authService.js";
import { setUnauthorizedHandler } from "../services/api.js";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  // On first load, ask the backend: "is there a valid session?"
  useEffect(() => {
    let ignore = false; // prevents updating state if the component unmounted

    authService
      .getCurrentUser()
      .then((currentUser) => {
        if (!ignore) setUser(currentUser);
      })
      .catch(() => {
        if (!ignore) setUser(null); // not logged in, which is normal
      })
      .finally(() => {
        if (!ignore) setInitializing(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  // If a later request comes back "401 Unauthorized", the session has expired.
  // Clearing the user makes the route guard send them to the login page.
  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    return () => setUnauthorizedHandler(null);
  }, []);

  async function login(credentials) {
    const loggedInUser = await authService.loginUser(credentials);
    setUser(loggedInUser);
  }

  async function register({ fullName, email, password }) {
    await authService.registerUser({ fullName, email, password });
    // Log in right after, so it works whether or not the backend logs you in on register
    await login({ email, password });
  }

  async function logout() {
    try {
      await authService.logoutUser();
    } finally {
      setUser(null); // even if the request fails, clear the screen state
    }
  }

  async function updateProfile(values) {
    await authService.updateProfile(values);
    // Reload the user so the screen shows exactly what the server now holds
    const freshUser = await authService.getCurrentUser();
    setUser(freshUser);
  }

  const value = {
    user,
    initializing,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
