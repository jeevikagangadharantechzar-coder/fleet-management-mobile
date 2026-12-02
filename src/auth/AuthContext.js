import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { auth as authApi } from '../api';
import { loadToken, saveToken, setUnauthorizedHandler } from '../api/client';
import { connectSocket, disconnectSocket } from '../realtime';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ loading: true, user: null, permissions: [], notice: null });
  const signingOut = useRef(false);

  const applySession = useCallback(async ({ token, user, permissions }) => {
    if (token) {
      await saveToken(token);
      connectSocket(token);
    }
    setState({ loading: false, user, permissions: permissions || [], notice: null });
  }, []);

  const signOut = useCallback(async (notice = null, { callServer = true } = {}) => {
    if (signingOut.current) return;
    signingOut.current = true;
    if (callServer) await authApi.logout().catch(() => {});
    disconnectSocket();
    await saveToken(null);
    setState({ loading: false, user: null, permissions: [], notice });
    signingOut.current = false;
  }, []);

  // Restore the saved session when the app starts.
  useEffect(() => {
    setUnauthorizedHandler((message) =>
      signOut(message || 'Your session has expired. Please sign in again.', { callServer: false }),
    );
    (async () => {
      const token = await loadToken();
      if (!token) return setState((s) => ({ ...s, loading: false }));
      try {
        const res = await authApi.me();
        connectSocket(token);
        setState({ loading: false, user: res.data.user, permissions: res.data.permissions, notice: null });
      } catch (err) {
        if (err.status === 401) return; // the 401 handler already signed out
        // Server unreachable at start-up: show the login screen with the reason.
        setState({ loading: false, user: null, permissions: [], notice: err.message });
      }
    })();
  }, [signOut]);

  const value = useMemo(
    () => ({
      ...state,
      can: (perm) => state.permissions.includes(perm),
      signIn: async (email, password) => applySession((await authApi.login(email, password)).data),
      changePassword: async (current, next) => applySession((await authApi.changePassword(current, next)).data),
      signOut,
    }),
    [state, applySession, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
