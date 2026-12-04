import React from "react";
import { api, getUser } from "../lib/api.js";

export default function AdminSidebarProfile() {
  const [user, setUser] = React.useState(getUser());

  React.useEffect(() => {
    const unsub = api.auth.subscribe(({ user: updatedUser }) => {
      setUser(updatedUser);
    });
    return unsub;
  }, []);

  const handleSignOut = async (e) => {
    e.preventDefault();
    try {
      await api.auth.logout();
    } finally {
      window.location.href = "/admin/signin";
    }
  };

  const name = user?.name || "Administrator";
  const role = user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : "Staff";
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "AD";

  return (
    <div
      style={{
        marginTop: "auto",
        display: "flex",
        alignItems: "center",
        gap: "10px",
        padding: "12px",
        borderRadius: "12px",
        background: "#1F2937",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          flex: "0 0 auto",
          width: "36px",
          height: "36px",
          borderRadius: "18px",
          background: "#34D399",
          color: "#0F1A15",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontWeight: "800",
          fontSize: "13px",
        }}
      >
        {initials}
      </span>{" "}
      <div style={{ flex: "1", minWidth: "0" }}>
        <p style={{ margin: "0", color: "#FFFFFF", fontWeight: "700", fontSize: "14px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {name}
        </p>
        <p style={{ margin: "0", color: "#9CA3AF", fontSize: "12px" }}>
          {`${role} · 2-step on`}
        </p>
      </div>{" "}
      <button
        type="button"
        onClick={handleSignOut}
        aria-label="Sign out"
        title="Sign out of admin"
        style={{
          width: "36px",
          height: "36px",
          borderRadius: "10px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#9CA3AF",
          background: "transparent",
          border: "0",
          cursor: "pointer",
        }}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"></path>
        </svg>
      </button>
    </div>
  );
}
