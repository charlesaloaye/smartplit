/**
 * SmartSplit API Client & Auth State Manager
 */

const TOKEN_KEY = "smartsplit_token";
const USER_KEY = "smartsplit_user";

const authListeners = new Set();

export function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (typeof window === "undefined") return;
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function getUser() {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setUser(user) {
  if (typeof window === "undefined") return;
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_KEY);
  }
  notifyAuthListeners();
}

export function clearAuth() {
  setToken(null);
  setUser(null);
  notifyAuthListeners();
}

function notifyAuthListeners() {
  const currentToken = getToken();
  const currentUser = getUser();
  authListeners.forEach((fn) => {
    try {
      fn({ token: currentToken, user: currentUser, isAuthenticated: Boolean(currentToken) });
    } catch {
      // ignore listener error
    }
  });
}

export function subscribeAuth(fn) {
  authListeners.add(fn);
  return () => authListeners.delete(fn);
}

export function requireAdmin() {
  if (typeof window === "undefined") return null;
  const user = getUser();
  const token = getToken();
  if (!token || !user || !user.is_admin) {
    window.location.href = "/admin/signin";
    return null;
  }
  if (user.two_factor_pending) {
    window.location.href = "/admin/verify";
    return null;
  }
  return user;
}

export function requireAuth() {
  if (typeof window === "undefined") return null;
  const user = getUser();
  const token = getToken();
  if (!token || !user) {
    window.location.href = "/signin";
    return null;
  }
  return user;
}

/**
 * Universal JSON API request helper
 */
export async function apiRequest(endpoint, options = {}) {
  const url = endpoint.startsWith("/api") ? endpoint : `/api${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;
  const token = getToken();

  const headers = {
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest",
    ...(options.headers || {}),
  };

  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  if (options.body && typeof options.body === "object" && !(options.body instanceof FormData)) {
    config.body = JSON.stringify(options.body);
  }

  const res = await fetch(url, config);

  // Handle 204 No Content
  if (res.status === 204) {
    return null;
  }

  const isJson = (res.headers.get("content-type") || "").includes("application/json");
  const data = isJson ? await res.json() : await res.text();

  if (!res.ok) {
    if (res.status === 401) {
      clearAuth();
    }
    let message = (data && typeof data === "object" && data.message) ? data.message : null;
    if (!message) {
      if (res.status === 413) {
        message = "File is too large for the server (HTTP 413 Content Too Large). Please upload a smaller video or increase PHP upload limits.";
      } else {
        message = `Request failed with status ${res.status}`;
      }
    }
    const error = new Error(message);
    error.status = res.status;
    error.data = data;
    error.errors = (data && typeof data === "object" && data.errors) || {};
    throw error;
  }

  return data;
}

export const api = {
  auth: {
    async login({ email, password, remember = true }) {
      const res = await apiRequest("/auth/login", {
        method: "POST",
        body: { email, password, remember },
      });
      if (res && res.token) {
        setToken(res.token);
        setUser(res.user);
      }
      return res;
    },

    async register({ name, email, password, agree = true }) {
      const res = await apiRequest("/auth/register", {
        method: "POST",
        body: { name, email, password, agree },
      });
      if (res && res.token) {
        setToken(res.token);
        setUser(res.user);
      }
      return res;
    },

    async me() {
      if (!getToken()) {
        return null;
      }
      try {
        const user = await apiRequest("/me");
        setUser(user);
        return user;
      } catch (err) {
        if (err.status === 401) {
          clearAuth();
        }
        throw err;
      }
    },

    async verifyTwoFactor({ code, recovery_code }) {
      const res = await apiRequest("/auth/2fa/verify", {
        method: "POST",
        body: { code, recovery_code },
      });
      if (res && res.token) {
        setToken(res.token);
        setUser(res.user);
      }
      return res;
    },

    async logout() {
      try {
        await apiRequest("/auth/logout", { method: "POST" });
      } finally {
        clearAuth();
      }
    },

    isAuthenticated() {
      return Boolean(getToken());
    },

    getUser,
    getToken,
    subscribe: subscribeAuth,
  },

  media: {
    inspect({ url, cookie_source = null }) {
      return apiRequest("/media/inspect", {
        method: "POST",
        body: { url, cookie_source },
      });
    },

    download({ url, format_id, extract_audio = false, custom_filename = null, title = null }) {
      return apiRequest("/media/download", {
        method: "POST",
        body: { url, format_id, extract_audio, custom_filename, title },
      });
    },

    recent() {
      if (!getToken()) {
        return Promise.resolve({ recent_downloads: [], recent_sources: [] });
      }
      return apiRequest("/media/recent");
    },
  },

  jobs: {
    usage() {
      if (!getToken()) {
        return Promise.resolve(null);
      }
      return apiRequest("/usage");
    },

    list(params = {}) {
      return api.splits.listJobs(params);
    },

    get(uuid) {
      return api.splits.getJob(uuid);
    },

    retry(uuid) {
      return api.splits.retryJob(uuid);
    },

    cancel(uuid) {
      return api.splits.cancelJob(uuid);
    },
  },

  splits: {
    usage() {
      if (!getToken()) {
        return Promise.resolve(null);
      }
      return apiRequest("/usage");
    },

    create(payload) {
      return apiRequest("/splits", {
        method: "POST",
        body: payload,
      });
    },

    listJobs(params = {}) {
      const q = new URLSearchParams();
      if (params.filter && params.filter !== "all") q.append("filter", params.filter);
      if (params.type && params.type !== "all") q.append("type", params.type);
      if (params.page) q.append("page", params.page);
      const queryStr = q.toString() ? `?${q.toString()}` : "";
      return apiRequest(`/jobs${queryStr}`);
    },

    getJob(uuid) {
      return apiRequest(`/jobs/${uuid}`);
    },

    retryJob(uuid) {
      return apiRequest(`/jobs/${uuid}/retry`, { method: "POST" });
    },

    cancelJob(uuid) {
      return apiRequest(`/jobs/${uuid}`, { method: "DELETE" });
    },

    cleanupFiles(days = 7) {
      return apiRequest("/files/cleanup", {
        method: "POST",
        body: { days },
      });
    },

    getClips(splitId) {
      return apiRequest(`/splits/${splitId}/clips`);
    },

    getClip(clipId) {
      return apiRequest(`/clips/${clipId}`);
    },

    getAllClips() {
      return apiRequest("/clips");
    },

    updateClip(clipId, data) {
      return apiRequest(`/clips/${clipId}`, {
        method: "PATCH",
        body: data,
      });
    },

    generateAiTitles(splitId) {
      return apiRequest(`/splits/${splitId}/ai-titles`, { method: "POST" });
    },

    generateClipAiTitles(clipId) {
      return apiRequest(`/clips/${clipId}/ai-titles`, { method: "POST" });
    },

    downloadClip(clipId) {
      return apiRequest(`/clips/${clipId}/download`);
    },

    downloadZipUrl(splitId, clipIds = []) {
      const query = clipIds && clipIds.length ? `?clip_ids=${clipIds.join(",")}` : "";
      return apiRequest(`/splits/${splitId}/zip-url${query}`);
    },
  },

  uploads: {
    upload(formData) {
      return apiRequest("/uploads", {
        method: "POST",
        body: formData,
      });
    },
  },

  reactions: {
    create(payload) {
      return apiRequest("/reactions", {
        method: "POST",
        body: payload,
      });
    },

    get(id) {
      return apiRequest(`/reactions/${id}`);
    },

    download(id) {
      return apiRequest(`/reactions/${id}/download`);
    },
  },

  voice: {
    catalog() {
      if (!getToken()) return Promise.resolve(null);
      return apiRequest("/voice/catalog");
    },

    humanize({ text, style = "conversational" }) {
      return apiRequest("/voice/humanize", {
        method: "POST",
        body: { text, style },
      });
    },

    design({ display_name, gender = "female", language_code = "en-US", prompt }) {
      return apiRequest("/voice/design", {
        method: "POST",
        body: { display_name, gender, language_code, prompt },
      });
    },

    synthesize(payload) {
      return apiRequest("/voice/synthesize", {
        method: "POST",
        body: payload,
      });
    },

    applyToClip(clipId, payload) {
      return apiRequest(`/clips/${clipId}/voiceover`, {
        method: "POST",
        body: payload,
      });
    },
  },

  live: {
    destinations() {
      return apiRequest("/live/destinations");
    },

    current() {
      return apiRequest("/live/current");
    },

    start(payload = {}) {
      return apiRequest("/live/start", {
        method: "POST",
        body: payload,
      });
    },

    stop() {
      return apiRequest("/live/stop", { method: "POST" });
    },

    addCustomDestination(payload) {
      return apiRequest("/live/destinations/custom", {
        method: "POST",
        body: payload,
      });
    },

    deleteCustomDestination(id) {
      return apiRequest(`/live/destinations/custom/${id}`, { method: "DELETE" });
    },

    chat() {
      return apiRequest("/live/chat");
    },

    sendChatMessage(payload) {
      return apiRequest("/live/chat", {
        method: "POST",
        body: payload,
      });
    },
  },

  publish: {
    accounts() {
      return apiRequest("/publish/accounts");
    },

    publish(payload) {
      return apiRequest("/publish", {
        method: "POST",
        body: payload,
      });
    },

    scheduled() {
      return apiRequest("/publish/scheduled");
    },

    cancelScheduled(id) {
      return apiRequest(`/publish/scheduled/${id}`, { method: "DELETE" });
    },
  },

  connections: {
    list() {
      return apiRequest("/connections");
    },

    connect(platform, data = {}) {
      return apiRequest(`/connections/${platform}/callback`, {
        method: "POST",
        body: data,
      });
    },

    getRedirectUrl(platform) {
      return apiRequest(`/connections/${platform}/redirect`);
    },

    disconnect(platform) {
      return apiRequest(`/connections/${platform}/disconnect`, { method: "POST" });
    },

    reconnect(platform) {
      return apiRequest(`/connections/${platform}/reconnect`, { method: "POST" });
    },

    getAutoPostRules() {
      return apiRequest("/autopost-rules");
    },

    updateAutoPostRules(rules) {
      return apiRequest("/autopost-rules", {
        method: "PATCH",
        body: rules,
      });
    },
  },

  admin: {
    overview() {
      return apiRequest("/admin/overview");
    },

    users(params = {}) {
      const q = new URLSearchParams();
      if (params.search) q.append("search", params.search);
      if (params.role) q.append("role", params.role);
      if (params.status) q.append("status", params.status);
      const queryStr = q.toString() ? `?${q.toString()}` : "";
      return apiRequest(`/admin/users${queryStr}`);
    },

    jobs(params = {}) {
      const q = new URLSearchParams();
      if (params.status) q.append("status", params.status);
      if (params.queue) q.append("queue", params.queue);
      const queryStr = q.toString() ? `?${q.toString()}` : "";
      return apiRequest(`/admin/jobs${queryStr}`);
    },

    platforms() {
      return apiRequest("/admin/platforms");
    },

    reports(params = {}) {
      const q = new URLSearchParams();
      if (params.status) q.append("status", params.status);
      const queryStr = q.toString() ? `?${q.toString()}` : "";
      return apiRequest(`/admin/reports${queryStr}`);
    },

    settings() {
      return apiRequest("/admin/settings");
    },

    updateSettings(data) {
      return apiRequest("/admin/settings", {
        method: "PATCH",
        body: data,
      });
    },

    inviteStaff(payload) {
      return apiRequest("/admin/settings/invite-staff", {
        method: "POST",
        body: payload,
      });
    },
  },

  usage() {
    if (!getToken()) return Promise.resolve(null);
    return apiRequest("/usage");
  },

  plan() {
    if (!getToken()) return Promise.resolve(null);
    return apiRequest("/plan");
  },

  triggerDownload(url, filename) {
    triggerFileDownload(url, filename);
  },
};

export function triggerFileDownload(url, filename) {
  if (!url) return;
  const link = document.createElement("a");
  link.href = url;
  if (filename) {
    link.setAttribute("download", filename);
  }
  link.setAttribute("rel", "noopener noreferrer");
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    try {
      if (link.parentNode) {
        link.parentNode.removeChild(link);
      }
    } catch (e) {
      // Ignore
    }
  }, 1000);
}

export default api;
