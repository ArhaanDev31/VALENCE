import React, { useState } from "react";
import { ShieldCheck, GraduationCap, ArrowRight } from "lucide-react";
import ValenceLogo from "./ValenceLogo.jsx";

// Validates PRN format (e.g., 126B1I004)
const PRN_REGEX = /^\d{3}[A-Z]\d[A-Z]\d{3}$/;

export default function LoginModal({ onLogin, loading, error }) {
  const [tab, setTab] = useState("student"); // "student" | "faculty"
  const [facultyName, setFacultyName] = useState("");
  const [prn, setPrn] = useState("");
  const [passcode, setPasscode] = useState("PCCOE2026");
  const [validationError, setValidationError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (tab === "faculty") {
      setValidationError("");
      onLogin({
        prn: "FACULTY",
        studentName: facultyName || "Chemistry Faculty",
        facultyPasscode: passcode,
      });
    } else {
      const formattedPrn = prn.trim().toUpperCase();
      if (!PRN_REGEX.test(formattedPrn)) {
        setValidationError("Invalid PRN format. Please enter a valid college PRN.");
        return;
      }
      setValidationError("");
      onLogin({ prn: formattedPrn, studentName: "" });
    }
  };

  const displayError = validationError || error;

  return (
    <div
      className="studio-viewport"
      style={{
        display: "grid",
        placeItems: "center",
        padding: "16px",
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="apple-glass"
        style={{
          width: "min(440px, 94vw)",
          padding: "28px",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: "42px",
              height: "42px",
              borderRadius: "14px",
              background: "var(--accent-soft)",
              color: "var(--accent)",
              display: "grid",
              placeItems: "center",
            }}
          >
            <ValenceLogo size={30} />
          </div>
          <div>
            <div style={{ fontWeight: 800, letterSpacing: "0.14em", fontSize: "15px" }}>
              VALENCE
            </div>
            <div style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
              Virtual Chemistry Lab
            </div>
          </div>
        </div>

        {/* Role Selector */}
        <div style={{ display: "flex", background: "var(--pill-bg)", borderRadius: "12px", padding: "4px" }}>
          <button
            type="button"
            onClick={() => {
              setTab("student");
              setValidationError("");
            }}
            style={{
              flex: 1,
              border: "none",
              cursor: "pointer",
              padding: "8px",
              borderRadius: "9px",
              fontSize: "12px",
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              background: tab === "student" ? "var(--accent)" : "transparent",
              color: tab === "student" ? "#0f172a" : "var(--text-secondary)",
            }}
          >
            <GraduationCap size={15} />
            <span>Student PRN Login</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("faculty");
              setValidationError("");
            }}
            style={{
              flex: 1,
              border: "none",
              cursor: "pointer",
              padding: "8px",
              borderRadius: "9px",
              fontSize: "12px",
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              background: tab === "faculty" ? "var(--accent)" : "transparent",
              color: tab === "faculty" ? "#0f172a" : "var(--text-secondary)",
            }}
          >
            <ShieldCheck size={15} />
            <span>Faculty Clearance</span>
          </button>
        </div>

        {/* Student PRN Input OR Faculty Name + Passcode */}
        {tab === "student" ? (
          <div>
            <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", marginBottom: "5px" }}>
              COLLEGE PRN NUMBER
            </label>
            <input
              value={prn}
              onChange={(e) => {
                setPrn(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 9));
                if (validationError) setValidationError("");
              }}
              required
              placeholder="Enter PRN"
              autoComplete="off"
              className="tabular-nums"
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "12px",
                border: displayError
                  ? "1px solid rgba(239, 68, 68, 0.65)"
                  : "1px solid var(--glass-border)",
                background: "var(--pill-bg)",
                color: "var(--text-primary)",
                fontSize: "14px",
                fontWeight: 700,
                letterSpacing: "0.06em",
                outline: "none",
              }}
            />
          </div>
        ) : (
          <>
            <div>
              <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", marginBottom: "5px" }}>
                FACULTY NAME
              </label>
              <input
                value={facultyName}
                onChange={(e) => setFacultyName(e.target.value)}
                required
                placeholder="Enter your name"
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "12px",
                  border: "1px solid var(--glass-border)",
                  background: "var(--pill-bg)",
                  color: "var(--text-primary)",
                  fontSize: "13px",
                  outline: "none",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", marginBottom: "5px" }}>
                FACULTY CLEARANCE PASSCODE
              </label>
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                required
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "12px",
                  border: "1px solid var(--glass-border)",
                  background: "var(--pill-bg)",
                  color: "var(--text-primary)",
                  fontSize: "13px",
                  outline: "none",
                }}
              />
              <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "5px" }}>
                Unlocks Division Syllabus Editor, Manual Photo Uploads &amp; PRISM Lecture Recorder.
              </div>
            </div>
          </>
        )}

        {displayError && (
          <div
            style={{
              fontSize: "12px",
              color: "#f87171",
              background: "rgba(239,68,68,0.14)",
              padding: "8px 12px",
              borderRadius: "10px",
            }}
          >
            {displayError}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            border: "none",
            cursor: "pointer",
            padding: "12px",
            borderRadius: "14px",
            background: "var(--accent)",
            color: "#0f172a",
            fontWeight: 800,
            fontSize: "13px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
          }}
        >
          <span>{loading ? "Authenticating..." : "Enter VALENCE Workbench"}</span>
          <ArrowRight size={16} />
        </button>
      </form>
    </div>
  );
}