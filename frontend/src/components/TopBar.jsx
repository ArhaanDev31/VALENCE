import React, { useState, useRef, useEffect } from "react";
import {
  Sparkles,
  LogOut,
  ChevronDown,
  Check,
  Search,
} from "lucide-react";
import ValenceLogo from "./ValenceLogo.jsx";

export default function TopBar({
  user,
  onLogout,
  mode,
  onSwitchMode,
  experiments = [],
  selectedExpId,
  onSelectExperiment,
  onOpenViva,
}) {
  const [expMenuOpen, setExpMenuOpen] = useState(false);
  const [expSearch, setExpSearch] = useState("");
  const pickerRef = useRef(null);

  const selectedExp =
    experiments.find((ex) => ex.id === selectedExpId) || experiments[0] || null;

  const filteredExperiments = experiments.filter((ex) => {
    const q = expSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      ex.code?.toLowerCase().includes(q) ||
      ex.title?.toLowerCase().includes(q)
    );
  });

  useEffect(() => {
    if (!expMenuOpen) return;
    const handleOutside = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setExpMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setExpMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [expMenuOpen]);

  const islandBaseStyle = {
    position: "fixed",
    top: "10px",
    height: "48px",
    borderRadius: "16px",
    padding: "0 11px",
    display: "flex",
    alignItems: "center",
    zIndex: 50,
  };

  return (
    <>
      {/* 1. LEFT FLOATING ISLAND: VALENCE Brand + Mode Switcher */}
      <div
        className="apple-glass"
        style={{
          ...islandBaseStyle,
          left: "10px",
          gap: "10px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "7px", flexShrink: 0 }}>
          <div
            style={{
              width: "28px",
              height: "28px",
              borderRadius: "9px",
              background: "var(--accent-soft)",
              border: "1px solid rgba(56, 189, 248, 0.35)",
              display: "grid",
              placeItems: "center",
            }}
          >
            <ValenceLogo size={18} />
          </div>
          <div style={{ lineHeight: 1.1 }}>
            <div style={{ fontSize: "12.5px", fontWeight: 900, letterSpacing: "0.04em" }}>
              VALENCE
            </div>
            <div style={{ fontSize: "9px", color: "var(--text-muted)", fontWeight: 700 }}>
              {user?.division_name || "FE Chemistry"}
            </div>
          </div>
        </div>

        {/* Syllabus / Playground Pill Switcher */}
        <div
          style={{
            display: "flex",
            background: "var(--pill-bg)",
            borderRadius: "10px",
            padding: "2px",
            border: "1px solid var(--glass-border)",
            flexShrink: 0,
          }}
        >
          {[
            { id: "syllabus", label: "Syllabus" },
            { id: "playground", label: "Playground" },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => {
                setExpMenuOpen(false);
                onSwitchMode(m.id);
              }}
              style={{
                border: "none",
                cursor: "pointer",
                padding: "4px 9px",
                borderRadius: "8px",
                fontSize: "10.5px",
                fontWeight: 700,
                background: mode === m.id ? "var(--accent)" : "transparent",
                color: mode === m.id ? "#0f172a" : "var(--text-secondary)",
                transition: "all 0.18s ease",
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* 2. UNIFIED RIGHT FLOATING ISLAND: Viva, Experiment Selector & Logout */}
      <div
        className="apple-glass"
        style={{
          ...islandBaseStyle,
          right: "10px",
          gap: "8px",
          padding: "0 8px 0 10px",
          maxWidth: "calc(100vw - 280px)",
        }}
      >
        {mode === "syllabus" && (
          <button
            onClick={onOpenViva}
            title="Open Viva & Lab Report"
            style={{
              height: "32px",
              padding: "0 11px",
              borderRadius: "11px",
              border: "1px solid rgba(56, 189, 248, 0.35)",
              cursor: "pointer",
              fontSize: "10.5px",
              fontWeight: 800,
              background: "var(--accent-soft)",
              color: "var(--accent)",
              display: "flex",
              alignItems: "center",
              gap: "5px",
              flexShrink: 0,
              transition: "all 0.18s ease",
            }}
          >
            <Sparkles size={12} />
            <span>Viva</span>
          </button>
        )}

        {/* Separate Experiment Selector Button */}
        {mode === "syllabus" && selectedExp && (
          <div ref={pickerRef} style={{ position: "relative", minWidth: 0 }}>
            <button
              type="button"
              onClick={() => {
                setExpSearch("");
                setExpMenuOpen((prev) => !prev);
              }}
              style={{
                height: "32px",
                maxWidth: "clamp(160px, 24vw, 310px)",
                padding: "0 9px",
                borderRadius: "11px",
                background: "var(--pill-bg)",
                border: expMenuOpen
                  ? "1px solid var(--accent)"
                  : "1px solid var(--glass-border)",
                boxShadow: expMenuOpen ? "0 0 0 2px var(--accent-soft)" : "none",
                color: "var(--text-primary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "7px",
                cursor: "pointer",
                transition: "all 0.18s ease",
                minWidth: 0,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "6px", minWidth: 0 }}>
                <span
                  className="tabular-nums"
                  style={{
                    fontSize: "9.5px",
                    fontWeight: 800,
                    padding: "2px 6px",
                    borderRadius: "6px",
                    background: "var(--accent-soft)",
                    color: "var(--accent)",
                    flexShrink: 0,
                    letterSpacing: "0.03em",
                  }}
                >
                  {selectedExp.code}
                </span>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {selectedExp.title}
                </span>
              </div>

              <ChevronDown
                size={14}
                style={{
                  flexShrink: 0,
                  color: "var(--text-muted)",
                  transform: expMenuOpen ? "rotate(180deg)" : "rotate(0deg)",
                  transition: "transform 0.2s ease",
                }}
              />
            </button>

            {/* Custom Styled Dropdown Menu */}
            {expMenuOpen && (
              <div
                className="apple-glass"
                style={{
                  position: "absolute",
                  top: "42px",
                  right: 0,
                  width: "min(380px, 86vw)",
                  borderRadius: "16px",
                  padding: "8px",
                  background: "var(--glass-bg-strong)",
                  border: "1px solid var(--glass-border)",
                  boxShadow: "0 22px 48px rgba(0, 0, 0, 0.52)",
                  zIndex: 70,
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "5px 9px",
                    borderRadius: "10px",
                    background: "var(--pill-bg)",
                    border: "1px solid var(--glass-border)",
                  }}
                >
                  <Search size={12} color="var(--text-muted)" />
                  <input
                    type="text"
                    value={expSearch}
                    onChange={(e) => setExpSearch(e.target.value)}
                    placeholder="Filter experiments (e.g. EXP-05, EDTA, KMnO4)..."
                    autoFocus
                    style={{
                      border: "none",
                      background: "transparent",
                      color: "var(--text-primary)",
                      fontSize: "11px",
                      outline: "none",
                      width: "100%",
                    }}
                  />
                </div>

                <div
                  style={{
                    maxHeight: "310px",
                    overflowY: "auto",
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px",
                    paddingRight: "2px",
                  }}
                >
                  {filteredExperiments.length === 0 ? (
                    <div
                      style={{
                        padding: "12px 8px",
                        textAlign: "center",
                        fontSize: "11px",
                        color: "var(--text-muted)",
                      }}
                    >
                      No matching experiments
                    </div>
                  ) : (
                    filteredExperiments.map((ex) => {
                      const active = ex.id === selectedExpId;
                      return (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() => {
                            onSelectExperiment(ex.id);
                            setExpMenuOpen(false);
                          }}
                          style={{
                            width: "100%",
                            textAlign: "left",
                            padding: "7px 9px",
                            borderRadius: "11px",
                            border: active
                              ? "1px solid rgba(56, 189, 248, 0.48)"
                              : "1px solid transparent",
                            background: active ? "var(--accent-soft)" : "transparent",
                            color: "var(--text-primary)",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "8px",
                            transition: "background 0.15s ease",
                          }}
                          onMouseEnter={(e) => {
                            if (!active) e.currentTarget.style.background = "var(--pill-bg)";
                          }}
                          onMouseLeave={(e) => {
                            if (!active) e.currentTarget.style.background = "transparent";
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "flex-start", gap: "8px", minWidth: 0 }}>
                            <span
                              className="tabular-nums"
                              style={{
                                fontSize: "9.5px",
                                fontWeight: 800,
                                padding: "2px 6px",
                                borderRadius: "6px",
                                background: active ? "var(--accent)" : "var(--pill-bg)",
                                color: active ? "#0f172a" : "var(--accent)",
                                border: active ? "none" : "1px solid var(--glass-border)",
                                flexShrink: 0,
                                marginTop: "1px",
                              }}
                            >
                              {ex.code}
                            </span>
                            <div style={{ minWidth: 0 }}>
                              <div
                                style={{
                                  fontSize: "11px",
                                  fontWeight: active ? 800 : 600,
                                  lineHeight: 1.3,
                                  color: "var(--text-primary)",
                                }}
                              >
                                {ex.title}
                              </div>
                              {ex.reaction_type && (
                                <div
                                  style={{
                                    fontSize: "9px",
                                    color: "var(--text-muted)",
                                    marginTop: "1px",
                                    textTransform: "uppercase",
                                    letterSpacing: "0.04em",
                                  }}
                                >
                                  {ex.reaction_type.replace("_", " ")}
                                </div>
                              )}
                            </div>
                          </div>

                          {active && (
                            <Check size={14} color="var(--accent)" style={{ flexShrink: 0 }} />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Separate Logout Button */}
        <button
          onClick={onLogout}
          title={`Signed in as ${user?.name || user?.prn}`}
          style={{
            height: "32px",
            borderRadius: "11px",
            border: "1px solid var(--glass-border)",
            cursor: "pointer",
            padding: "0 10px",
            fontSize: "10.5px",
            fontWeight: 700,
            background: "var(--pill-bg)",
            color: "var(--text-secondary)",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            flexShrink: 0,
            whiteSpace: "nowrap",
          }}
        >
          <span>{user?.prn || "Exit"}</span>
          <LogOut size={11} />
        </button>
      </div>
    </>
  );
}