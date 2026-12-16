import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../services/endpoints';
import { TOKEN_KEY, UNAUTHORIZED_EVENT } from '../services/api';
import { browserTimezone } from '../utils/date';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  // Restore the session on first load.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return undefined;
    let alive = true;
    authApi.me()
      .then((res) => alive && setUser(res.data.user))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, []);

  // Any 401 on a protected call (expired or revoked token) signs the user out.
  useEffect(() => {
    const onUnauthorized = () => { localStorage.removeItem(TOKEN_KEY); setUser(null); };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  const startSession = useCallback((res) => {
    localStorage.setItem(TOKEN_KEY, res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const login = useCallback(async (email, password) => startSession(await authApi.login({ email, password })), [startSession]);

  const register = useCallback(async (name, email, password) => {
    const u = startSession(await authApi.register({ name, email, password }));
    // Best effort: remember the browser's timezone so "today" means the user's today.
    try {
      const tz = browserTimezone();
      if (tz && tz !== 'UTC') {
        const res = await authApi.updateProfile({ preferences: { timezone: tz } });
        setUser(res.data.user);
        return res.data.user;
      }
    } catch { /* non-fatal */ }
    return u;
  }, [startSession]);

  const logout = useCallback(async () => {
    try { await authApi.logout(); } catch { /* token may already be invalid */ }
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, isAuthenticated: Boolean(user), login, register, logout, setUser, startSession }),
    [user, loading, login, register, logout, startSession]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
