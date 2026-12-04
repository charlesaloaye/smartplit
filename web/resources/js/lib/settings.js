import React from "react";

export const DEFAULT_SETTINGS = {
  // Company & Branding Placeholders
  company_name: "[COMPANY NAME]",
  company_registered_address: "[COMPANY ADDRESS]",
  company_city_country: "[CITY, COUNTRY]",
  company_copyright_notice: "[COMPANY NAME]. Only download media you own or have permission to use.",
  contact_email: "[CONTACT EMAIL]",
  support_email: "[SUPPORT EMAIL]",
  partners_email: "[PARTNERS EMAIL]",
  copyright_email: "[COPYRIGHT EMAIL]",
  contact_reply_days: 2,
  payment_methods: "Visa, Mastercard, Verve, Paystack, Bank Transfer, USSD, Mobile Money, Apple Pay, Google Pay",

  // Files & Retention Limits
  retention_temporary_hours: 24,
  retention_free_clip_days: 7,
  retention_premium_clip_days: 30,
  max_upload_size_free_mb: 500,
  max_upload_size_pro_mb: 2048,
  max_upload_size_team_mb: 5120,
  cleanup_schedule: "Every hour",
  max_livestream_hours: 4,

  // User Quotas & Tier Limits
  daily_download_limit_free: 5,
  daily_download_limit_pro: 100,
  daily_split_limit_free: 20,
  daily_split_limit_pro: 100,
  monthly_processing_mins_free: 30,
  monthly_processing_mins_pro: 300,
  monthly_processing_mins_team: 1200,
  storage_quota_free_gb: 5,
  storage_quota_pro_gb: 50,
  storage_quota_team_gb: 250,

  // Pricing & Billing
  price_pro_monthly: 19,
  price_team_monthly: 49,
  annual_discount_percent: 20,

  // Security & Expirations
  password_reset_expiry_minutes: 60,
  two_factor_required_admins: true,

  // Site Switches
  maintenance_mode: false,
  signups_enabled: true,
  ai_enabled: true,
  live_enabled: true,
};

let cachedSettings = { ...DEFAULT_SETTINGS };
const listeners = new Set();
let hasFetched = false;

export function getSetting(key, fallback = null) {
  if (cachedSettings[key] !== undefined && cachedSettings[key] !== null) {
    return cachedSettings[key];
  }
  return fallback !== null ? fallback : DEFAULT_SETTINGS[key];
}

export function getAllSettings() {
  return { ...cachedSettings };
}

export function updateCachedSettings(newSettings) {
  cachedSettings = { ...cachedSettings, ...newSettings };
  listeners.forEach((fn) => {
    try {
      fn(cachedSettings);
    } catch {
      // ignore listener error
    }
  });
}

export function subscribeToSettings(fn) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export async function fetchSystemSettings() {
  if (typeof window === "undefined") return cachedSettings;
  try {
    const res = await fetch("/api/config");
    if (res.ok) {
      const data = await res.json();
      if (data && data.settings) {
        updateCachedSettings(data.settings);
        hasFetched = true;
      }
    }
  } catch {
    // Keep defaults on network failure
  }
  return cachedSettings;
}

export function useSettings() {
  const [settings, setSettings] = React.useState(cachedSettings);

  React.useEffect(() => {
    if (!hasFetched) {
      fetchSystemSettings();
    }
    const listener = (updated) => setSettings({ ...updated });
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, []);

  return settings;
}

// Auto-trigger background fetch when in browser
if (typeof window !== "undefined" && !hasFetched) {
  fetchSystemSettings();
}
