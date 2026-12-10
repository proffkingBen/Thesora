import { createContext, useEffect, useState } from "react";
import * as authService from "../services/authService.js";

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

  const value = {
    user,
    initializing,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
