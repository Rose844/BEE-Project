import { createContext, useState, useEffect } from "react";
import { api } from "../api.js";

// Context API: one shared box that holds the logged-in user.
// Any component can read it with useContext(AuthContext) - no need to pass it through props.
export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);      // null = not logged in
  const [loading, setLoading] = useState(true); // true while we ask the server "who am I?"

  // Runs once when the app opens: GET /api/auth/me checks the JWT cookie.
  useEffect(() => {
    api("/auth/me")
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(identifier, password) {
    const data = await api("/auth/login", { method: "POST", body: { identifier, password } });
    setUser(data.user);
  }

  async function signup(username, email, password) {
    const data = await api("/auth/register", { method: "POST", body: { username, email, password } });
    setUser(data.user);
  }

  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch (err) {
      // even if this fails we still clear the user on screen
    }
    setUser(null);
  }

  // Reads the user again from the server (used after a quiz so the coins are up to date).
  async function refreshUser() {
    try {
      const data = await api("/auth/me");
      setUser(data.user);
    } catch (err) {
      // ignore
    }
  }

  const value = { user, loading, login, signup, logout, refreshUser };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
