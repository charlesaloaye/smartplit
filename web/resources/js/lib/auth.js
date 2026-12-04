import React from "react";

const TOKEN_KEY = "smartsplit_auth_token";
const USER_KEY = "smartsplit_auth_user";

// Default test creator credentials for seamless local testing
export const DEMO_CREATOR = {
  email: "creator@example.com",
  password: "Password123!",
};

let cachedToken = typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
let cachedUser = typeof window !== "undefined" ? safeParse(localStorage.getItem(USER_KEY)) : null;
let cachedUsage = null;
const listeners = new Set();
let isFetchingUser = false;

function safeParse(str) {
  try {
    return str ? JSON.parse(str) : null;
  } catch {
    return null;
  }
}

function notify() {
  const state = { token: cachedToken, user: cachedUser, usage: cachedUsage };
  listeners.forEach((fn) => {
    try {
      fn(state);
    } catch {
      // ignore listener error
    }
  });
}

export function getToken() {
  if (!cachedToken && typeof window !== "undefined") {
    cachedToken = localStorage.getItem(TOKEN_KEY);
  }
  return cachedToken;
}

export function setToken(token) {
  cachedToken = token;
  if (typeof window !== "undefined") {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  }
  notify();
}

export function getCurrentUser() {
  return cachedUser;
}

export function getCurrentUsage() {
  return cachedUsage;
}

export function setCurrentUser(user, usage = null) {
  cachedUser = user;
  if (usage) cachedUsage = usage;
  if (typeof window !== "undefined") {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  }
  notify();
}

export async function apiFetch(url, options = {}) {
  const token = getToken();
  const headers = {
    Accept: "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // Do not set Content-Type if sending FormData (browser sets boundary)
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    // If token is invalid or expired
    setToken(null);
    setCurrentUser(null);
  }

  return res;
}

export async function fetchCurrentUser(force = false) {
  if (typeof window === "undefined") return null;
  const token = getToken();
  if (!token) return null;
  if (isFetchingUser && !force) return cachedUser;

  isFetchingUser = true;
  try {
    const res = await apiFetch("/api/me");
    if (res.ok) {
      const data = await res.json();
      cachedUser = {
        id: data.id,
        name: data.name,
        email: data.email,
        role: data.role,
        status: data.status,
        plan: data.plan,
        is_admin: data.is_admin,
        avatar_url: data.avatar_url,
      };
      cachedUsage = data.usage;
      if (typeof window !== "undefined") {
        localStorage.setItem(USER_KEY, JSON.stringify(cachedUser));
      }
      notify();
      return cachedUser;
    } else {
      setToken(null);
      setCurrentUser(null);
      return null;
    }
  } catch (err) {
    console.error("Failed to fetch user profile", err);
    return cachedUser;
  } finally {
    isFetchingUser = false;
  }
}

export async function login(email, password, remember = true) {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ email, password, remember }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || (data.errors ? Object.values(data.errors).flat().join(" ") : "Login failed."));
  }

  setToken(data.token);
  await fetchCurrentUser(true);
  return data;
}

export async function register(userData) {
  const res = await fetch("/api/auth/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(userData),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || (data.errors ? Object.values(data.errors).flat().join(" ") : "Registration failed."));
  }

  setToken(data.token);
  await fetchCurrentUser(true);
  return data;
}

export async function logout() {
  try {
    await apiFetch("/api/auth/logout", { method: "POST" });
  } catch {
    // Ignore network error on logout
  }
  setToken(null);
  setCurrentUser(null);
  if (typeof window !== "undefined") {
    window.location.href = "/signin";
  }
}

export function subscribeAuth(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useAuth() {
  const [auth, setAuth] = React.useState({
    token: cachedToken,
    user: cachedUser,
    usage: cachedUsage,
    loading: !cachedUser && !!cachedToken,
  });

  React.useEffect(() => {
    let mounted = true;
    const unsub = subscribeAuth((state) => {
      if (mounted) {
        setAuth({ ...state, loading: false });
      }
    });

    if (getToken() && !cachedUser) {
      fetchCurrentUser().then(() => {
        if (mounted) setAuth((prev) => ({ ...prev, loading: false }));
      });
    }

    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  return {
    ...auth,
    login,
    logout,
    register,
    refreshUser: () => fetchCurrentUser(true),
  };
}

// Auto-initialize in browser if token exists
if (typeof window !== "undefined" && cachedToken && !cachedUser) {
  fetchCurrentUser();
}

export const auth = {
  getToken,
  setToken,
  getCurrentUser,
  getUser: getCurrentUser,
  getCurrentUsage,
  getUsage: getCurrentUsage,
  fetchCurrentUser,
  login,
  logout,
  register,
  subscribeAuth,
  useAuth,
  DEMO_CREATOR,
};

export default auth;
