import React from "react";
import GoogleIcon from "./GoogleIcon.jsx";

/**
 * Official Brand Colors and Gradients for supported social networks.
 */
export const PLATFORM_BRAND_DATA = {
  tiktok: {
    name: "TikTok",
    color: "#000000",
    gradient: "linear-gradient(135deg, #000000 0%, #161823 100%)",
    iconColor: "#FFFFFF",
    softBg: "#F0F2F5",
    softColor: "#000000",
    shadow: "0 2px 8px rgba(0, 0, 0, 0.24)",
  },
  instagram: {
    name: "Instagram",
    color: "#E1306C",
    gradient: "linear-gradient(135deg, #833AB4 0%, #FD1D1D 50%, #F56040 85%, #FFDC80 100%)",
    iconColor: "#FFFFFF",
    softBg: "#FDF2F7",
    softColor: "#C13584",
    shadow: "0 2px 10px rgba(225, 48, 108, 0.35)",
  },
  youtube: {
    name: "YouTube",
    color: "#FF0000",
    gradient: "linear-gradient(135deg, #FF0000 0%, #CC0000 100%)",
    iconColor: "#FFFFFF",
    softBg: "#FEF2F2",
    softColor: "#DC2626",
    shadow: "0 2px 8px rgba(255, 0, 0, 0.28)",
  },
  facebook: {
    name: "Facebook",
    color: "#1877F2",
    gradient: "linear-gradient(135deg, #1877F2 0%, #0D65D9 100%)",
    iconColor: "#FFFFFF",
    softBg: "#EFF6FF",
    softColor: "#1877F2",
    shadow: "0 2px 8px rgba(24, 119, 242, 0.28)",
  },
  x: {
    name: "X",
    color: "#000000",
    gradient: "linear-gradient(135deg, #111827 0%, #000000 100%)",
    iconColor: "#FFFFFF",
    softBg: "#F3F4F6",
    softColor: "#111827",
    shadow: "0 2px 8px rgba(0, 0, 0, 0.24)",
  },
  snapchat: {
    name: "Snapchat",
    color: "#FFFC00",
    gradient: "linear-gradient(135deg, #FFFC00 0%, #F4EE00 100%)",
    iconColor: "#000000",
    softBg: "#FEFCE8",
    softColor: "#A16207",
    shadow: "0 2px 8px rgba(244, 238, 0, 0.35)",
  },
  pinterest: {
    name: "Pinterest",
    color: "#E60023",
    gradient: "linear-gradient(135deg, #E60023 0%, #BD081C 100%)",
    iconColor: "#FFFFFF",
    softBg: "#FEF2F2",
    softColor: "#E60023",
    shadow: "0 2px 8px rgba(230, 0, 35, 0.28)",
  },
  linkedin: {
    name: "LinkedIn",
    color: "#0A66C2",
    gradient: "linear-gradient(135deg, #0A66C2 0%, #004182 100%)",
    iconColor: "#FFFFFF",
    softBg: "#EFF6FF",
    softColor: "#0A66C2",
    shadow: "0 2px 8px rgba(10, 102, 194, 0.28)",
  },
  threads: {
    name: "Threads",
    color: "#000000",
    gradient: "linear-gradient(135deg, #18181B 0%, #000000 100%)",
    iconColor: "#FFFFFF",
    softBg: "#F4F4F5",
    softColor: "#18181B",
    shadow: "0 2px 8px rgba(0, 0, 0, 0.24)",
  },
  reddit: {
    name: "Reddit",
    color: "#FF4500",
    gradient: "linear-gradient(135deg, #FF4500 0%, #D83A00 100%)",
    iconColor: "#FFFFFF",
    softBg: "#FFF1EB",
    softColor: "#FF4500",
    shadow: "0 2px 8px rgba(255, 69, 0, 0.28)",
  },
  vimeo: {
    name: "Vimeo",
    color: "#1AB7EA",
    gradient: "linear-gradient(135deg, #1AB7EA 0%, #0093D8 100%)",
    iconColor: "#FFFFFF",
    softBg: "#F0F9FF",
    softColor: "#0284C7",
    shadow: "0 2px 8px rgba(26, 183, 234, 0.28)",
  },
  discord: {
    name: "Discord",
    color: "#5865F2",
    gradient: "linear-gradient(135deg, #5865F2 0%, #4752C4 100%)",
    iconColor: "#FFFFFF",
    softBg: "#EEF2FF",
    softColor: "#5865F2",
    shadow: "0 2px 8px rgba(88, 101, 242, 0.28)",
  },
  twitch: {
    name: "Twitch",
    color: "#9146FF",
    gradient: "linear-gradient(135deg, #9146FF 0%, #772CE8 100%)",
    iconColor: "#FFFFFF",
    softBg: "#F5F3FF",
    softColor: "#7C3AED",
    shadow: "0 2px 8px rgba(145, 70, 255, 0.28)",
  },
  google: {
    name: "Google",
    color: "#4285F4",
    gradient: "linear-gradient(135deg, #4285F4 0%, #34A853 50%, #FBBC05 75%, #EA4335 100%)",
    iconColor: "#FFFFFF",
    softBg: "#FFFFFF",
    softColor: "#1F2937",
    shadow: "0 2px 8px rgba(0, 0, 0, 0.12)",
  },
  offline: {
    name: "Save to Device",
    color: "#047857",
    gradient: "linear-gradient(135deg, #059669 0%, #047857 100%)",
    iconColor: "#FFFFFF",
    softBg: "#ECFDF5",
    softColor: "#047857",
    shadow: "0 2px 8px rgba(4, 120, 87, 0.28)",
  },
  download: {
    name: "Download",
    color: "#047857",
    gradient: "linear-gradient(135deg, #059669 0%, #047857 100%)",
    iconColor: "#FFFFFF",
    softBg: "#ECFDF5",
    softColor: "#047857",
    shadow: "0 2px 8px rgba(4, 120, 87, 0.28)",
  },
};

/**
 * Normalizes any incoming platform string, initial, or alias to a canonical key.
 */
export function normalizePlatform(key) {
  if (!key) return "generic";
  const str = String(key).toLowerCase().trim();

  if (str === "offline" || str.includes("offline") || str.includes("download") || str.includes("device")) return "offline";
  if (str === "t" || str.includes("tiktok") || str === "tik-tok") return "tiktok";
  if (str === "i" || str.includes("instagram") || str.includes("insta")) return "instagram";
  if (str === "y" || str.includes("youtube") || str.includes("yt")) return "youtube";
  if (str === "f" || str.includes("facebook") || str.includes("fb")) return "facebook";
  if (str === "x" || str.includes("twitter")) return "x";
  if (str === "s" || str.includes("snapchat") || str.includes("snap")) return "snapchat";
  if (str === "p" || str.includes("pinterest")) return "pinterest";
  if (str === "l" || str.includes("linkedin")) return "linkedin";
  if (str === "@" || str.includes("threads")) return "threads";
  if (str === "r" || str.includes("reddit")) return "reddit";
  if (str === "v" || str.includes("vimeo")) return "vimeo";
  if (str.includes("discord")) return "discord";
  if (str.includes("twitch")) return "twitch";
  if (str === "g" || str.includes("google")) return "google";

  return str;
}

/**
 * Pure SVG Glyphs with authentic paths.
 */
export function SocialGlyph({ platform, size = 20, color, style = {}, ...props }) {
  const norm = normalizePlatform(platform);
  const brand = PLATFORM_BRAND_DATA[norm];
  const fillColor = color || (brand ? brand.iconColor : "currentColor");

  switch (norm) {
    case "tiktok":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          style={{ display: "block", flexShrink: 0, ...style }}
          {...props}
        >
          {/* Authentic TikTok Musical Note with dual color highlight accents */}
          <path
            d="M19.589 6.686a4.793 4.793 0 0 1-3.77-4.245V2h-3.445v13.672a2.896 2.896 0 0 1-2.9 2.868 2.895 2.895 0 0 1-2.9-2.868 2.896 2.896 0 0 1 2.9-2.869c.307 0 .603.045.882.128V9.45a6.34 6.34 0 0 0-.882-.062c-3.528 0-6.39 2.843-6.39 6.35 0 3.508 2.862 6.351 6.39 6.351 3.529 0 6.39-2.843 6.39-6.35V8.539a8.196 8.196 0 0 0 4.925 1.636V6.757a4.84 4.84 0 0 1-1.2-.071z"
            fill={fillColor}
          />
        </svg>
      );

    case "instagram":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          style={{ display: "block", flexShrink: 0, ...style }}
          {...props}
        >
          <path
            d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"
            fill={fillColor}
          />
        </svg>
      );

    case "youtube":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          style={{ display: "block", flexShrink: 0, ...style }}
          {...props}
        >
          <path
            d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814z"
            fill={fillColor}
          />
          <path d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z" fill={brand?.color === fillColor ? "#FFFFFF" : (fillColor === "#FFFFFF" ? (brand?.color || "#CC0000") : "#FFFFFF")} />
        </svg>
      );

    case "facebook":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          style={{ display: "block", flexShrink: 0, ...style }}
          {...props}
        >
          <path
            d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"
            fill={fillColor}
          />
        </svg>
      );

    case "x":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          style={{ display: "block", flexShrink: 0, ...style }}
          {...props}
        >
          <path
            d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
            fill={fillColor}
          />
        </svg>
      );

    case "snapchat":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          style={{ display: "block", flexShrink: 0, ...style }}
          {...props}
        >
          <path
            d="M12.206.5c-4.438 0-7.394 3.013-7.394 6.945 0 .749.173 1.765.234 2.115.045.249-.12.448-.344.537-.508.194-1.391.568-1.749 1.405-.285.673-.046 1.45.642 1.884.628.388 1.436.433 1.87.463.195.015.344.15.344.33 0 .044-.015.09-.03.134-.33 1.092-.958 3.141-2.483 3.606-.345.105-.539.36-.509.688.06.689.927 1.078 1.81 1.258.823.165 1.706.12 2.378.509.794.464 1.138 1.482 2.08 1.961.569.285 1.227.345 1.945.345.868 0 1.63-.09 2.244-.404.943-.495 1.287-1.498 2.08-1.962.673-.389 1.556-.344 2.379-.509.883-.18 1.749-.569 1.81-1.258.03-.328-.164-.583-.509-.688-1.526-.465-2.154-2.514-2.484-3.606-.015-.044-.03-.09-.03-.134 0-.18.15-.315.344-.33.434-.03 1.242-.075 1.87-.463.688-.434.927-1.211.643-1.884-.359-.837-1.242-1.211-1.75-1.405-.224-.09-.389-.288-.344-.537.06-.35.234-1.366.234-2.115C19.6 3.513 16.644.5 12.206.5z"
            fill={fillColor === "#FFFFFF" ? "#000000" : fillColor}
            stroke={fillColor === "#FFFFFF" ? "#000000" : "none"}
            strokeWidth="0.5"
          />
        </svg>
      );

    case "pinterest":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          style={{ display: "block", flexShrink: 0, ...style }}
          {...props}
        >
          <path
            d="M12 0C5.373 0 0 5.372 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738a.36.36 0 0 1 .083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.631-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12 0-6.628-5.373-12-12-12z"
            fill={fillColor}
          />
        </svg>
      );

    case "linkedin":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          style={{ display: "block", flexShrink: 0, ...style }}
          {...props}
        >
          <path
            d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"
            fill={fillColor}
          />
        </svg>
      );

    case "threads":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          style={{ display: "block", flexShrink: 0, ...style }}
          {...props}
        >
          <path
            d="M12.186 24C5.454 24 0 18.627 0 12.01 0 5.393 5.454.02 12.186.02c3.55 0 6.666 1.42 8.898 3.754l-2.41 2.378c-1.637-1.737-3.955-2.784-6.488-2.784-4.811 0-8.73 3.882-8.73 8.642 0 4.76 3.919 8.642 8.73 8.642 3.91 0 6.945-2.228 7.733-5.656H12.186v-3.348h11.23c.27 1.05.405 2.154.405 3.328 0 6.22-4.78 10.024-11.635 10.024z"
            fill={fillColor}
          />
        </svg>
      );

    case "reddit":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          style={{ display: "block", flexShrink: 0, ...style }}
          {...props}
        >
          <path
            d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.56 12 8 12.56 8 13.25c0 .689.56 1.25 1.25 1.25.689 0 1.25-.561 1.25-1.25 0-.69-.561-1.25-1.25-1.25zm5.5 0c-.69 0-1.25.56-1.25 1.25 0 .689.56 1.25 1.25 1.25.689 0 1.25-.561 1.25-1.25 0-.69-.561-1.25-1.25-1.25zm-5.465 4.41c-.08.08-.09.21-.02.3.6.72 1.62 1.15 2.73 1.15 1.12 0 2.14-.43 2.74-1.15.07-.09.06-.22-.02-.3-.08-.08-.22-.07-.3.02-.5.6-1.4 1-2.42 1-1.01 0-1.91-.4-2.41-1-.08-.09-.22-.1-.3-.02z"
            fill={fillColor}
          />
        </svg>
      );

    case "vimeo":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          style={{ display: "block", flexShrink: 0, ...style }}
          {...props}
        >
          <path
            d="M23.977 6.416c-.105 2.338-1.739 5.543-4.894 9.609-3.268 4.247-6.026 6.37-8.29 6.37-1.409 0-2.578-1.294-3.553-3.881L5.322 11.4C4.603 8.816 3.834 7.522 3.01 7.522c-.179 0-.806.378-1.881 1.132L0 7.197c1.185-1.044 2.351-2.084 3.501-3.128 1.574-1.411 2.766-2.158 3.553-2.242 1.88-.198 3.037.95 3.473 3.447.535 3.029.904 4.908 1.107 5.641.609 2.502 1.282 3.754 2.023 3.754.574 0 1.294-.798 2.16-2.394.868-1.596 1.332-2.802 1.393-3.619.123-1.377-.384-2.066-1.522-2.066-.543 0-1.111.122-1.706.368 1.118-3.666 3.255-5.448 6.41-5.344 2.342.074 3.447 1.604 3.313 4.587z"
            fill={fillColor}
          />
        </svg>
      );

    case "discord":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          style={{ display: "block", flexShrink: 0, ...style }}
          {...props}
        >
          <path
            d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"
            fill={fillColor}
          />
        </svg>
      );

    case "google":
      return <GoogleIcon size={size} style={style} {...props} />;

    case "offline":
    case "download":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={fillColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ display: "block", flexShrink: 0, ...style }}
          {...props}
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
      );

    default:
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={fillColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ display: "block", flexShrink: 0, ...style }}
          {...props}
        >
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="2" y1="12" x2="22" y2="12"></line>
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
        </svg>
      );
  }
}

/**
 * Professional Social Icon Component.
 * Supports 'badge' (official background badge), 'icon' (raw SVG), or 'soft' (tinted pill/badge).
 */
export default function SocialIcon({
  platform,
  size = 36,
  iconSize,
  variant = "badge",
  rounded,
  style = {},
  className = "",
  ariaHidden = true,
  ...props
}) {
  const norm = normalizePlatform(platform);
  const brand = PLATFORM_BRAND_DATA[norm] || {
    name: platform || "Platform",
    color: "#4B5563",
    gradient: "#4B5563",
    iconColor: "#FFFFFF",
    softBg: "#F3F4F6",
    softColor: "#4B5563",
  };

  const calcIconSize = iconSize || Math.max(12, Math.round(size * 0.52));
  const borderRadius = rounded !== undefined ? rounded : Math.round(size * 0.28);

  if (variant === "icon") {
    return (
      <span
        aria-hidden={ariaHidden}
        className={`social-icon ${className}`}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: size,
          height: size,
          flexShrink: 0,
          ...style,
        }}
        {...props}
      >
        <SocialGlyph platform={norm} size={calcIconSize} color={brand.color} />
      </span>
    );
  }

  if (variant === "soft") {
    return (
      <span
        aria-hidden={ariaHidden}
        className={`social-icon social-icon-soft ${className}`}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: size,
          height: size,
          borderRadius: `${borderRadius}px`,
          background: brand.softBg,
          color: brand.softColor,
          flexShrink: 0,
          ...style,
        }}
        {...props}
      >
        <SocialGlyph platform={norm} size={calcIconSize} color={brand.softColor} />
      </span>
    );
  }

  // Default: 'badge' - professional, pixel-perfect container with brand colors/gradients
  const isSnapchat = norm === "snapchat";
  const badgeBg = brand.gradient || brand.color;
  const badgeBorder = isSnapchat
    ? "1px solid rgba(0, 0, 0, 0.08)"
    : norm === "tiktok" || norm === "x" || norm === "threads"
    ? "1px solid rgba(255, 255, 255, 0.12)"
    : "none";

  return (
    <span
      aria-hidden={ariaHidden}
      className={`social-icon social-icon-badge ${className}`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        minWidth: size,
        minHeight: size,
        borderRadius: `${borderRadius}px`,
        background: badgeBg,
        border: badgeBorder,
        boxShadow: "0 1px 3px rgba(0,0,0,0.1), 0 1px 2px rgba(0,0,0,0.06)",
        flexShrink: 0,
        boxSizing: "border-box",
        overflow: "hidden",
        verticalAlign: "middle",
        ...style,
      }}
      title={brand.name}
      {...props}
    >
      <SocialGlyph
        platform={norm}
        size={calcIconSize}
        color={brand.iconColor}
      />
    </span>
  );
}
