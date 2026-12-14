import { createContext, useState, useEffect } from "react";
import { api } from "../api.js";

 
 
export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);      
  const [loading, setLoading] = useState(true);  
   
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
       
    }
    setUser(null);
  }

  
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
