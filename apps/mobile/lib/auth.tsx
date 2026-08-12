import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  getAccessToken,
  login as apiLogin,
  me,
  register as apiRegister,
  setAccessToken,
  type User,
} from "./api";
import { registerDeviceForPush, unregisterCurrentDevice } from "./push";
import { resetUnread } from "./unread";

const TOKEN_KEY = "resolveai_access_token";

async function saveToken(token: string | null) {
  if (Platform.OS === "web") {
    if (token) await AsyncStorage.setItem(TOKEN_KEY, token);
    else await AsyncStorage.removeItem(TOKEN_KEY);
    return;
  }
  if (token) await SecureStore.setItemAsync(TOKEN_KEY, token);
  else await SecureStore.deleteItemAsync(TOKEN_KEY);
}

async function loadToken() {
  if (Platform.OS === "web") return AsyncStorage.getItem(TOKEN_KEY);
  return SecureStore.getItemAsync(TOKEN_KEY);
}

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: {
    email: string;
    password: string;
    full_name?: string;
    role?: string;
    referral_code?: string;
    city_id?: string;
  }) => Promise<User>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const token = getAccessToken() || (await loadToken());
    if (!token) {
      setUser(null);
      setAccessToken(null);
      return;
    }
    setAccessToken(token);
    const u = await me();
    setUser(u);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const token = await loadToken();
        if (token) {
          setAccessToken(token);
          const u = await me();
          setUser(u);
          void registerDeviceForPush();
        }
      } catch {
        await saveToken(null);
        setAccessToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiLogin(email.trim(), password);
    setAccessToken(res.access_token);
    await saveToken(res.access_token);
    try {
      const u = await me();
      setUser(u);
      void registerDeviceForPush();
      return u;
    } catch {
      setUser(res.user);
      void registerDeviceForPush();
      return res.user;
    }
  }, []);

  const register = useCallback(
    async (data: {
      email: string;
      password: string;
      full_name?: string;
      role?: string;
      referral_code?: string;
      city_id?: string;
    }) => {
      await apiRegister(data);
      return login(data.email, data.password);
    },
    [login]
  );

  const logout = useCallback(async () => {
    await unregisterCurrentDevice();
    setUser(null);
    setAccessToken(null);
    resetUnread();
    await saveToken(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refresh }),
    [user, loading, login, register, logout, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth fora do AuthProvider");
  return ctx;
}
