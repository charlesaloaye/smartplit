import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import EmptyState from "../components/EmptyState.jsx";
import SearchableSelect from "../components/SearchableSelect.jsx";
import AdminSidebarProfile from "../components/AdminSidebarProfile.jsx";
import { SkeletonTable } from "../components/Skeleton.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { api, requireAdmin } from "../lib/api.js";

/* SmartSplit Admin - Users */
export default class AdminUsersPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      users: [],
      total: 0,
      page: 1,
      lastPage: 1,
      activeTab: "all",
      searchQuery: "",
      loading: true,
    };

    this.fetchUsers = this.fetchUsers.bind(this);
    this.handleTab = this.handleTab.bind(this);
    this.handleExportCsv = this.handleExportCsv.bind(this);
  }

  componentDidMount() {
    const user = requireAdmin();
    if (user) {
      this.fetchUsers();
    }
  }

  async fetchUsers(page = 1, tab = this.state.activeTab, search = this.state.searchQuery) {
    this.setState({ loading: true });
    try {
      const params = { page };
      if (search) params.search = search;
      if (tab === "premium") params.plan = "pro";
      if (tab === "free") params.plan = "free";
      if (tab === "suspended") params.status = "suspended";
      if (tab === "staff") params.role = "owner";

      const res = await api.admin.users(params);
      if (res && res.data) {
        this.setState({
          users: res.data,
          total: res.total || res.data.length,
          page: res.current_page || page,
          lastPage: res.last_page || 1,
          loading: false,
        });
      } else {
        this.setState({ loading: false });
      }
    } catch {
      this.setState({ loading: false });
    }
  }

  handleTab(tab) {
    this.setState({ activeTab: tab, page: 1 });
    this.fetchUsers(1, tab);
  }

  handleExportCsv() {
    const rows = [
      ["ID", "Name", "Email", "Role", "Created At"],
      ...this.state.users.map((u) => [u.id, u.name, u.email, u.role, u.created_at]),
    ];
    const csvContent =
      "data:text/csv;charset=utf-8," + rows.map((e) => e.map((val) => `"${val || ""}"`).join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `smartsplit_users_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  renderVals() {
    return {};
  }

  render() {
    const v = this.renderVals() || {};
    return (
      <>
        <div
          className="ss-app-layout ss-admin-layout"
          style={{
            display: "flex",
            flexWrap: "wrap",
            minHeight: "100vh",
            background: "#F3F4F6",
            color: "#111827",
            fontFamily: "Manrope, system-ui, sans-serif",
            fontSize: "15px",
            lineHeight: "1.5",
          }}
        >
          <AdminSidebar current="users" />
          <div style={{ flex: "999 1 560px", minWidth: "0", display: "flex", flexDirection: "column" }}>
            <header
              className="ss-admin-top"
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "12px",
                padding: "14px 32px",
                background: "#FFFFFF",
                borderBottom: "1px solid #E5E7EB",
              }}
            >
              <label
                htmlFor="adm-search"
                style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)" }}
              >
                {"Search"}
              </label>{" "}
              <div
                style={{
                  flex: "1 1 280px",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  minHeight: "44px",
                  boxSizing: "border-box",
                  padding: "0 14px",
                  borderRadius: "12px",
                  background: "#F3F4F6",
                }}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#6B7280"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7"></circle>
                  <path d="M20 20l-4-4"></path>
                </svg>{" "}
                <input
                  id="adm-search"
                  type="search"
                  placeholder="Search users, emails, job IDs or links"
                  style={{
                    flex: "1",
                    minWidth: "0",
                    border: "0",
                    background: "transparent",
                    color: "#111827",
                    outline: "none",
                    fontSize: "14px",
                  }}
                />
              </div>{" "}
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  fontSize: "12px",
                  fontWeight: "700",
                  padding: "3px 10px",
                  borderRadius: "999px",
                  whiteSpace: "nowrap",
                  background: "#E5F5EA",
                  color: "#15803D",
                }}
              >
                {"Production"}
              </span>{" "}
              <SmartLink
                href="Main.dc.html"
                style={{
                  fontSize: "13px",
                  fontWeight: "700",
                  minHeight: "44px",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                {"View site"}
              </SmartLink>
            </header>{" "}
            <main className="ss-app-main" style={{ flex: "1", boxSizing: "border-box", padding: "28px 32px 56px" }}>
              <div
                style={{ maxWidth: "1240px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "20px" }}
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "flex-end",
                    gap: "16px",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <h1 style={{ margin: "0", fontWeight: "800", fontSize: "30px", letterSpacing: "-0.03em" }}>
                      {"Users"}
                    </h1>
                    <p style={{ margin: "0", color: "#4B5563" }}>{"Everyone with a SmartSplit account."}</p>
                  </div>{" "}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    <button
                      type="button"
                      onClick={this.handleExportCsv}
                      style={{
                        minHeight: "44px",
                        padding: "0 14px",
                        borderRadius: "10px",
                        background: "#FFFFFF",
                        color: "#111827",
                        border: "1px solid #CBD2DC",
                        fontSize: "13px",
                        fontWeight: "700",
                        cursor: "pointer",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {"Export CSV"}
                    </button>
                    <SmartLink
                      href="/admin/settings"
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 14px",
                        borderRadius: "10px",
                        background: "#047857",
                        color: "#FFFFFF",
                        boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                        border: "0",
                        fontSize: "13px",
                        fontWeight: "700",
                        textDecoration: "none",
                        display: "inline-flex",
                        alignItems: "center",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {"Invite staff"}
                    </SmartLink>
                  </div>
                </div>{" "}
                <section
                  style={{
                    background: "#FFFFFF",
                    border: "1px solid #EBEDF1",
                    borderRadius: "20px",
                    boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                    gap: "14px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "12px",
                      padding: "16px 20px 0",
                    }}
                  >
                    <div
                      role="tablist"
                      aria-label="Filter users"
                      style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={this.state.activeTab === "all"}
                        onClick={() => this.handleTab("all")}
                        style={{
                          minHeight: "36px",
                          padding: "0 12px",
                          borderRadius: "8px",
                          border: "0",
                          background: this.state.activeTab === "all" ? "#111827" : "transparent",
                          color: this.state.activeTab === "all" ? "#FFFFFF" : "#4B5563",
                          fontSize: "13px",
                          fontWeight: "700",
                          cursor: "pointer",
                        }}
                      >
                        {"All " + (this.state.total ? `(${this.state.total})` : "")}
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={this.state.activeTab === "premium"}
                        onClick={() => this.handleTab("premium")}
                        style={{
                          minHeight: "36px",
                          padding: "0 12px",
                          borderRadius: "8px",
                          border: "0",
                          background: this.state.activeTab === "premium" ? "#111827" : "transparent",
                          color: this.state.activeTab === "premium" ? "#FFFFFF" : "#4B5563",
                          fontSize: "13px",
                          fontWeight: "700",
                          cursor: "pointer",
                        }}
                      >
                        {"Premium"}
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={this.state.activeTab === "free"}
                        onClick={() => this.handleTab("free")}
                        style={{
                          minHeight: "36px",
                          padding: "0 12px",
                          borderRadius: "8px",
                          border: "0",
                          background: this.state.activeTab === "free" ? "#111827" : "transparent",
                          color: this.state.activeTab === "free" ? "#FFFFFF" : "#4B5563",
                          fontSize: "13px",
                          fontWeight: "700",
                          cursor: "pointer",
                        }}
                      >
                        {"Free"}
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={this.state.activeTab === "suspended"}
                        onClick={() => this.handleTab("suspended")}
                        style={{
                          minHeight: "36px",
                          padding: "0 12px",
                          borderRadius: "8px",
                          border: "0",
                          background: this.state.activeTab === "suspended" ? "#111827" : "transparent",
                          color: this.state.activeTab === "suspended" ? "#FFFFFF" : "#4B5563",
                          fontSize: "13px",
                          fontWeight: "700",
                          cursor: "pointer",
                        }}
                      >
                        {"Suspended"}
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={this.state.activeTab === "staff"}
                        onClick={() => this.handleTab("staff")}
                        style={{
                          minHeight: "36px",
                          padding: "0 12px",
                          borderRadius: "8px",
                          border: "0",
                          background: this.state.activeTab === "staff" ? "#111827" : "transparent",
                          color: this.state.activeTab === "staff" ? "#FFFFFF" : "#4B5563",
                          fontSize: "13px",
                          fontWeight: "700",
                          cursor: "pointer",
                        }}
                      >
                        {"Staff"}
                      </button>
                    </div>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <label
                        htmlFor="u-sort"
                        style={{
                          position: "absolute",
                          width: "1px",
                          height: "1px",
                          overflow: "hidden",
                          clip: "rect(0 0 0 0)",
                        }}
                      >
                        {"Sort users"}
                      </label>
                      <SearchableSelect
                        id="u-sort"
                        defaultValue="Newest first"
                        options={[
                          { value: "Newest first", label: "Newest first" },
                          { value: "Most jobs", label: "Most jobs" },
                          { value: "Highest usage", label: "Highest usage" },
                        ]}
                        style={{
                          minHeight: "36px",
                          width: "160px",
                          fontSize: "13px",
                        }}
                      />
                    </div>
                  </div>{" "}
                  {this.state.loading ? (
                    <div style={{ padding: "24px 20px" }}>
                      <SkeletonTable rows={6} cols={6} />
                    </div>
                  ) : v.users && v.users.length === 0 ? (
                    <div style={{ padding: "36px 20px" }}>
                      <EmptyState
                        type="users"
                        title="No users found"
                        description="No users matched your search query or filter selection."
                      />
                    </div>
                  ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", minWidth: "860px", borderCollapse: "collapse", fontSize: "14px" }}>
                      <thead>
                        <tr
                          style={{
                            color: "#6B7280",
                            fontSize: "12px",
                            textTransform: "uppercase",
                            letterSpacing: "0.06em",
                          }}
                        >
                          <th scope="col" style={{ textAlign: "left", padding: "12px 20px", fontWeight: "700" }}>
                            {"User"}
                          </th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                            {"Plan"}
                          </th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                            {"Joined"}
                          </th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                            {"Jobs"}
                          </th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                            {"Usage"}
                          </th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                            {"Status"}
                          </th>
                          <th scope="col" style={{ textAlign: "right", padding: "12px 20px", fontWeight: "700" }}></th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                          <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                            <SmartLink
                              href="AdminUserDetail.dc.html"
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "12px",
                                color: "#111827",
                                textDecoration: "none",
                              }}
                            >
                              <span
                                aria-hidden="true"
                                style={{
                                  flex: "0 0 auto",
                                  width: "36px",
                                  height: "36px",
                                  borderRadius: "18px",
                                  background: "#E7F6EE",
                                  color: "#065F46",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontWeight: "800",
                                  fontSize: "13px",
                                }}
                              >
                                {"AO"}
                              </span>
                              <span>
                                <span style={{ display: "block", fontWeight: "700" }}>{"Adaeze Obi"}</span>
                                <span style={{ display: "block", fontSize: "12px", color: "#4B5563" }}>
                                  {"adaeze@example.com"}
                                </span>
                              </span>
                            </SmartLink>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#E7F6EE",
                                color: "#065F46",
                              }}
                            >
                              {"Premium"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"Jan 2026"}</td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{"1,284"}</span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <div style={{ width: "120px", display: "flex", flexDirection: "column", gap: "4px" }}>
                              <span style={{ fontSize: "12px", color: "#4B5563" }}>{"72% of quota"}</span>
                              <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                                <div
                                  style={{ width: "72%", height: "6px", borderRadius: "3px", background: "#047857" }}
                                ></div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#E5F5EA",
                                color: "#15803D",
                              }}
                            >
                              {"Active"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                            <SmartLink href="AdminUserDetail.dc.html" style={{ fontWeight: "700", fontSize: "13px" }}>
                              {"View"}
                            </SmartLink>
                          </td>
                        </tr>
                        <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                          <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                            <SmartLink
                              href="AdminUserDetail.dc.html"
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "12px",
                                color: "#111827",
                                textDecoration: "none",
                              }}
                            >
                              <span
                                aria-hidden="true"
                                style={{
                                  flex: "0 0 auto",
                                  width: "36px",
                                  height: "36px",
                                  borderRadius: "18px",
                                  background: "#E7F6EE",
                                  color: "#065F46",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontWeight: "800",
                                  fontSize: "13px",
                                }}
                              >
                                {"TF"}
                              </span>
                              <span>
                                <span style={{ display: "block", fontWeight: "700" }}>{"Tunde Fashola"}</span>
                                <span style={{ display: "block", fontSize: "12px", color: "#4B5563" }}>
                                  {"tunde.f@example.com"}
                                </span>
                              </span>
                            </SmartLink>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#EEF0F4",
                                color: "#374151",
                              }}
                            >
                              {"Free"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"Oct 2026"}</td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{"38"}</span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <div style={{ width: "120px", display: "flex", flexDirection: "column", gap: "4px" }}>
                              <span style={{ fontSize: "12px", color: "#4B5563" }}>{"95% of quota"}</span>
                              <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                                <div
                                  style={{ width: "95%", height: "6px", borderRadius: "3px", background: "#D97706" }}
                                ></div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#E5F5EA",
                                color: "#15803D",
                              }}
                            >
                              {"Active"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                            <SmartLink href="AdminUserDetail.dc.html" style={{ fontWeight: "700", fontSize: "13px" }}>
                              {"View"}
                            </SmartLink>
                          </td>
                        </tr>
                        <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                          <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                            <SmartLink
                              href="AdminUserDetail.dc.html"
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "12px",
                                color: "#111827",
                                textDecoration: "none",
                              }}
                            >
                              <span
                                aria-hidden="true"
                                style={{
                                  flex: "0 0 auto",
                                  width: "36px",
                                  height: "36px",
                                  borderRadius: "18px",
                                  background: "#E7F6EE",
                                  color: "#065F46",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontWeight: "800",
                                  fontSize: "13px",
                                }}
                              >
                                {"GC"}
                              </span>
                              <span>
                                <span style={{ display: "block", fontWeight: "700" }}>{"Grace Chapel Lagos"}</span>
                                <span style={{ display: "block", fontSize: "12px", color: "#4B5563" }}>
                                  {"media@example.org"}
                                </span>
                              </span>
                            </SmartLink>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#E7F6EE",
                                color: "#065F46",
                              }}
                            >
                              {"Premium"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"Mar 2026"}</td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{"2,910"}</span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <div style={{ width: "120px", display: "flex", flexDirection: "column", gap: "4px" }}>
                              <span style={{ fontSize: "12px", color: "#4B5563" }}>{"54% of quota"}</span>
                              <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                                <div
                                  style={{ width: "54%", height: "6px", borderRadius: "3px", background: "#047857" }}
                                ></div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#E5F5EA",
                                color: "#15803D",
                              }}
                            >
                              {"Active"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                            <SmartLink href="AdminUserDetail.dc.html" style={{ fontWeight: "700", fontSize: "13px" }}>
                              {"View"}
                            </SmartLink>
                          </td>
                        </tr>
                        <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                          <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                            <SmartLink
                              href="AdminUserDetail.dc.html"
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "12px",
                                color: "#111827",
                                textDecoration: "none",
                              }}
                            >
                              <span
                                aria-hidden="true"
                                style={{
                                  flex: "0 0 auto",
                                  width: "36px",
                                  height: "36px",
                                  borderRadius: "18px",
                                  background: "#E7F6EE",
                                  color: "#065F46",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontWeight: "800",
                                  fontSize: "13px",
                                }}
                              >
                                {"MK"}
                              </span>
                              <span>
                                <span style={{ display: "block", fontWeight: "700" }}>{"Musa Kabiru"}</span>
                                <span style={{ display: "block", fontSize: "12px", color: "#4B5563" }}>
                                  {"musa.k@example.com"}
                                </span>
                              </span>
                            </SmartLink>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#EEF0F4",
                                color: "#374151",
                              }}
                            >
                              {"Free"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"Sep 2026"}</td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{"12"}</span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <div style={{ width: "120px", display: "flex", flexDirection: "column", gap: "4px" }}>
                              <span style={{ fontSize: "12px", color: "#4B5563" }}>{"20% of quota"}</span>
                              <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                                <div
                                  style={{ width: "20%", height: "6px", borderRadius: "3px", background: "#047857" }}
                                ></div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#FDE8E6",
                                color: "#B42318",
                              }}
                            >
                              {"Suspended"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                            <SmartLink href="AdminUserDetail.dc.html" style={{ fontWeight: "700", fontSize: "13px" }}>
                              {"View"}
                            </SmartLink>
                          </td>
                        </tr>
                        <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                          <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                            <SmartLink
                              href="AdminUserDetail.dc.html"
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "12px",
                                color: "#111827",
                                textDecoration: "none",
                              }}
                            >
                              <span
                                aria-hidden="true"
                                style={{
                                  flex: "0 0 auto",
                                  width: "36px",
                                  height: "36px",
                                  borderRadius: "18px",
                                  background: "#E7F6EE",
                                  color: "#065F46",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontWeight: "800",
                                  fontSize: "13px",
                                }}
                              >
                                {"EN"}
                              </span>
                              <span>
                                <span style={{ display: "block", fontWeight: "700" }}>{"Esther Nwosu"}</span>
                                <span style={{ display: "block", fontSize: "12px", color: "#4B5563" }}>
                                  {"esther.n@example.com"}
                                </span>
                              </span>
                            </SmartLink>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#E7F6EE",
                                color: "#065F46",
                              }}
                            >
                              {"Premium"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"Jun 2026"}</td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{"644"}</span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <div style={{ width: "120px", display: "flex", flexDirection: "column", gap: "4px" }}>
                              <span style={{ fontSize: "12px", color: "#4B5563" }}>{"31% of quota"}</span>
                              <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                                <div
                                  style={{ width: "31%", height: "6px", borderRadius: "3px", background: "#047857" }}
                                ></div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#FDEEDC",
                                color: "#9A4A0B",
                              }}
                            >
                              {"Past due"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                            <SmartLink href="AdminUserDetail.dc.html" style={{ fontWeight: "700", fontSize: "13px" }}>
                              {"View"}
                            </SmartLink>
                          </td>
                        </tr>
                        <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                          <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                            <SmartLink
                              href="AdminUserDetail.dc.html"
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "12px",
                                color: "#111827",
                                textDecoration: "none",
                              }}
                            >
                              <span
                                aria-hidden="true"
                                style={{
                                  flex: "0 0 auto",
                                  width: "36px",
                                  height: "36px",
                                  borderRadius: "18px",
                                  background: "#E7F6EE",
                                  color: "#065F46",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontWeight: "800",
                                  fontSize: "13px",
                                }}
                              >
                                {"DA"}
                              </span>
                              <span>
                                <span style={{ display: "block", fontWeight: "700" }}>{"David Adeyemi"}</span>
                                <span style={{ display: "block", fontSize: "12px", color: "#4B5563" }}>
                                  {"david.a@example.com"}
                                </span>
                              </span>
                            </SmartLink>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#EEF0F4",
                                color: "#374151",
                              }}
                            >
                              {"Free"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"Oct 2026"}</td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{"4"}</span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <div style={{ width: "120px", display: "flex", flexDirection: "column", gap: "4px" }}>
                              <span style={{ fontSize: "12px", color: "#4B5563" }}>{"8% of quota"}</span>
                              <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                                <div
                                  style={{ width: "8%", height: "6px", borderRadius: "3px", background: "#047857" }}
                                ></div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#EEF0F4",
                                color: "#374151",
                              }}
                            >
                              {"Unverified"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                            <SmartLink href="AdminUserDetail.dc.html" style={{ fontWeight: "700", fontSize: "13px" }}>
                              {"View"}
                            </SmartLink>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  )}{" "}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "0 20px 18px",
                      fontSize: "13px",
                      color: "#4B5563",
                    }}
                  >
                    <span>{`Page ${this.state.page} of ${this.state.lastPage} · ${this.state.total} users`}</span>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        disabled={this.state.page <= 1}
                        onClick={() => this.state.page > 1 && this.fetchUsers(this.state.page - 1)}
                        style={{
                          minHeight: "36px",
                          padding: "0 14px",
                          borderRadius: "10px",
                          background: "#FFFFFF",
                          color: this.state.page <= 1 ? "#9CA3AF" : "#111827",
                          border: "1px solid #CBD2DC",
                          fontSize: "13px",
                          fontWeight: "700",
                          cursor: this.state.page <= 1 ? "not-allowed" : "pointer",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {"Previous"}
                      </button>
                      <button
                        type="button"
                        disabled={this.state.page >= this.state.lastPage}
                        onClick={() => this.state.page < this.state.lastPage && this.fetchUsers(this.state.page + 1)}
                        style={{
                          minHeight: "36px",
                          padding: "0 14px",
                          borderRadius: "10px",
                          background: "#FFFFFF",
                          color: this.state.page >= this.state.lastPage ? "#9CA3AF" : "#111827",
                          border: "1px solid #CBD2DC",
                          fontSize: "13px",
                          fontWeight: "700",
                          cursor: this.state.page >= this.state.lastPage ? "not-allowed" : "pointer",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {"Next"}
                      </button>
                    </div>
                  </div>
                </section>
              </div>
            </main>
          </div>
        </div>
      </>
    );
  }
}
