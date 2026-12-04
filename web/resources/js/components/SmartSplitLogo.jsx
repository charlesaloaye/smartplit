import React from "react";

/**
 * SmartSplit Brand Identity Logo Component
 * Professional Product Suite Badge & Typography
 *
 * @param {Object} props
 * @param {number|string} [props.size=32] - Height/width of the logo badge in pixels
 * @param {"full"|"mark"} [props.variant="full"] - "full" for badge + wordmark, "mark" for badge only
 * @param {string} [props.textColor="#FFFFFF"] - Wordmark text color
 * @param {string} [props.className] - CSS class
 * @param {Object} [props.style] - Inline styles
 */
export default function SmartSplitLogo({
  size = 32,
  variant = "full",
  textColor = "#FFFFFF",
  className = "",
  style = {},
}) {
  const badgeSize = typeof size === "number" ? size : parseInt(size, 10) || 32;
  const radius = Math.max(6, Math.round(badgeSize * 0.28));
  const fontSize = Math.round(badgeSize * 0.58);

  const renderBadge = () => (
    <svg
      width={badgeSize}
      height={badgeSize}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ flexShrink: 0, display: "block", borderRadius: `${radius}px` }}
    >
      <defs>
        {/* Subtle glass inset border gradient */}
        <linearGradient id="ss-rim-grad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
        </linearGradient>
      </defs>

      {/* Forest Emerald Badge Container */}
      <rect width="64" height="64" rx="15" fill="#064E3B" />
      <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="14.25" stroke="url(#ss-rim-grad)" strokeWidth="1.5" />

      {/* Interlocking S Monogram & Mint Chevron */}
      <g transform="translate(4, 4)">
        {/* Crisp White S Monogram */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M26 10C18.27 10 12 15.6 12 22.5C12 28.18 16.27 32.96 22.38 34.4L25.8 35.2C29.6 36.1 32 38.3 32 41C32 44.04 29.09 46.5 25.5 46.5C21.36 46.5 17.85 43.14 17.5 38.8H10.5C10.9 47.1 17.34 53.5 25.5 53.5C33.23 53.5 39.5 47.9 39.5 41C39.5 35.18 35.1 30.34 28.78 28.9L25.4 28.1C21.8 27.3 19.5 25.2 19.5 22.5C19.5 19.46 22.41 17 26 17C29.63 17 32.65 19.8 33 23.5H40C39.6 16 33.56 10 26 10Z"
          fill="#FFFFFF"
        />

        {/* Vivid Mint Split / Play Chevron (>) */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M30 14L46 28L30 42V35L38 28L30 21V14Z"
          fill="#34D399"
        />
      </g>
    </svg>
  );

  if (variant === "mark") {
    return (
      <span
        className={className}
        style={{ display: "inline-flex", alignItems: "center", ...style }}
        aria-label="SmartSplit"
      >
        {renderBadge()}
      </span>
    );
  }

  return (
    <span
      className={className}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "10px",
        textDecoration: "none",
        userSelect: "none",
        ...style,
      }}
    >
      {renderBadge()}
      <span
        style={{
          fontFamily: "'Bricolage Grotesque', 'Figtree', 'Inter', -apple-system, sans-serif",
          fontWeight: "800",
          fontSize: `${fontSize}px`,
          color: textColor,
          letterSpacing: "-0.025em",
          lineHeight: "1",
        }}
      >
        SmartSplit
      </span>
    </span>
  );
}
