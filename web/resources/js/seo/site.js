// Set VITE_SITE_URL in .env to your real domain before deploying, e.g. https://smartsplit.ng
export const SITE_URL = (import.meta.env.VITE_SITE_URL || "https://smartsplit.example").replace(/\/$/, "");
export const SITE_NAME = "SmartSplit";
export const DEFAULT_IMAGE = "/og-image.png";
export const TWITTER_HANDLE = import.meta.env.VITE_TWITTER_HANDLE || "";
