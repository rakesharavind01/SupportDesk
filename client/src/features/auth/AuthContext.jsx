import { createContext, useContext, useMemo, useState } from "react";
import { request } from "../../lib/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);

  async function authenticate(mode, credentials) {
    const result = await request(`/auth/${mode}`, {
      method: "POST",
      body: JSON.stringify(credentials),
    });
    setSession(result.data);
  }

  function logout() {
    setSession(null);
  }

  const value = useMemo(
    () => ({ session, authenticate, logout }),
    [session],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider.");
  return value;
}
