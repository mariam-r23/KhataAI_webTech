import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setUnauthorizedHandler, tokenStore } from '../api/client.js';
const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(Boolean(tokenStore.get())); // true while we verify a saved token
  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);
  useEffect(() => {
    setUnauthorizedHandler(logout); // any API call that gets a 401 logs the user out
    if (!tokenStore.get()) return;
    api
      .me()
      .then((r) => setUser(r.user))
      .catch(logout)
      .finally(() => setBooting(false));
  }, [logout]);
  const authenticate = async (fn, payload) => {
    const { token, user: u } = await fn(payload);
    tokenStore.set(token);
    setUser(u);
  };
  const value = useMemo(
    () => ({
      user,
      booting,
      logout,
      login: (p) => authenticate(api.login, p),
      register: (p) => authenticate(api.register, p),
    }),
    [user, booting, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
