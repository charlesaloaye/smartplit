import React from "react";

export function Skeleton({
  width = "100%",
  height = "16px",
  borderRadius = "6px",
  dark = false,
  style = {},
  className = "",
  ...rest
}) {
  return (
    <div
      aria-hidden="true"
      className={`${dark ? "ss-skeleton-dark" : "ss-skeleton"} ${className}`.trim()}
      style={{
        width,
        height,
        borderRadius,
        display: "inline-block",
        flexShrink: 0,
        ...style,
      }}
      {...rest}
    />
  );
}

export function SkeletonText({
  lines = 2,
  lineHeight = "14px",
  gap = "8px",
  dark = false,
  widths = ["100%", "70%", "85%", "50%"],
  style = {},
}) {
  return (
    <div
      aria-hidden="true"
      style={{ display: "flex", flexDirection: "column", gap, width: "100%", ...style }}
    >
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          height={lineHeight}
          width={widths[i % widths.length]}
          dark={dark}
        />
      ))}
    </div>
  );
}

export function SkeletonStat({ dark = false, style = {} }) {
  return (
    <div
      aria-hidden="true"
      style={{
        background: dark ? "#111827" : "#FFFFFF",
        border: dark ? "1px solid #1F2937" : "1px solid #EBEDF1",
        borderRadius: "20px",
        padding: "18px",
        display: "flex",
        flexDirection: "column",
        gap: "10px",
        boxShadow: "0 1px 2px rgba(16,24,40,0.04)",
        ...style,
      }}
    >
      <Skeleton width="45%" height="13px" dark={dark} />
      <Skeleton width="65%" height="28px" borderRadius="8px" dark={dark} />
      <Skeleton width="100%" height="6px" borderRadius="3px" dark={dark} />
    </div>
  );
}

export function SkeletonTable({ rows = 4, cols = 5, dark = false, style = {} }) {
  return (
    <div
      aria-hidden="true"
      style={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        ...style,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          gap: "16px",
          padding: "14px 20px",
          background: dark ? "#111827" : "#F8FAFC",
          borderBottom: dark ? "1px solid #1F2937" : "1px solid #ECEEF2",
        }}
      >
        {Array.from({ length: cols }).map((_, j) => (
          <Skeleton
            key={j}
            width={j === 0 ? "35%" : `${Math.floor(65 / (cols - 1))}%`}
            height="14px"
            dark={dark}
          />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            padding: "18px 20px",
            borderBottom: dark ? "1px solid #1F2937" : "1px solid #ECEEF2",
          }}
        >
          {Array.from({ length: cols }).map((_, j) => (
            <div
              key={j}
              style={{
                width: j === 0 ? "35%" : `${Math.floor(65 / (cols - 1))}%`,
                display: "flex",
                flexDirection: "column",
                gap: "6px",
              }}
            >
              <Skeleton
                width={j === 0 ? "80%" : "60%"}
                height="15px"
                dark={dark}
              />
              {j === 0 && <Skeleton width="50%" height="11px" dark={dark} />}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkeletonList({ count = 4, dark = false, style = {} }) {
  return (
    <div
      aria-hidden="true"
      style={{ display: "flex", flexDirection: "column", width: "100%", ...style }}
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            padding: "16px 20px",
            borderTop: i > 0 ? (dark ? "1px solid #1F2937" : "1px solid #F0F2F4") : "none",
          }}
        >
          <Skeleton width="44px" height="44px" borderRadius="12px" dark={dark} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "6px" }}>
            <Skeleton width="40%" height="15px" dark={dark} />
            <Skeleton width="25%" height="12px" dark={dark} />
          </div>
          <Skeleton width="75px" height="32px" borderRadius="8px" dark={dark} />
        </div>
      ))}
    </div>
  );
}

export function SkeletonRow({ dark = false, style = {} }) {
  return (
    <div
      aria-hidden="true"
      style={{
        display: "flex",
        alignItems: "center",
        gap: "14px",
        padding: "16px 20px",
        ...style,
      }}
    >
      <Skeleton width="44px" height="44px" borderRadius="12px" dark={dark} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "6px" }}>
        <Skeleton width="40%" height="15px" dark={dark} />
        <Skeleton width="25%" height="12px" dark={dark} />
      </div>
      <Skeleton width="75px" height="32px" borderRadius="8px" dark={dark} />
    </div>
  );
}

export function SkeletonCard({ height = "220px", dark = false, style = {} }) {
  return (
    <div
      aria-hidden="true"
      style={{
        background: dark ? "#111827" : "#FFFFFF",
        border: dark ? "1px solid #1F2937" : "1px solid #EBEDF1",
        borderRadius: "18px",
        padding: "16px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        boxShadow: "0 1px 2px rgba(16,24,40,0.04)",
        ...style,
      }}
    >
      <Skeleton width="100%" height={height} borderRadius="12px" dark={dark} />
      <Skeleton width="70%" height="16px" dark={dark} />
      <Skeleton width="40%" height="12px" dark={dark} />
    </div>
  );
}

export default Skeleton;
