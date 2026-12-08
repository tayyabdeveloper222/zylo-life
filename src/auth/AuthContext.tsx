import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as SecureStore from 'expo-secure-store';

import { ApiUser, login } from '../api/authApi';

const K_ACCESS = 'zylo.accessToken';
const K_REFRESH = 'zylo.refreshToken';
const K_USER = 'zylo.user';

type AuthValue = {
  ready: boolean; // false until the saved login (if any) has been read
  isLoggedIn: boolean;
  user: ApiUser | null;
  accessToken: string | null;
  // Throws an Error with a readable message when the login fails.
  signIn: (email: string, password: string, keep: boolean) => Promise<void>;
  signOut: () => Promise<void>;
  // TEMPORARY: used by Sign Up until the sign-up API is connected. Remove then.
  signInDemo: () => void;
};

const AuthContext = createContext<AuthValue | null>(null);

async function saveSession(access: string, refresh: string, user: ApiUser) {
  await Promise.all([
    SecureStore.setItemAsync(K_ACCESS, access),
    SecureStore.setItemAsync(K_REFRESH, refresh),
    SecureStore.setItemAsync(K_USER, JSON.stringify(user)),
  ]);
}

async function clearSession() {
  await Promise.all([
    SecureStore.deleteItemAsync(K_ACCESS),
    SecureStore.deleteItemAsync(K_REFRESH),
    SecureStore.deleteItemAsync(K_USER),
  ]);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<ApiUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  // On app start: restore the saved login so the user stays signed in.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [token, savedUser] = await Promise.all([
          SecureStore.getItemAsync(K_ACCESS),
          SecureStore.getItemAsync(K_USER),
        ]);
        if (alive && token && savedUser) {
          setAccessToken(token);
          setUser(JSON.parse(savedUser) as ApiUser);
        }
      } catch {
        // unreadable storage: just start logged out
      } finally {
        if (alive) setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string, keep: boolean) => {
    const session = await login(email, password);
    setAccessToken(session.accessToken);
    setUser(session.user);
    try {
      if (keep) {
        await saveSession(session.accessToken, session.refreshToken, session.user);
      } else {
        await clearSession(); // "keep me signed in" is off: forget after the app closes
      }
    } catch {
      // saving failed: the user is still logged in for this session
    }
  }, []);

  const signOut = useCallback(async () => {
    setAccessToken(null);
    setUser(null);
    try {
      await clearSession();
    } catch {
      // ignore
    }
  }, []);

  const signInDemo = useCallback(() => {
    setAccessToken('demo-token');
    setUser({ _id: 'demo', email: 'demo@zylolife.com', name: 'Demo User' });
  }, []);

  const value = useMemo<AuthValue>(
    () => ({ ready, isLoggedIn: !!accessToken, user, accessToken, signIn, signOut, signInDemo }),
    [ready, accessToken, user, signIn, signOut, signInDemo],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}