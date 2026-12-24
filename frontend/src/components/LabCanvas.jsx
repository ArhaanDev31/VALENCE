import React, { useState, useRef, useEffect } from "react";
import {
  Droplets,
  Play,
  Square,
  RefreshCw,
  BookmarkCheck,
  AlertTriangle,
  Flame,
  RotateCcw,
  Activity,
  Check,
  Maximize2,
  Minimize2,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import ColorimetryBench from "./ColorimetryBench.jsx";
import GlassVessel from "./GlassVessel.jsx";
import ReagentBottle from "./ReagentBottle.jsx";
import {
  computePhEquivalence,
  computeCondEquivalence,
  computePotentiometryEquivalence,
} from "./StudioView.jsx";

function buildMonotoneSplinePath(svgPts) {
  const n = svgPts.length;
  if (n === 0) return "";
  if (n === 1) return `M ${svgPts[0].x.toFixed(1)} ${svgPts[0].y.toFixed(1)}`;
  if (n === 2) {
    return `M ${svgPts[0].x.toFixed(1)} ${svgPts[0].y.toFixed(1)} L ${svgPts[1].x.toFixed(1)} ${svgPts[1].y.toFixed(1)}`;
  }

  const d = [];
  for (let i = 0; i < n - 1; i++) {
    const dx = svgPts[i + 1].x - svgPts[i].x;
    d.push(Math.abs(dx) < 1e-6 ? 0 : (svgPts[i + 1].y - svgPts[i].y) / dx);
  }

  const m = new Array(n).fill(0);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) {
      m[i] = 0;
    } else {
      m[i] = (d[i - 1] + d[i]) / 2;
    }
  }

  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(d[i]) < 1e-6) {
      m[i] = 0;
      m[i + 1] = 0;
    } else {
      const alpha = m[i] / d[i];
      const beta = m[i + 1] / d[i];
      const tau = Math.hypot(alpha, beta);
      if (tau > 3) {
        m[i] = (3 / tau) * alpha * d[i];
        m[i + 1] = (3 / tau) * beta * d[i];
      }
    }
  }

  let path = `M ${svgPts[0].x.toFixed(1)} ${svgPts[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const dx = (svgPts[i + 1].x - svgPts[i].x) / 3;
    const cp1x = svgPts[i].x + dx;
    const cp1y = svgPts[i].y + m[i] * dx;
    const cp2x = svgPts[i + 1].x - dx;
    const cp2y = svgPts[i + 1].y - m[i + 1] * dx;
    path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${svgPts[i + 1].x.toFixed(1)} ${svgPts[i + 1].y.toFixed(1)}`;
  }
  return path;
}

function PhLiveGraphWindow({ observations, currentVol, displayedPh, hasSolution, probeDipped, unswirled }) {
  const [maximized, setMaximized] = useState(false);
  const [closingModal, setClosingModal] = useState(false);

  const handleOpenMax = () => {
    setClosingModal(false);
    setMaximized(true);
  };

  const handleCloseMax = () => {
    if (!maximized || closingModal) return;
    setClosingModal(true);
    setTimeout(() => {
      setMaximized(false);
      setClosingModal(false);
    }, 240);
  };

  useEffect(() => {
    if (!maximized) return;
    const onKey = (e) => {
      if (e.key === "Escape") handleCloseMax();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [maximized, closingModal]);

  const loggedPoints = (observations || [])
    .filter((o) => typeof o === "object" && typeof o.vol === "number" && typeof o.ph === "number")
    .sort((a, b) => a.vol - b.vol);

  const eqInfo = computePhEquivalence(loggedPoints);
  const rawMaxVol = Math.max(45, ...loggedPoints.map((p) => p.vol), currentVol || 0);

  const majorStepX = 3;
  const numCols = Math.ceil(rawMaxVol / majorStepX);
  const effectiveMaxVol = numCols * majorStepX;
  const numRows = 14;
  const cellPx = 28;

  const padL = 46;
  const padR = 22;
  const padT = 20;
  const padB = 42;
  const plotW = numCols * cellPx;
  const plotH = numRows * cellPx;
  const vbW = padL + plotW + padR;
  const vbH = padT + plotH + padB;

  const toMaxX = (v) => padL + (v / effectiveMaxVol) * plotW;
  const toMaxY = (ph) => padT + plotH - (Math.max(0, Math.min(14, ph)) / 14) * plotH;

  const minorXTicks = [];
  for (let i = 0; i <= numCols * 2; i++) minorXTicks.push(i * 1.5);
  const majorXTicks = [];
  for (let i = 0; i <= numCols; i++) majorXTicks.push(i * majorStepX);

  const minorYTicks = [];
  for (let i = 0; i <= numRows * 2; i++) minorYTicks.push(i * 0.5);
  const majorYTicks = [];
  for (let i = 0; i <= numRows; i++) majorYTicks.push(i);

  const mappedPts = loggedPoints.map((p) => ({ ...p, x: toMaxX(p.vol), y: toMaxY(p.ph) }));
  const smoothPath = buildMonotoneSplinePath(mappedPts);

  const toMiniX = (v) => 28 + (v / rawMaxVol) * 164;
  const toMiniY = (ph) => 152 - (Math.max(0, Math.min(14, ph)) / 14) * 130;
  const miniXTicks =
    rawMaxVol === 45
      ? [0, 15, 30, 45]
      : [0, Math.round(rawMaxVol / 3), Math.round((2 * rawMaxVol) / 3), Math.round(rawMaxVol)];
  const miniPts = loggedPoints.map((p) => ({ x: toMiniX(p.vol), y: toMiniY(p.ph) }));
  const miniSmoothPath = buildMonotoneSplinePath(miniPts);

  const isMobile = typeof window !== "undefined" && window.innerWidth < 900;

  return (
    <>
      <style>{`
        @keyframes valenceGraphBackdropIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes valenceGraphBackdropOut {
          from { opacity: 1; }
          to { opacity: 0; }
        }
        @keyframes valenceGraphBoxMaximize {
          0% {
            opacity: 0.25;
            transform: translate(115px, -95px) scale(0.36);
          }
          100% {
            opacity: 1;
            transform: translate(0px, 0px) scale(1);
          }
        }
        @keyframes valenceGraphBoxMinimize {
          0% {
            opacity: 1;
            transform: translate(0px, 0px) scale(1);
          }
          100% {
            opacity: 0;
            transform: translate(115px, -95px) scale(0.36);
          }
        }
      `}</style>

      {/* Minimized Corner Square Graph Widget */}
      <div
        className="apple-glass"
        style={{
          position: "fixed",
          top: "68px",
          right: "calc(clamp(248px, 21.5vw, 298px) + 18px)",
          width: "216px",
          height: "216px",
          borderRadius: "18px",
          padding: "9px 11px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          zIndex: 31,
          boxShadow: "0 12px 32px rgba(0, 0, 0, 0.28)",
          opacity: maximized && !closingModal ? 0.15 : 1,
          transform: maximized && !closingModal ? "scale(0.94)" : "scale(1)",
          transition: "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "4px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
            <Activity size={12} color="var(--accent)" />
            <span style={{ fontSize: "10.5px", fontWeight: 800, color: "var(--text-primary)" }}>
              pH vs. NaOH
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            <span
              className="tabular-nums"
              style={{
                fontSize: "9px",
                fontWeight: 700,
                padding: "2px 6px",
                borderRadius: "999px",
                background: "var(--accent-soft)",
                color: "var(--accent)",
              }}
            >
              {loggedPoints.length} pts
            </span>
            <button
              onClick={handleOpenMax}
              title="Maximize graph paper view"
              style={{
                border: "1px solid var(--glass-border)",
                background: "var(--pill-bg)",
                color: "var(--text-primary)",
                width: "22px",
                height: "22px",
                borderRadius: "7px",
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
              }}
            >
              <Maximize2 size={11} />
            </button>
          </div>
        </div>

        <svg width="100%" height="162" viewBox="0 0 202 168" style={{ overflow: "visible" }}>
          {[0, 7, 14].map((phTick) => {
            const y = toMiniY(phTick);
            return (
              <g key={phTick}>
                <line
                  x1="28"
                  y1={y}
                  x2="192"
                  y2={y}
                  stroke="var(--glass-border)"
                  strokeWidth="1"
                  strokeDasharray={phTick === 7 ? "3 3" : undefined}
                />
                <text x="23" y={y + 3} textAnchor="end" fontSize="8" fill="var(--text-muted)" fontWeight="700">
                  {phTick}
                </text>
              </g>
            );
          })}

          <line x1="28" y1="22" x2="28" y2="152" stroke="rgba(148, 163, 184, 0.55)" strokeWidth="1.2" />
          <line x1="28" y1="152" x2="192" y2="152" stroke="rgba(148, 163, 184, 0.55)" strokeWidth="1.2" />

          {miniXTicks.map((vTick, i) => (
            <text
              key={i}
              x={toMiniX(vTick)}
              y="163"
              textAnchor="middle"
              fontSize="8"
              fill="var(--text-muted)"
              fontWeight="700"
            >
              {vTick}
            </text>
          ))}

          {eqInfo && (
            <g>
              <line
                x1={toMiniX(eqInfo.vEq)}
                y1="22"
                x2={toMiniX(eqInfo.vEq)}
                y2="152"
                stroke="#22c55e"
                strokeWidth="1.4"
                strokeDasharray="3 2"
              />
              <text
                x={Math.min(176, Math.max(44, toMiniX(eqInfo.vEq)))}
                y="17"
                textAnchor="middle"
                fontSize="8"
                fill="#22c55e"
                fontWeight="800"
              >
                Veq {eqInfo.vEq}mL
              </text>
            </g>
          )}

          {miniPts.length >= 2 && (
            <path
              d={miniSmoothPath}
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {miniPts.map((pt, idx) => (
            <circle
              key={idx}
              cx={pt.x}
              cy={pt.y}
              r="3.2"
              fill="#38bdf8"
              stroke="#0f172a"
              strokeWidth="1.1"
            />
          ))}

          {hasSolution && probeDipped && displayedPh !== null && displayedPh !== undefined && (
            <circle
              cx={toMiniX(currentVol)}
              cy={toMiniY(Number(displayedPh))}
              r="4.2"
              fill="none"
              stroke={unswirled ? "#ef4444" : "#fbbf24"}
              strokeWidth="1.4"
            />
          )}
        </svg>

        <div
          className="tabular-nums"
          style={{
            fontSize: "9.5px",
            fontWeight: 700,
            color: eqInfo ? "#22c55e" : "var(--text-muted)",
            textAlign: "center",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {eqInfo
            ? `Veq: ${eqInfo.vEq.toFixed(1)} mL • ${eqInfo.normality.toFixed(4)} N`
            : loggedPoints.length === 0
            ? "Dip probe & 'Log mL'"
            : "Maximize for graph paper"}
        </div>
      </div>

      {/* Full-Screen Darkened Backdrop + Animated Maximized Graph Paper Overlay */}
      {maximized && (
        <div
          onClick={handleCloseMax}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(2, 6, 23, 0.82)",
            backdropFilter: "blur(4px)",
            zIndex: 60,
            animation: closingModal
              ? "valenceGraphBackdropOut 0.24s ease forwards"
              : "valenceGraphBackdropIn 0.26s ease forwards",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="apple-glass"
            style={{
              position: "fixed",
              top: "64px",
              bottom: "58px",
              left: isMobile ? "10px" : "calc(clamp(220px, 19.5vw, 268px) + 16px)",
              right: isMobile ? "10px" : "calc(clamp(248px, 21.5vw, 298px) + 16px)",
              borderRadius: "18px",
              padding: "10px 14px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              border: "1px solid rgba(56, 189, 248, 0.42)",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.72)",
              transformOrigin: "top right",
              animation: closingModal
                ? "valenceGraphBoxMinimize 0.24s cubic-bezier(0.4, 0, 0.2, 1) forwards"
                : "valenceGraphBoxMaximize 0.32s cubic-bezier(0.22, 1, 0.36, 1) forwards",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
                flexWrap: "wrap",
                flexShrink: 0,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                <Activity size={14} color="var(--accent)" />
                <span style={{ fontSize: "12.5px", fontWeight: 800, color: "var(--text-primary)" }}>
                  pH vs. NaOH (mL)
                </span>
                <span
                  className="tabular-nums"
                  style={{
                    fontSize: "10px",
                    fontWeight: 700,
                    padding: "2px 7px",
                    borderRadius: "999px",
                    background: "var(--accent-soft)",
                    color: "var(--accent)",
                  }}
                >
                  {loggedPoints.length} pts
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginLeft: "auto" }}>
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: "9.5px",
                    fontWeight: 700,
                    padding: "4px 10px",
                    borderRadius: "10px",
                    background: "rgba(6, 20, 28, 0.88)",
                    border: "1px solid rgba(56, 189, 248, 0.38)",
                    color: "#e2e8f0",
                    display: "flex",
                    alignItems: "center",
                    gap: "7px",
                    whiteSpace: "nowrap",
                  }}
                >
                  <span style={{ color: "#38bdf8", fontWeight: 800 }}>Scale:</span>
                  <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.25 }}>
                    <span>X-axis: 1 cm = 3 mL</span>
                    <span>Y-axis: 1 cm = 1 pH</span>
                  </div>
                </div>

                <button
                  onClick={handleCloseMax}
                  title="Minimize graph"
                  style={{
                    border: "1px solid var(--glass-border)",
                    background: "var(--pill-bg)",
                    color: "var(--text-primary)",
                    padding: "4px 10px",
                    borderRadius: "999px",
                    fontSize: "11px",
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                >
                  <Minimize2 size={12} />
                  <span>Minimize</span>
                </button>
              </div>
            </div>

            <div
              style={{
                flex: 1,
                minHeight: 0,
                marginTop: "6px",
                borderRadius: "12px",
                background: "rgba(6, 20, 28, 0.96)",
                border: "1px solid rgba(45, 212, 191, 0.28)",
                padding: "4px",
                display: "flex",
              }}
            >
              <svg width="100%" height="100%" viewBox={`0 0 ${vbW} ${vbH}`} preserveAspectRatio="xMidYMid meet">
                {minorXTicks.map((v) => (
                  <line
                    key={`mx-${v}`}
                    x1={toMaxX(v)}
                    y1={padT}
                    x2={toMaxX(v)}
                    y2={padT + plotH}
                    stroke="rgba(45, 212, 191, 0.08)"
                    strokeWidth="0.7"
                  />
                ))}
                {minorYTicks.map((p) => (
                  <line
                    key={`my-${p}`}
                    x1={padL}
                    y1={toMaxY(p)}
                    x2={padL + plotW}
                    y2={toMaxY(p)}
                    stroke="rgba(45, 212, 191, 0.08)"
                    strokeWidth="0.7"
                  />
                ))}

                {majorXTicks.map((v) => (
                  <g key={`x-${v}`}>
                    <line
                      x1={toMaxX(v)}
                      y1={padT}
                      x2={toMaxX(v)}
                      y2={padT + plotH}
                      stroke={v === 0 ? "rgba(148, 163, 184, 0.8)" : "rgba(45, 212, 191, 0.24)"}
                      strokeWidth={v === 0 ? "1.6" : "0.9"}
                    />
                    <text
                      x={toMaxX(v)}
                      y={padT + plotH + 15}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#cbd5e1"
                      fontWeight="700"
                    >
                      {v}
                    </text>
                  </g>
                ))}

                {majorYTicks.map((p) => (
                  <g key={`y-${p}`}>
                    <line
                      x1={padL}
                      y1={toMaxY(p)}
                      x2={padL + plotW}
                      y2={toMaxY(p)}
                      stroke={
                        p === 0
                          ? "rgba(148, 163, 184, 0.8)"
                          : p === 7
                          ? "rgba(250, 204, 21, 0.32)"
                          : "rgba(45, 212, 191, 0.24)"
                      }
                      strokeWidth={p === 0 ? "1.6" : "0.9"}
                    />
                    <text
                      x={padL - 7}
                      y={toMaxY(p) + 3.5}
                      textAnchor="end"
                      fontSize="10"
                      fill="#cbd5e1"
                      fontWeight="700"
                    >
                      {p}
                    </text>
                  </g>
                ))}

                <text
                  x={padL + plotW / 2}
                  y={vbH - 6}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#38bdf8"
                  fontWeight="800"
                >
                  Volume of NaOH (mL)
                </text>
                <text
                  x={14}
                  y={padT + plotH / 2}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#38bdf8"
                  fontWeight="800"
                  transform={`rotate(-90, 14, ${padT + plotH / 2})`}
                >
                  pH
                </text>

                {eqInfo && (
                  <g>
                    <line
                      x1={toMaxX(eqInfo.vEq)}
                      y1={padT}
                      x2={toMaxX(eqInfo.vEq)}
                      y2={padT + plotH}
                      stroke="#22c55e"
                      strokeWidth="1.6"
                      strokeDasharray="5 3"
                    />
                    <text
                      x={Math.min(padL + plotW - 42, Math.max(padL + 42, toMaxX(eqInfo.vEq)))}
                      y={padT + 13}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#86efac"
                      fontWeight="800"
                    >
                      Veq = {eqInfo.vEq} mL
                    </text>
                  </g>
                )}

                {mappedPts.length >= 2 && (
                  <path
                    d={smoothPath}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {mappedPts.map((pt, idx) => (
                  <circle
                    key={idx}
                    cx={pt.x}
                    cy={pt.y}
                    r="4.2"
                    fill="#38bdf8"
                    stroke="#0f172a"
                    strokeWidth="1.4"
                  />
                ))}

                {hasSolution && probeDipped && displayedPh !== null && displayedPh !== undefined && (
                  <circle
                    cx={toMaxX(currentVol)}
                    cy={toMaxY(Number(displayedPh))}
                    r="5"
                    fill="none"
                    stroke={unswirled ? "#ef4444" : "#fbbf24"}
                    strokeWidth="1.6"
                  />
                )}
              </svg>
            </div>

            {eqInfo && (
              <div
                className="tabular-nums"
                style={{
                  marginTop: "6px",
                  textAlign: "center",
                  fontSize: "11px",
                  fontWeight: 800,
                  color: "#22c55e",
                  flexShrink: 0,
                }}
              >
                Veq = {eqInfo.vEq.toFixed(2)} mL • Strength = {eqInfo.normality.toFixed(4)} N
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function CondLiveGraphWindow({ observations, currentVol, displayedCond, hasSolution, probeDipped, unswirled }) {
  const [maximized, setMaximized] = useState(false);
  const [closingModal, setClosingModal] = useState(false);

  const handleOpenMax = () => {
    setClosingModal(false);
    setMaximized(true);
  };

  const handleCloseMax = () => {
    if (!maximized || closingModal) return;
    setClosingModal(true);
    setTimeout(() => {
      setMaximized(false);
      setClosingModal(false);
    }, 240);
  };

  useEffect(() => {
    if (!maximized) return;
    const onKey = (e) => {
      if (e.key === "Escape") handleCloseMax();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [maximized, closingModal]);

  const loggedPoints = (observations || [])
    .filter((o) => typeof o === "object" && typeof o.vol === "number" && typeof o.cond === "number")
    .sort((a, b) => a.vol - b.vol);

  const eqInfo = computeCondEquivalence(loggedPoints);
  const rawMaxVol = Math.max(45, ...loggedPoints.map((p) => p.vol), currentVol || 0);
  const rawMaxCond = Math.max(42, ...loggedPoints.map((p) => p.cond), displayedCond || 0);

  const majorStepX = 3;
  const majorStepY = 3;
  const numCols = Math.ceil(rawMaxVol / majorStepX);
  const numRows = Math.ceil(rawMaxCond / majorStepY);
  const effectiveMaxVol = numCols * majorStepX;
  const effectiveMaxCond = numRows * majorStepY;
  const cellPx = 28;

  const padL = 46;
  const padR = 22;
  const padT = 20;
  const padB = 42;
  const plotW = numCols * cellPx;
  const plotH = numRows * cellPx;
  const vbW = padL + plotW + padR;
  const vbH = padT + plotH + padB;

  const toMaxX = (v) => padL + (v / effectiveMaxVol) * plotW;
  const toMaxY = (c) => padT + plotH - (Math.max(0, Math.min(effectiveMaxCond, c)) / effectiveMaxCond) * plotH;

  const minorXTicks = [];
  for (let i = 0; i <= numCols * 2; i++) minorXTicks.push(i * 1.5);
  const majorXTicks = [];
  for (let i = 0; i <= numCols; i++) majorXTicks.push(i * majorStepX);

  const minorYTicks = [];
  for (let i = 0; i <= numRows * 2; i++) minorYTicks.push(i * 1.5);
  const majorYTicks = [];
  for (let i = 0; i <= numRows; i++) majorYTicks.push(i * majorStepY);

  const mappedPts = loggedPoints.map((p) => ({ ...p, x: toMaxX(p.vol), y: toMaxY(p.cond) }));
  const polylinePts = mappedPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  const toMiniX = (v) => 28 + (v / effectiveMaxVol) * 164;
  const toMiniY = (c) => 152 - (Math.max(0, Math.min(effectiveMaxCond, c)) / effectiveMaxCond) * 130;
  const miniXTicks =
    effectiveMaxVol === 45
      ? [0, 15, 30, 45]
      : [0, Math.round(effectiveMaxVol / 3), Math.round((2 * effectiveMaxVol) / 3), Math.round(effectiveMaxVol)];
  const miniYTicks = [0, Math.round(effectiveMaxCond / 2), effectiveMaxCond];
  const miniPts = loggedPoints.map((p) => ({ x: toMiniX(p.vol), y: toMiniY(p.cond) }));
  const miniPolyline = miniPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  const isMobile = typeof window !== "undefined" && window.innerWidth < 900;

  return (
    <>
      <style>{`
        @keyframes valenceGraphBackdropIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes valenceGraphBackdropOut {
          from { opacity: 1; }
          to { opacity: 0; }
        }
        @keyframes valenceGraphBoxMaximize {
          0% {
            opacity: 0.25;
            transform: translate(115px, -95px) scale(0.36);
          }
          100% {
            opacity: 1;
            transform: translate(0px, 0px) scale(1);
          }
        }
        @keyframes valenceGraphBoxMinimize {
          0% {
            opacity: 1;
            transform: translate(0px, 0px) scale(1);
          }
          100% {
            opacity: 0;
            transform: translate(115px, -95px) scale(0.36);
          }
        }
      `}</style>

      {/* Minimized Corner Square Graph Widget */}
      <div
        className="apple-glass"
        style={{
          position: "fixed",
          top: "68px",
          right: "calc(clamp(248px, 21.5vw, 298px) + 18px)",
          width: "216px",
          height: "216px",
          borderRadius: "18px",
          padding: "9px 11px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          zIndex: 31,
          boxShadow: "0 12px 32px rgba(0, 0, 0, 0.28)",
          opacity: maximized && !closingModal ? 0.15 : 1,
          transform: maximized && !closingModal ? "scale(0.94)" : "scale(1)",
          transition: "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "4px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
            <Activity size={12} color="#34d399" />
            <span style={{ fontSize: "10.5px", fontWeight: 800, color: "var(--text-primary)" }}>
              Cond. vs. NaOH
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            <span
              className="tabular-nums"
              style={{
                fontSize: "9px",
                fontWeight: 700,
                padding: "2px 6px",
                borderRadius: "999px",
                background: "rgba(52, 211, 153, 0.16)",
                color: "#34d399",
              }}
            >
              {loggedPoints.length} pts
            </span>
            <button
              onClick={handleOpenMax}
              title="Maximize graph paper view"
              style={{
                border: "1px solid var(--glass-border)",
                background: "var(--pill-bg)",
                color: "var(--text-primary)",
                width: "22px",
                height: "22px",
                borderRadius: "7px",
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
              }}
            >
              <Maximize2 size={11} />
            </button>
          </div>
        </div>

        <svg width="100%" height="162" viewBox="0 0 202 168" style={{ overflow: "visible" }}>
          {miniYTicks.map((cTick) => {
            const y = toMiniY(cTick);
            return (
              <g key={cTick}>
                <line
                  x1="28"
                  y1={y}
                  x2="192"
                  y2={y}
                  stroke="var(--glass-border)"
                  strokeWidth="1"
                  strokeDasharray={cTick > 0 && cTick < effectiveMaxCond ? "3 3" : undefined}
                />
                <text x="23" y={y + 3} textAnchor="end" fontSize="8" fill="var(--text-muted)" fontWeight="700">
                  {cTick}
                </text>
              </g>
            );
          })}

          <line x1="28" y1="22" x2="28" y2="152" stroke="rgba(148, 163, 184, 0.55)" strokeWidth="1.2" />
          <line x1="28" y1="152" x2="192" y2="152" stroke="rgba(148, 163, 184, 0.55)" strokeWidth="1.2" />

          {miniXTicks.map((vTick, i) => (
            <text
              key={i}
              x={toMiniX(vTick)}
              y="163"
              textAnchor="middle"
              fontSize="8"
              fill="var(--text-muted)"
              fontWeight="700"
            >
              {vTick}
            </text>
          ))}

          {eqInfo && (
            <g>
              <line
                x1={toMiniX(eqInfo.vEq)}
                y1="22"
                x2={toMiniX(eqInfo.vEq)}
                y2="152"
                stroke="#22c55e"
                strokeWidth="1.4"
                strokeDasharray="3 2"
              />
              <text
                x={Math.min(176, Math.max(44, toMiniX(eqInfo.vEq)))}
                y="17"
                textAnchor="middle"
                fontSize="8"
                fill="#22c55e"
                fontWeight="800"
              >
                Veq {eqInfo.vEq}mL
              </text>
            </g>
          )}

          {miniPts.length >= 2 && (
            <polyline
              fill="none"
              stroke="#34d399"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={miniPolyline}
            />
          )}

          {miniPts.map((pt, idx) => (
            <circle
              key={idx}
              cx={pt.x}
              cy={pt.y}
              r="3.2"
              fill="#34d399"
              stroke="#0f172a"
              strokeWidth="1.1"
            />
          ))}

          {hasSolution && probeDipped && displayedCond !== null && displayedCond !== undefined && (
            <circle
              cx={toMiniX(currentVol)}
              cy={toMiniY(Number(displayedCond))}
              r="4.2"
              fill="none"
              stroke={unswirled ? "#ef4444" : "#fbbf24"}
              strokeWidth="1.4"
            />
          )}
        </svg>

        <div
          className="tabular-nums"
          style={{
            fontSize: "9.5px",
            fontWeight: 700,
            color: eqInfo ? "#22c55e" : "var(--text-muted)",
            textAlign: "center",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {eqInfo
            ? `Veq: ${eqInfo.vEq.toFixed(1)} mL • ${eqInfo.normality.toFixed(4)} N`
            : loggedPoints.length === 0
            ? "Dip cell & 'Log mL'"
            : "Maximize for graph paper"}
        </div>
      </div>

      {/* Full-Screen Darkened Backdrop + Animated Maximized Graph Paper Overlay */}
      {maximized && (
        <div
          onClick={handleCloseMax}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(2, 6, 23, 0.82)",
            backdropFilter: "blur(4px)",
            zIndex: 60,
            animation: closingModal
              ? "valenceGraphBackdropOut 0.24s ease forwards"
              : "valenceGraphBackdropIn 0.26s ease forwards",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="apple-glass"
            style={{
              position: "fixed",
              top: "64px",
              bottom: "58px",
              left: isMobile ? "10px" : "calc(clamp(220px, 19.5vw, 268px) + 16px)",
              right: isMobile ? "10px" : "calc(clamp(248px, 21.5vw, 298px) + 16px)",
              borderRadius: "18px",
              padding: "10px 14px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              border: "1px solid rgba(52, 211, 153, 0.42)",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.72)",
              transformOrigin: "top right",
              animation: closingModal
                ? "valenceGraphBoxMinimize 0.24s cubic-bezier(0.4, 0, 0.2, 1) forwards"
                : "valenceGraphBoxMaximize 0.32s cubic-bezier(0.22, 1, 0.36, 1) forwards",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
                flexWrap: "wrap",
                flexShrink: 0,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                <Activity size={14} color="#34d399" />
                <span style={{ fontSize: "12.5px", fontWeight: 800, color: "var(--text-primary)" }}>
                  Conductance (mS) vs. NaOH (mL)
                </span>
                <span
                  className="tabular-nums"
                  style={{
                    fontSize: "10px",
                    fontWeight: 700,
                    padding: "2px 7px",
                    borderRadius: "999px",
                    background: "rgba(52, 211, 153, 0.16)",
                    color: "#34d399",
                  }}
                >
                  {loggedPoints.length} pts
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginLeft: "auto" }}>
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: "9.5px",
                    fontWeight: 700,
                    padding: "4px 10px",
                    borderRadius: "10px",
                    background: "rgba(6, 20, 28, 0.88)",
                    border: "1px solid rgba(52, 211, 153, 0.38)",
                    color: "#e2e8f0",
                    display: "flex",
                    alignItems: "center",
                    gap: "7px",
                    whiteSpace: "nowrap",
                  }}
                >
                  <span style={{ color: "#34d399", fontWeight: 800 }}>Scale:</span>
                  <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.25 }}>
                    <span>X-axis: 1 cm = 3 mL</span>
                    <span>Y-axis: 1 cm = 3 mS</span>
                  </div>
                </div>

                <button
                  onClick={handleCloseMax}
                  title="Minimize graph"
                  style={{
                    border: "1px solid var(--glass-border)",
                    background: "var(--pill-bg)",
                    color: "var(--text-primary)",
                    padding: "4px 10px",
                    borderRadius: "999px",
                    fontSize: "11px",
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                >
                  <Minimize2 size={12} />
                  <span>Minimize</span>
                </button>
              </div>
            </div>

            <div
              style={{
                flex: 1,
                minHeight: 0,
                marginTop: "6px",
                borderRadius: "12px",
                background: "rgba(6, 20, 28, 0.96)",
                border: "1px solid rgba(45, 212, 191, 0.28)",
                padding: "4px",
                display: "flex",
              }}
            >
              <svg width="100%" height="100%" viewBox={`0 0 ${vbW} ${vbH}`} preserveAspectRatio="xMidYMid meet">
                {minorXTicks.map((v) => (
                  <line
                    key={`mx-${v}`}
                    x1={toMaxX(v)}
                    y1={padT}
                    x2={toMaxX(v)}
                    y2={padT + plotH}
                    stroke="rgba(45, 212, 191, 0.08)"
                    strokeWidth="0.7"
                  />
                ))}
                {minorYTicks.map((c) => (
                  <line
                    key={`my-${c}`}
                    x1={padL}
                    y1={toMaxY(c)}
                    x2={padL + plotW}
                    y2={toMaxY(c)}
                    stroke="rgba(45, 212, 191, 0.08)"
                    strokeWidth="0.7"
                  />
                ))}

                {majorXTicks.map((v) => (
                  <g key={`x-${v}`}>
                    <line
                      x1={toMaxX(v)}
                      y1={padT}
                      x2={toMaxX(v)}
                      y2={padT + plotH}
                      stroke={v === 0 ? "rgba(148, 163, 184, 0.8)" : "rgba(45, 212, 191, 0.24)"}
                      strokeWidth={v === 0 ? "1.6" : "0.9"}
                    />
                    <text
                      x={toMaxX(v)}
                      y={padT + plotH + 15}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#cbd5e1"
                      fontWeight="700"
                    >
                      {v}
                    </text>
                  </g>
                ))}

                {majorYTicks.map((c) => (
                  <g key={`y-${c}`}>
                    <line
                      x1={padL}
                      y1={toMaxY(c)}
                      x2={padL + plotW}
                      y2={toMaxY(c)}
                      stroke={c === 0 ? "rgba(148, 163, 184, 0.8)" : "rgba(45, 212, 191, 0.24)"}
                      strokeWidth={c === 0 ? "1.6" : "0.9"}
                    />
                    <text
                      x={padL - 7}
                      y={toMaxY(c) + 3.5}
                      textAnchor="end"
                      fontSize="10"
                      fill="#cbd5e1"
                      fontWeight="700"
                    >
                      {c}
                    </text>
                  </g>
                ))}

                <text
                  x={padL + plotW / 2}
                  y={vbH - 6}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#34d399"
                  fontWeight="800"
                >
                  Volume of NaOH (mL)
                </text>
                <text
                  x={14}
                  y={padT + plotH / 2}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#34d399"
                  fontWeight="800"
                  transform={`rotate(-90, 14, ${padT + plotH / 2})`}
                >
                  Conductance (mS)
                </text>

                {eqInfo && eqInfo.line1 && eqInfo.line2 && (
                  <g>
                    <line
                      x1={toMaxX(0)}
                      y1={toMaxY(eqInfo.line1.c)}
                      x2={toMaxX(Math.min(effectiveMaxVol, eqInfo.vEq + 4.5))}
                      y2={toMaxY(eqInfo.line1.m * Math.min(effectiveMaxVol, eqInfo.vEq + 4.5) + eqInfo.line1.c)}
                      stroke="rgba(52, 211, 153, 0.45)"
                      strokeWidth="1.4"
                      strokeDasharray="4 3"
                    />
                    <line
                      x1={toMaxX(Math.max(0, eqInfo.vEq - 4.5))}
                      y1={toMaxY(eqInfo.line2.m * Math.max(0, eqInfo.vEq - 4.5) + eqInfo.line2.c)}
                      x2={toMaxX(effectiveMaxVol)}
                      y2={toMaxY(eqInfo.line2.m * effectiveMaxVol + eqInfo.line2.c)}
                      stroke="rgba(52, 211, 153, 0.45)"
                      strokeWidth="1.4"
                      strokeDasharray="4 3"
                    />
                  </g>
                )}

                {eqInfo && (
                  <g>
                    <line
                      x1={toMaxX(eqInfo.vEq)}
                      y1={padT}
                      x2={toMaxX(eqInfo.vEq)}
                      y2={padT + plotH}
                      stroke="#22c55e"
                      strokeWidth="1.6"
                      strokeDasharray="5 3"
                    />
                    <circle
                      cx={toMaxX(eqInfo.vEq)}
                      cy={toMaxY(eqInfo.minCond)}
                      r="5"
                      fill="#22c55e"
                      stroke="#0f172a"
                      strokeWidth="1.5"
                    />
                    <text
                      x={Math.min(padL + plotW - 42, Math.max(padL + 42, toMaxX(eqInfo.vEq)))}
                      y={padT + 13}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#86efac"
                      fontWeight="800"
                    >
                      Veq = {eqInfo.vEq} mL
                    </text>
                  </g>
                )}

                {mappedPts.length >= 2 && (
                  <polyline
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={polylinePts}
                  />
                )}

                {mappedPts.map((pt, idx) => (
                  <circle
                    key={idx}
                    cx={pt.x}
                    cy={pt.y}
                    r="4.2"
                    fill="#34d399"
                    stroke="#0f172a"
                    strokeWidth="1.4"
                  />
                ))}

                {hasSolution && probeDipped && displayedCond !== null && displayedCond !== undefined && (
                  <circle
                    cx={toMaxX(currentVol)}
                    cy={toMaxY(Number(displayedCond))}
                    r="5"
                    fill="none"
                    stroke={unswirled ? "#ef4444" : "#fbbf24"}
                    strokeWidth="1.6"
                  />
                )}
              </svg>
            </div>

            {eqInfo && (
              <div
                className="tabular-nums"
                style={{
                  marginTop: "6px",
                  textAlign: "center",
                  fontSize: "11px",
                  fontWeight: 800,
                  color: "#22c55e",
                  flexShrink: 0,
                }}
              >
                Veq = {eqInfo.vEq.toFixed(2)} mL • Normality of HCl = {eqInfo.normality.toFixed(4)} N
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function PotLiveGraphWindow({ observations, currentVol, displayedEmf, hasSolution, probeDipped, unswirled }) {
  const [graphTab, setGraphTab] = useState("emf"); // "emf" (E vs V) | "deriv" (ΔE/ΔV vs V)
  const [maximized, setMaximized] = useState(false);
  const [closingModal, setClosingModal] = useState(false);

  const handleOpenMax = () => {
    setClosingModal(false);
    setMaximized(true);
  };

  const handleCloseMax = () => {
    if (!maximized || closingModal) return;
    setClosingModal(true);
    setTimeout(() => {
      setMaximized(false);
      setClosingModal(false);
    }, 240);
  };

  useEffect(() => {
    if (!maximized) return;
    const onKey = (e) => {
      if (e.key === "Escape") handleCloseMax();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [maximized, closingModal]);

  const loggedPoints = (observations || [])
    .filter((o) => typeof o === "object" && typeof o.vol === "number" && typeof o.emf === "number")
    .sort((a, b) => a.vol - b.vol);

  const eqInfo = computePotentiometryEquivalence(loggedPoints);
  const derivPts = eqInfo.derivPoints || [];
  const isDeriv = graphTab === "deriv";

  const rawMaxVol = Math.max(12, ...loggedPoints.map((p) => p.vol), currentVol || 0);
  const majorStepX = 1;
  const numCols = Math.ceil(rawMaxVol / majorStepX);
  const effectiveMaxVol = numCols * majorStepX;

  const rawMaxY = isDeriv
    ? Math.max(400, ...derivPts.map((d) => d.deriv))
    : Math.max(1000, ...loggedPoints.map((p) => p.emf), displayedEmf || 0);
  const majorStepY = isDeriv ? 50 : 100;
  const numRows = Math.ceil(rawMaxY / majorStepY);
  const effectiveMaxY = numRows * majorStepY;

  const cellPx = 28;
  const padL = 50;
  const padR = 22;
  const padT = 20;
  const padB = 42;
  const plotW = numCols * cellPx;
  const plotH = numRows * cellPx;
  const vbW = padL + plotW + padR;
  const vbH = padT + plotH + padB;

  const toMaxX = (v) => padL + (v / effectiveMaxVol) * plotW;
  const toMaxY = (yVal) => padT + plotH - (Math.max(0, Math.min(effectiveMaxY, yVal)) / effectiveMaxY) * plotH;

  const minorXTicks = [];
  for (let i = 0; i <= numCols * 2; i++) minorXTicks.push(i * 0.5);
  const majorXTicks = [];
  for (let i = 0; i <= numCols; i++) majorXTicks.push(i * majorStepX);

  const minorYTicks = [];
  for (let i = 0; i <= numRows * 2; i++) minorYTicks.push(i * (majorStepY / 2));
  const majorYTicks = [];
  for (let i = 0; i <= numRows; i++) majorYTicks.push(i * majorStepY);

  const mappedPts = isDeriv
    ? derivPts.map((p) => ({ x: toMaxX(p.vol), y: toMaxY(p.deriv) }))
    : loggedPoints.map((p) => ({ x: toMaxX(p.vol), y: toMaxY(p.emf) }));

  const maxCurvePath = buildMonotoneSplinePath(mappedPts);

  const toMiniX = (v) => 32 + (v / effectiveMaxVol) * 160;
  const toMiniY = (yVal) => 152 - (Math.max(0, Math.min(effectiveMaxY, yVal)) / effectiveMaxY) * 126;
  const miniXTicks = [0, Math.round(effectiveMaxVol / 3), Math.round((2 * effectiveMaxVol) / 3), effectiveMaxVol];
  const miniYTicks = [0, Math.round(effectiveMaxY / 2), effectiveMaxY];

  const miniPts = isDeriv
    ? derivPts.map((p) => ({ x: toMiniX(p.vol), y: toMiniY(p.deriv) }))
    : loggedPoints.map((p) => ({ x: toMiniX(p.vol), y: toMiniY(p.emf) }));
  const miniCurvePath = buildMonotoneSplinePath(miniPts);

  const isMobile = typeof window !== "undefined" && window.innerWidth < 900;

  return (
    <>
      <style>{`
        @keyframes valenceGraphBackdropIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes valenceGraphBackdropOut { from { opacity: 1; } to { opacity: 0; } }
        @keyframes valenceGraphBoxMaximize {
          0% { opacity: 0.25; transform: translate(115px, -95px) scale(0.36); }
          100% { opacity: 1; transform: translate(0px, 0px) scale(1); }
        }
        @keyframes valenceGraphBoxMinimize {
          0% { opacity: 1; transform: translate(0px, 0px) scale(1); }
          100% { opacity: 0; transform: translate(115px, -95px) scale(0.36); }
        }
      `}</style>

      {/* Minimized Corner Square Graph Widget with Switch Button */}
      <div
        className="apple-glass"
        style={{
          position: "fixed",
          top: "68px",
          right: "calc(clamp(248px, 21.5vw, 298px) + 18px)",
          width: "216px",
          height: "216px",
          borderRadius: "18px",
          padding: "9px 11px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          zIndex: 31,
          boxShadow: "0 12px 32px rgba(0, 0, 0, 0.28)",
          opacity: maximized && !closingModal ? 0.15 : 1,
          transform: maximized && !closingModal ? "scale(0.94)" : "scale(1)",
          transition: "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "4px" }}>
          {/* Graph Switcher Pill (E vs V / ΔE/ΔV) */}
          <div style={{ display: "flex", background: "var(--pill-bg)", borderRadius: "8px", padding: "2px", gap: "2px" }}>
            {[
              { id: "emf", label: "E vs V" },
              { id: "deriv", label: "ΔE/ΔV" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setGraphTab(t.id)}
                style={{
                  border: "none",
                  cursor: "pointer",
                  padding: "2px 6px",
                  borderRadius: "6px",
                  fontSize: "9px",
                  fontWeight: 800,
                  background: graphTab === t.id ? "#f59e0b" : "transparent",
                  color: graphTab === t.id ? "#0f172a" : "var(--text-secondary)",
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            <span
              className="tabular-nums"
              style={{
                fontSize: "9px",
                fontWeight: 700,
                padding: "2px 5px",
                borderRadius: "999px",
                background: "rgba(245, 158, 11, 0.18)",
                color: "#f59e0b",
              }}
            >
              {miniPts.length}
            </span>
            <button
              onClick={handleOpenMax}
              title="Maximize graph paper view"
              style={{
                border: "1px solid var(--glass-border)",
                background: "var(--pill-bg)",
                color: "var(--text-primary)",
                width: "22px",
                height: "22px",
                borderRadius: "7px",
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
              }}
            >
              <Maximize2 size={11} />
            </button>
          </div>
        </div>

        <svg width="100%" height="162" viewBox="0 0 202 168" style={{ overflow: "visible" }}>
          {miniYTicks.map((yTick) => {
            const y = toMiniY(yTick);
            return (
              <g key={yTick}>
                <line
                  x1="32"
                  y1={y}
                  x2="192"
                  y2={y}
                  stroke="var(--glass-border)"
                  strokeWidth="1"
                  strokeDasharray={yTick > 0 && yTick < effectiveMaxY ? "3 3" : undefined}
                />
                <text x="27" y={y + 3} textAnchor="end" fontSize="7.5" fill="var(--text-muted)" fontWeight="700">
                  {yTick}
                </text>
              </g>
            );
          })}

          <line x1="32" y1="26" x2="32" y2="152" stroke="rgba(148, 163, 184, 0.55)" strokeWidth="1.2" />
          <line x1="32" y1="152" x2="192" y2="152" stroke="rgba(148, 163, 184, 0.55)" strokeWidth="1.2" />

          {miniXTicks.map((vTick, i) => (
            <text
              key={i}
              x={toMiniX(vTick)}
              y="163"
              textAnchor="middle"
              fontSize="8"
              fill="var(--text-muted)"
              fontWeight="700"
            >
              {vTick}
            </text>
          ))}

          {eqInfo?.vEq && (
            <g>
              <line
                x1={toMiniX(eqInfo.vEq)}
                y1="26"
                x2={toMiniX(eqInfo.vEq)}
                y2="152"
                stroke="#22c55e"
                strokeWidth="1.4"
                strokeDasharray="3 2"
              />
              <text
                x={Math.min(176, Math.max(48, toMiniX(eqInfo.vEq)))}
                y="19"
                textAnchor="middle"
                fontSize="8"
                fill="#22c55e"
                fontWeight="800"
              >
                Veq {eqInfo.vEq}mL
              </text>
            </g>
          )}

          {miniPts.length >= 2 && (
            <path
              d={miniCurvePath}
              fill="none"
              stroke={isDeriv ? "#fb923c" : "#f59e0b"}
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {miniPts.map((pt, idx) => (
            <circle
              key={idx}
              cx={pt.x}
              cy={pt.y}
              r="3.2"
              fill={isDeriv ? "#fb923c" : "#f59e0b"}
              stroke="#0f172a"
              strokeWidth="1.1"
            />
          ))}

          {!isDeriv && hasSolution && probeDipped && displayedEmf !== null && displayedEmf !== undefined && (
            <circle
              cx={toMiniX(currentVol)}
              cy={toMiniY(Number(displayedEmf))}
              r="4.2"
              fill="none"
              stroke={unswirled ? "#ef4444" : "#38bdf8"}
              strokeWidth="1.4"
            />
          )}
        </svg>

        <div
          className="tabular-nums"
          style={{
            fontSize: "9.5px",
            fontWeight: 700,
            color: eqInfo?.vEq ? "#22c55e" : "var(--text-muted)",
            textAlign: "center",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {eqInfo?.vEq
            ? `Veq: ${eqInfo.vEq.toFixed(2)} mL • ${eqInfo.normality.toFixed(4)} N`
            : loggedPoints.length === 0
            ? "Dip Pt/Calomel & 'Log mL'"
            : "Add +0.5 mL past jump"}
        </div>
      </div>

      {/* Full-Screen Darkened Backdrop + Animated Maximized Graph Paper Overlay */}
      {maximized && (
        <div
          onClick={handleCloseMax}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(2, 6, 23, 0.82)",
            backdropFilter: "blur(4px)",
            zIndex: 60,
            animation: closingModal
              ? "valenceGraphBackdropOut 0.24s ease forwards"
              : "valenceGraphBackdropIn 0.26s ease forwards",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="apple-glass"
            style={{
              position: "fixed",
              top: "64px",
              bottom: "58px",
              left: isMobile ? "10px" : "calc(clamp(220px, 19.5vw, 268px) + 16px)",
              right: isMobile ? "10px" : "calc(clamp(248px, 21.5vw, 298px) + 16px)",
              borderRadius: "18px",
              padding: "10px 14px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              border: "1px solid rgba(245, 158, 11, 0.42)",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.72)",
              transformOrigin: "top right",
              animation: closingModal
                ? "valenceGraphBoxMinimize 0.24s cubic-bezier(0.4, 0, 0.2, 1) forwards"
                : "valenceGraphBoxMaximize 0.32s cubic-bezier(0.22, 1, 0.36, 1) forwards",
            }}
          >
            {/* Header with Graph Switcher below title, Scale & Minimize on top-right */}
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: "12px",
                flexWrap: "nowrap",
                flexShrink: 0,
              }}
            >
              {/* Left: Title stacked above Graph 1 / Graph 2 toggles */}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                  <Activity size={14} color="#f59e0b" />
                  <span style={{ fontSize: "12px", fontWeight: 800, color: "var(--text-primary)" }}>
                    {isDeriv
                      ? "Differential Curve (ΔE/ΔV vs. K2Cr2O7)"
                      : "Potentiometric Curve (E vs. K2Cr2O7)"}
                  </span>
                </div>

                {/* Graph Switcher inside Maximized View */}
                <div
                  style={{
                    display: "inline-flex",
                    width: "fit-content",
                    background: "var(--pill-bg)",
                    borderRadius: "9px",
                    padding: "2px",
                    gap: "3px",
                  }}
                >
                  {[
                    { id: "emf", label: "Graph 1: E vs V" },
                    { id: "deriv", label: "Graph 2: ΔE/ΔV vs V" },
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setGraphTab(t.id)}
                      style={{
                        border: "none",
                        cursor: "pointer",
                        padding: "3px 8px",
                        borderRadius: "7px",
                        fontSize: "10px",
                        fontWeight: 800,
                        background: graphTab === t.id ? "#f59e0b" : "transparent",
                        color: graphTab === t.id ? "#0f172a" : "var(--text-secondary)",
                      }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Right: Scale Pill & Minimize Button aligned on top row */}
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: "9.5px",
                    fontWeight: 700,
                    padding: "4px 10px",
                    borderRadius: "10px",
                    background: "rgba(6, 20, 28, 0.88)",
                    border: "1px solid rgba(245, 158, 11, 0.38)",
                    color: "#e2e8f0",
                    display: "flex",
                    alignItems: "center",
                    gap: "7px",
                    whiteSpace: "nowrap",
                  }}
                >
                  <span style={{ color: "#f59e0b", fontWeight: 800 }}>Scale:</span>
                  <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.25 }}>
                    <span>X-axis: 1 cm = 1 mL</span>
                    <span>{isDeriv ? "Y-axis: 1 cm = 50 mV/mL" : "Y-axis: 1 cm = 100 mV"}</span>
                  </div>
                </div>

                <button
                  onClick={handleCloseMax}
                  title="Minimize graph"
                  style={{
                    border: "1px solid var(--glass-border)",
                    background: "var(--pill-bg)",
                    color: "var(--text-primary)",
                    padding: "4px 10px",
                    borderRadius: "999px",
                    fontSize: "11px",
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                >
                  <Minimize2 size={12} />
                  <span>Minimize</span>
                </button>
              </div>
            </div>

            {/* Square-Grid Engineering Graph Paper */}
            <div
              style={{
                flex: 1,
                minHeight: 0,
                marginTop: "6px",
                borderRadius: "12px",
                background: "rgba(6, 20, 28, 0.96)",
                border: "1px solid rgba(45, 212, 191, 0.28)",
                padding: "4px",
                display: "flex",
              }}
            >
              <svg width="100%" height="100%" viewBox={`0 0 ${vbW} ${vbH}`} preserveAspectRatio="xMidYMid meet">
                {minorXTicks.map((v) => (
                  <line
                    key={`mx-${v}`}
                    x1={toMaxX(v)}
                    y1={padT}
                    x2={toMaxX(v)}
                    y2={padT + plotH}
                    stroke="rgba(45, 212, 191, 0.08)"
                    strokeWidth="0.7"
                  />
                ))}
                {minorYTicks.map((yVal) => (
                  <line
                    key={`my-${yVal}`}
                    x1={padL}
                    y1={toMaxY(yVal)}
                    x2={padL + plotW}
                    y2={toMaxY(yVal)}
                    stroke="rgba(45, 212, 191, 0.08)"
                    strokeWidth="0.7"
                  />
                ))}

                {majorXTicks.map((v) => (
                  <g key={`x-${v}`}>
                    <line
                      x1={toMaxX(v)}
                      y1={padT}
                      x2={toMaxX(v)}
                      y2={padT + plotH}
                      stroke={v === 0 ? "rgba(148, 163, 184, 0.8)" : "rgba(45, 212, 191, 0.24)"}
                      strokeWidth={v === 0 ? "1.6" : "0.9"}
                    />
                    <text
                      x={toMaxX(v)}
                      y={padT + plotH + 15}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#cbd5e1"
                      fontWeight="700"
                    >
                      {v}
                    </text>
                  </g>
                ))}

                {majorYTicks.map((yVal) => (
                  <g key={`y-${yVal}`}>
                    <line
                      x1={padL}
                      y1={toMaxY(yVal)}
                      x2={padL + plotW}
                      y2={toMaxY(yVal)}
                      stroke={yVal === 0 ? "rgba(148, 163, 184, 0.8)" : "rgba(45, 212, 191, 0.24)"}
                      strokeWidth={yVal === 0 ? "1.6" : "0.9"}
                    />
                    <text
                      x={padL - 7}
                      y={toMaxY(yVal) + 3.5}
                      textAnchor="end"
                      fontSize="9.5"
                      fill="#cbd5e1"
                      fontWeight="700"
                    >
                      {yVal}
                    </text>
                  </g>
                ))}

                <text
                  x={padL + plotW / 2}
                  y={vbH - 6}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#f59e0b"
                  fontWeight="800"
                >
                  Volume of Standard K2Cr2O7 (mL)
                </text>
                <text
                  x={14}
                  y={padT + plotH / 2}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#f59e0b"
                  fontWeight="800"
                  transform={`rotate(-90, 14, ${padT + plotH / 2})`}
                >
                  {isDeriv ? "ΔE / ΔV (mV/mL)" : "Potential E (mV)"}
                </text>

                {eqInfo?.vEq && (
                  <g>
                    <line
                      x1={toMaxX(eqInfo.vEq)}
                      y1={padT}
                      x2={toMaxX(eqInfo.vEq)}
                      y2={padT + plotH}
                      stroke="#22c55e"
                      strokeWidth="1.6"
                      strokeDasharray="5 3"
                    />
                    <text
                      x={Math.min(padL + plotW - 42, Math.max(padL + 42, toMaxX(eqInfo.vEq)))}
                      y={padT + 13}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#86efac"
                      fontWeight="800"
                    >
                      Veq = {eqInfo.vEq} mL
                    </text>
                  </g>
                )}

                {mappedPts.length >= 2 && (
                  <path
                    d={maxCurvePath}
                    fill="none"
                    stroke={isDeriv ? "#fb923c" : "#f59e0b"}
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {mappedPts.map((pt, idx) => (
                  <circle
                    key={idx}
                    cx={pt.x}
                    cy={pt.y}
                    r="4.2"
                    fill={isDeriv ? "#fb923c" : "#f59e0b"}
                    stroke="#0f172a"
                    strokeWidth="1.4"
                  />
                ))}

                {!isDeriv && hasSolution && probeDipped && displayedEmf !== null && displayedEmf !== undefined && (
                  <circle
                    cx={toMaxX(currentVol)}
                    cy={toMaxY(Number(displayedEmf))}
                    r="5"
                    fill="none"
                    stroke={unswirled ? "#ef4444" : "#38bdf8"}
                    strokeWidth="1.6"
                  />
                )}
              </svg>
            </div>

            {eqInfo?.vEq && (
              <div
                className="tabular-nums"
                style={{
                  marginTop: "6px",
                  textAlign: "center",
                  fontSize: "11px",
                  fontWeight: 800,
                  color: "#22c55e",
                  flexShrink: 0,
                }}
              >
                {`Veq = ${eqInfo.vEq.toFixed(2)} mL • Normality of Fe²⁺ = ${eqInfo.normality.toFixed(4)} N • FAS = ${(eqInfo.normality * 392.14).toFixed(2)} g/dm³`}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default function LabCanvas({
  mode,
  session,
  chemicals,
  draggedChem,
  externalMergeRgba = null,
  dropperAnim = null,
  quickPourAnim = null,
  buretteFillAnim = null,
  benchApparatus = [],
  observations = [],
  phMeterState = { calibrated: false, washed: false, dipped: false },
  onChangePhMeterState,
  condMeterState = { calibrated: false, washed: false, dipped: false },
  onChangeCondMeterState,
  exp05State = null,
  onChangeExp05State,
  potMeterState = { calibrated: false, connected: false, dipped: false },
  onChangePotMeterState,
  onDropChemToFlask,
  onDropChemToBurette,
  onTitrateStep,
  onToggleBurner,
  onRecordReading,
  onReset,
  onSwitchPart,
  onOpenViva,
  onOpenReport,
}) {
  const [hoverTarget, setHoverTarget] = useState(null);
  const [pouringState, setPouringState] = useState(null);
  const [burettePourState, setBurettePourState] = useState(null);
  const [localDropper, setLocalDropper] = useState(null);
  const [dropletKey, setDropletKey] = useState(0);
  const [rippleKey, setRippleKey] = useState(0);
  const [mergeColor, setMergeColor] = useState(null);
  const [isSwirling, setIsSwirling] = useState(false);
  const [needsSwirl, setNeedsSwirl] = useState(false);
  const [autoDripping, setAutoDripping] = useState(false);
  const [emptyBuretteAlert, setEmptyBuretteAlert] = useState(false);
  const [customBannerMsg, setCustomBannerMsg] = useState(null);
  const [meterFlashMsg, setMeterFlashMsg] = useState(null);
  const [condFlashMsg, setCondFlashMsg] = useState(null);
  const [potFlashMsg, setPotFlashMsg] = useState(null);
  const [rigScale, setRigScale] = useState(1);
  const rigRef = useRef(null);
  const dripTimerRef = useRef(null);
  const mergeTimerRef = useRef(null);
  const bannerTimerRef = useRef(null);

  const flask = session?.flask;
  const isExp03 = mode === "syllabus" && session?.experiment?.id === "exp_03_acetic_ph";
  const isExp04 = mode === "syllabus" && session?.experiment?.id === "exp_04_conductometry";
  const isExp06 = mode === "syllabus" && session?.experiment?.id === "exp_06_potentiometry_fe2";
  const isStepIncrementExp = isExp03 || isExp04 || isExp06;

  const showBanner = (msg) => {
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    setCustomBannerMsg(msg);
    bannerTimerRef.current = setTimeout(() => setCustomBannerMsg(null), 3200);
  };

  const triggerColorMerge = (incomingRgba) => {
    if (mergeTimerRef.current) clearTimeout(mergeTimerRef.current);
    setMergeColor(incomingRgba);
    mergeTimerRef.current = setTimeout(() => {
      setMergeColor(null);
    }, 1150);
  };

  const [dismissedBannerId, setDismissedBannerId] = useState(null);
  useEffect(() => {
    setDismissedBannerId(null);
  }, [session?.experiment?.id, session?.part, mode]);

  useEffect(() => {
    if (!dropperAnim) return;
    setLocalDropper(dropperAnim);

    const dropCount =
      dropperAnim.count === 5 ? 5 : dropperAnim.count === 3 ? 3 : 1;
    const rippleTimes =
      dropCount === 5
        ? [340, 660, 980, 1300, 1620]
        : dropCount === 3
        ? [340, 660, 980]
        : [340];
    const clearDelay =
      dropCount === 5 ? 2350 : dropCount === 3 ? 1600 : 760;

    const timers = rippleTimes.map((ms) =>
      setTimeout(() => {
        setRippleKey((k) => k + 1);
        triggerColorMerge(dropperAnim.chemical.rgba);
      }, ms)
    );

    const tClear = setTimeout(() => setLocalDropper(null), clearDelay);

    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(tClear);
    };
  }, [dropperAnim]);

  const hideBunsenBurner =
  mode === "syllabus" &&
  (session?.experiment?.id?.startsWith("exp_01") ||
    session?.experiment?.id?.startsWith("exp_02") ||
    session?.experiment?.code?.replace(/\s+/g, "").toUpperCase() === "EXP-01" ||
    session?.experiment?.code?.replace(/\s+/g, "").toUpperCase() === "EXP-02");

  useEffect(() => {
    if (!quickPourAnim) return;
    setPouringState({
      chemical: quickPourAnim.chemical,
      volumeMl: quickPourAnim.volumeMl,
      startX: quickPourAnim.startX ?? -155,
      startY: quickPourAnim.startY ?? -22,
      key: quickPourAnim.key,
    });
    const t1 = setTimeout(() => {
      setRippleKey((k) => k + 1);
      triggerColorMerge(quickPourAnim.chemical.rgba);
    }, 380);
    const t2 = setTimeout(() => {
      setPouringState(null);
    }, 960);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [quickPourAnim]);

  useEffect(() => {
    if (!buretteFillAnim) return;
    setEmptyBuretteAlert(false);
    setBurettePourState({
      chemical: buretteFillAnim.chemical,
      key: buretteFillAnim.key,
    });
    const t = setTimeout(() => setBurettePourState(null), 920);
    return () => clearTimeout(t);
  }, [buretteFillAnim]);

  useEffect(() => {
    const computeScale = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const topReserve = vw < 900 ? 114 : 74;
      const bottomReserve = 66;
      const leftDrawerW = Math.max(220, Math.min(268, vw * 0.195));
      const rightDrawerW = Math.max(248, Math.min(298, vw * 0.215));
      const sideReserve = vw < 900 ? 24 : leftDrawerW + rightDrawerW + 44;

      const availH = Math.max(240, vh - topReserve - bottomReserve);
      const availW = Math.max(220, vw - sideReserve);

      const scaleByH = availH / 620;
      const scaleByW = availW / 380;
      setRigScale(Math.max(0.42, Math.min(1.0, scaleByH, scaleByW)));
    };

    computeScale();
    window.addEventListener("resize", computeScale);
    return () => window.removeEventListener("resize", computeScale);
  }, []);

  useEffect(() => {
    if (!flask?.burner_on) return;
    const heatTimer = setInterval(() => {
      onToggleBurner(true, 15.0);
    }, 1200);
    return () => clearInterval(heatTimer);
  }, [flask?.burner_on, onToggleBurner]);

  useEffect(() => {
    if (dripTimerRef.current) {
      clearInterval(dripTimerRef.current);
      dripTimerRef.current = null;
    }
    setAutoDripping(false);
    setIsSwirling(false);
    setNeedsSwirl(false);
    setEmptyBuretteAlert(false);
    setCustomBannerMsg(null);
  }, [session?.experiment?.id, session?.part, mode]);

  if (!session) return null;

  const isExp05 = mode === "syllabus" && session?.experiment?.id === "exp_05_kmno4_beers_law";
  if (isExp05 && exp05State) {
    return (
      <ColorimetryBench
        session={session}
        exp05State={exp05State}
        onChangeExp05State={onChangeExp05State}
        onReset={onReset}
        onOpenReport={onOpenReport}
      />
    );
  }

  const buretteLoaded = Boolean(session.burette_chemical_id) && session.burette_remaining_ml > 0;
  const buretteChem = chemicals.find((c) => c.id === session.burette_chemical_id);
  const buretteUsedMl = buretteLoaded ? Number((50.0 - session.burette_remaining_ml).toFixed(2)) : 0.0;
  const buretteFillRatio = buretteLoaded ? session.burette_remaining_ml / 50.0 : 0.0;
  const flaskFillRatio = Math.min(0.95, flask.current_volume_ml / (flask.capacity_ml || 250.0));
  const meniscusYInFlask = 204 - 134 * Math.pow(flaskFillRatio, 0.74);
  const streamEndY = Math.max(30, Math.min(210, meniscusYInFlask + 5));

  const useBeaker =
    isExp03 ||
    isExp04 ||
    isExp06 ||
    (mode === "playground" &&
      benchApparatus.some((a) => a.id?.includes("beaker")) &&
      !benchApparatus.some((a) => a.id?.includes("flask")));

  const showBurette =
    mode === "syllabus"
      ? session.experiment?.required_apparatus?.includes("burette_50")
      : benchApparatus.some((a) => a.id === "burette_50");

  const showPhMeter =
    mode === "syllabus"
      ? session.experiment?.required_apparatus?.includes("ph_meter")
      : benchApparatus.some((a) => a.id === "ph_meter");

  const showCondMeter =
    mode === "syllabus"
      ? session.experiment?.required_apparatus?.includes("conductivity_meter")
      : benchApparatus.some((a) => a.id === "conductivity_meter");

  const showPotMeter =
    mode === "syllabus"
      ? session.experiment?.required_apparatus?.includes("potentiometer")
      : benchApparatus.some((a) => a.id === "potentiometer");

  const showBurner =
    !isStepIncrementExp &&
    !hideBunsenBurner &&
    (flask.burner_on ||
      session.experiment?.required_apparatus?.includes("bunsen_burner") ||
      benchApparatus.some((a) => a.id === "bunsen_burner"));

  const flashMeter = (msg) => {
    setMeterFlashMsg(msg);
    setTimeout(() => setMeterFlashMsg(null), 1600);
  };

  const flashCondMeter = (msg) => {
    setCondFlashMsg(msg);
    setTimeout(() => setCondFlashMsg(null), 1600);
  };

  const flashPotMeter = (msg) => {
    setPotFlashMsg(msg);
    setTimeout(() => setPotFlashMsg(null), 1600);
  };

  const handleCalibrateMeter = () => {
    onChangePhMeterState?.((prev) => ({ ...prev, calibrated: true }));
    flashMeter("CAL 7.00 OK");
  };

  const handleWashElectrode = () => {
    onChangePhMeterState?.((prev) => ({ ...prev, washed: true }));
    flashMeter("RINSED H2O");
  };

  const handleToggleDipElectrode = () => {
    onChangePhMeterState?.((prev) => ({ ...prev, dipped: !prev.dipped }));
  };

  const handleCalibrateCondMeter = () => {
    onChangeCondMeterState?.((prev) => ({ ...prev, calibrated: true }));
    flashCondMeter("K = 1.00 cm⁻¹");
  };

  const handleWashCondCell = () => {
    onChangeCondMeterState?.((prev) => ({ ...prev, washed: true }));
    flashCondMeter("CLEANED H2O");
  };

  const handleToggleDipCondCell = () => {
    onChangeCondMeterState?.((prev) => ({ ...prev, dipped: !prev.dipped }));
  };

  const handleCalibratePotMeter = () => {
    onChangePotMeterState?.((prev) => ({ ...prev, calibrated: true }));
    flashPotMeter("STD 1.018 V");
  };

  const handleConnectPotTerminals = () => {
    onChangePotMeterState?.((prev) => ({ ...prev, connected: true }));
    flashPotMeter("Pt(+) Cal(-)");
  };

  const handleToggleDipPotElectrodes = () => {
    onChangePotMeterState?.((prev) => ({ ...prev, dipped: !prev.dipped }));
  };

  const handleToggleSwirl = () => {
    setIsSwirling((prev) => {
      const next = !prev;
      if (next) setNeedsSwirl(false);
      return next;
    });
  };

  const triggerDropVisuals = async (volMl) => {
    if (!buretteLoaded) {
      setEmptyBuretteAlert(true);
      setTimeout(() => setEmptyBuretteAlert(false), 3000);
      if (autoDripping) {
        clearInterval(dripTimerRef.current);
        setAutoDripping(false);
      }
      return;
    }

    // Prevent drop/ripple animation when EXP-02 blocks titration
    const exp02HasWater =
      (flask?.volumes_ml?.alkaline_water || 0) >= 50 ||
      (flask?.volumes_ml?.water_sample || 0) >= 50;
    const exp02HasPh = (flask?.volumes_ml?.phenolphthalein || 0) > 0;
    const exp02Blocked =
      isExp02 &&
      (!exp02HasWater || !exp02HasPh || (exp02PReached && !exp02HasMeO) || exp02MReached);

    if (exp02Blocked) {
      if (autoDripping) {
        clearInterval(dripTimerRef.current);
        setAutoDripping(false);
      }
      await onTitrateStep(volMl); // still shows the warning pill
      return;
    }
    const stepLogMissing =
      isStepIncrementExp &&
      buretteUsedMl > 0.001 &&
      !(observations || []).some(
        (o) =>
          o &&
          typeof o === "object" &&
          o.vol != null &&
          Math.abs(Number(o.vol) - buretteUsedMl) < 0.05
      );

    if (stepLogMissing) {
      if (autoDripping) {
        clearInterval(dripTimerRef.current);
        setAutoDripping(false);
      }
      showBanner(
        `Log the current reading (${buretteUsedMl.toFixed(2)} mL) before adding more from the burette.`
      );
      return;
    }
  

    setEmptyBuretteAlert(false);
    setDropletKey((k) => k + 1);
    const incomingColor = buretteChem?.rgba || "rgba(56, 189, 248, 0.78)";
    setTimeout(() => {
      setRippleKey((k) => k + 1);
      triggerColorMerge(incomingColor);
    }, 320);
    await onTitrateStep(volMl);

    if (isStepIncrementExp && !isSwirling) {
      setNeedsSwirl(true);
      showBanner(
        isExp06
          ? "Solution unmixed! Click 'Swirl' to homogenize before reading potential (mV)."
          : isExp04
          ? "Solution unmixed! Click 'Swirl' to homogenize before reading conductance."
          : "Solution unmixed! Click 'Swirl' to homogenize before reading pH."
      );
    }
  };

  const toggleAutoDrip = () => {
    if (autoDripping) {
      clearInterval(dripTimerRef.current);
      setAutoDripping(false);
    } else {
      if (!buretteLoaded) {
        setEmptyBuretteAlert(true);
        setTimeout(() => setEmptyBuretteAlert(false), 3000);
        return;
      }
      setAutoDripping(true);
      dripTimerRef.current = setInterval(() => {
        triggerDropVisuals(0.2);
      }, 520);
    }
  };

  const handleFlaskDrop = async (e) => {
    e.preventDefault();
    setHoverTarget(null);
    const chemId = e.dataTransfer.getData("chemical_id");
    const chem = chemicals.find((c) => c.id === chemId);
    if (!chem) return;

    if (chem.category === "indicator") {
      await onDropChemToFlask(chem, 0.05);
      return;
    }

    let startX = 28;
    let startY = -18;
    if (rigRef.current) {
      const rigRect = rigRef.current.getBoundingClientRect();
      const dropRigX = (e.clientX - rigRect.left) / rigScale;
      const dropRigY = (e.clientY - rigRect.top) / rigScale;
      const anchorX = 180 + 16;
      const anchorY = 307;
      startX = Math.max(-180, Math.min(180, Math.round(dropRigX - anchorX)));
      startY = Math.max(-180, Math.min(180, Math.round(dropRigY - anchorY)));
    }

    const dose = chem.category === "analyte" ? 25.0 : 2.0;
    setPouringState({ chemical: chem, volumeMl: dose, startX, startY, key: Date.now() });

    setTimeout(async () => {
      setRippleKey((k) => k + 1);
      triggerColorMerge(chem.rgba);
      await onDropChemToFlask(chem, dose);
    }, 440);

    setTimeout(() => {
      setPouringState(null);
    }, 960);
  };

  const handleBuretteDrop = async (e) => {
    e.preventDefault();
    setHoverTarget(null);
    const chemId = e.dataTransfer.getData("chemical_id");
    if (chemId) {
      setEmptyBuretteAlert(false);
      const chem = chemicals.find((c) => c.id === chemId);
      if (chem) {
        setBurettePourState({ chemical: chem, key: Date.now() });
        setTimeout(() => setBurettePourState(null), 920);
      }
      await onDropChemToBurette(chemId);
    }
  };

  const handleLogClick = () => {
    if (isExp03) {
      if (flask.current_volume_ml <= 0) {
        showBanner("Add 30.0 mL Acetic Acid to the beaker first!");
        return;
      }
      if (!phMeterState.dipped) {
        showBanner("Mandatory: Click 'Dip Glass Probe' on the pH meter before logging pH!");
        return;
      }
      if (needsSwirl && !isSwirling) {
        showBanner("Mandatory: Swirl the solution first! Unmixed solution causes false pH readings.");
        return;
      }
    }
    if (isExp04) {
      if (flask.current_volume_ml <= 0) {
        showBanner("Add 25.0 mL HCl to the beaker first!");
        return;
      }
      if (!condMeterState.dipped) {
        showBanner("Mandatory: Click 'Dip Cond. Cell' on the conductivity meter before logging!");
        return;
      }
      if (needsSwirl && !isSwirling) {
        showBanner("Mandatory: Swirl the solution first! Unmixed solution gives false conductance.");
        return;
      }
    }
    if (isExp06) {
      if ((flask.volumes_ml?.fe2_sample || 0) <= 0) {
        showBanner("Add 25.0 mL unknown Fe²⁺ solution to the 250 mL beaker first!");
        return;
      }
      if ((flask.volumes_ml?.h2so4_dil || 0) <= 0) {
        showBanner("Add 10.0 mL 2N H₂SO₄ to acidify the solution before reading EMF!");
        return;
      }
      if (!potMeterState.connected) {
        showBanner("Mandatory: Connect Calomel (- Black) & Pt (+ Red) terminals first!");
        return;
      }
      if (!potMeterState.dipped) {
        showBanner("Mandatory: Click 'Dip Electrodes' to immerse Pt & Calomel in the beaker!");
        return;
      }
      if (needsSwirl && !isSwirling) {
        showBanner("Mandatory: Swirl the solution first! Unmixed solution gives unstable EMF.");
        return;
      }
    }
    onRecordReading(buretteUsedMl);
  };

  const handleFullReset = () => {
    if (autoDripping) {
      clearInterval(dripTimerRef.current);
      setAutoDripping(false);
    }
    setIsSwirling(false);
    setNeedsSwirl(false);
    setEmptyBuretteAlert(false);
    setCustomBannerMsg(null);
    onReset?.();
  };

  const unswirledActive = isStepIncrementExp && needsSwirl && !isSwirling;

  const truePhVal =
    flask.current_volume_ml > 0 && flask.ph !== null && flask.ph !== undefined
      ? Number(flask.ph)
      : null;

  const effectiveMeterPh =
    truePhVal === null
      ? null
      : unswirledActive
      ? Number(Math.min(13.8, truePhVal + 0.74).toFixed(2))
      : truePhVal;

  const trueCondVal =
    flask.current_volume_ml > 0 && flask.conductance_ms !== null && flask.conductance_ms !== undefined
      ? Number(flask.conductance_ms)
      : null;

  const effectiveMeterCond =
    trueCondVal === null
      ? null
      : unswirledActive
      ? Number((trueCondVal + 2.4).toFixed(2))
      : trueCondVal;

  const trueEmfVal =
    flask.current_volume_ml > 0 && flask.emf_mv !== null && flask.emf_mv !== undefined
      ? Number(flask.emf_mv)
      : null;

  const effectiveMeterEmf =
    trueEmfVal === null
      ? null
      : unswirledActive
      ? Number((trueEmfVal + 42).toFixed(0))
      : trueEmfVal;

  const activeWarning = customBannerMsg
    ? customBannerMsg
    : emptyBuretteAlert
    ? "Burette is empty! Drag the titrant bottle onto the burette or click 'Fill Burette'."
    : flask.warnings && flask.warnings.length > 0
    ? flask.warnings[flask.warnings.length - 1]
    : null;

  const meterLcdReading = meterFlashMsg
    ? meterFlashMsg
    : !phMeterState.dipped
    ? "PROBE IN AIR"
    : effectiveMeterPh === null
    ? "--.--"
    : unswirledActive
    ? `~${effectiveMeterPh.toFixed(2)} (SWIRL)`
    : `pH ${effectiveMeterPh.toFixed(2)}`;

  const condLcdReading = condFlashMsg
    ? condFlashMsg
    : !condMeterState.dipped
    ? "CELL IN AIR"
    : effectiveMeterCond === null
    ? "--.-- mS"
    : unswirledActive
    ? `~${effectiveMeterCond.toFixed(1)} (SWIRL)`
    : `${effectiveMeterCond.toFixed(2)} mS`;

  const potLcdReading = potFlashMsg
    ? potFlashMsg
    : !potMeterState.connected
    ? "OPEN CIRCUIT"
    : !potMeterState.dipped
    ? "CELL IN AIR"
    : effectiveMeterEmf === null
    ? "--- mV"
    : unswirledActive
    ? `~${effectiveMeterEmf.toFixed(0)} (SWIRL)`
    : `${effectiveMeterEmf.toFixed(0)} mV`;

  const currentPart = session?.part || 1;
  const expId = session?.experiment?.id || "";
  const expCode = session?.experiment?.code?.replace(/\s+/g, "").toUpperCase() || "";
  const isEdtaExp = mode === "syllabus" && expId === "exp_01_edta_hardness";
  const isExp02 =
    mode === "syllabus" &&
    (expId.startsWith("exp_02") || expId.includes("alkalinity") || expCode === "EXP-02");
  const isChlorideExp = mode === "syllabus" && expId.startsWith("exp_07");

  const exp02Obs = isExp02
    ? (observations || []).find((o) => typeof o === "object" && Number(o.part) === currentPart)
    : null;
  const exp02PReached = isExp02 && exp02Obs?.v1 != null;
  const exp02MReached = isExp02 && exp02Obs?.v2 != null;
  const exp02HasMeO = isExp02 && (flask?.volumes_ml?.methyl_orange || 0) >= 0.1;

  const reachedSkyBlue = Boolean(flask?.liquid_rgba?.includes("14, 165, 233"));

  const isReddishBrownRgba = (rgbaStr) => {
    const m = String(rgbaStr || "").match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (!m) return false;
    const [, r, g, b] = m.map(Number);
    return r >= 140 && r > g + 35 && r > b + 45;
  };
  const hasChlorideEndpointText = [
    ...(flask?.warnings || []),
    ...(flask?.reaction_log || []),
  ].some((msg) => /ag2cro4|reddish-brown|brick-red|endpoint/i.test(String(msg)));

  const reachedReddishBrown =
    hasChlorideEndpointText ||
    isReddishBrownRgba(flask?.liquid_rgba) ||
    isReddishBrownRgba(flask?.precipitate_rgba);

  const phEqDone = isExp03 && Boolean(computePhEquivalence(observations));
  const condEqDone = isExp04 && Boolean(computeCondEquivalence(observations));
  const potEqDone = isExp06 && Boolean(computePotentiometryEquivalence(observations)?.vEq);

  let completionPopup = null;

  if (isEdtaExp && currentPart === 1 && reachedSkyBlue) {
    completionPopup = {
      id: "exp01-p1",
      title: `Part I Endpoint Reached (${buretteUsedMl.toFixed(2)} mL)`,
      ctaLabel: "Move to Part II",
      onCta: () => onSwitchPart?.(2, buretteUsedMl),
    };
  } else if (isEdtaExp && currentPart === 2 && reachedSkyBlue) {
    completionPopup = {
      id: "exp01-p2",
      title: `Part II Endpoint Reached (${buretteUsedMl.toFixed(2)} mL)`,
      ctaLabel: "Lab Report",
      onCta: () => {
        onRecordReading?.(buretteUsedMl);
        onOpenReport?.();
      },
    };
  } else if (isChlorideExp && currentPart === 1 && reachedReddishBrown) {
    completionPopup = {
      id: "exp07-p1",
      title: `Back Titration Endpoint (${buretteUsedMl.toFixed(2)} mL)`,
      ctaLabel: "Move to Part II",
      onCta: () => onSwitchPart?.(2, buretteUsedMl),
    };
  } else if (
    isChlorideExp &&
    currentPart === 2 &&
    ((flask?.volumes_ml?.distilled_water || 0) >= 50 &&
      Object.entries(flask?.volumes_ml || {}).some(
        ([k, v]) =>
          (k.toLowerCase().includes("k2cro4") || k.toLowerCase().includes("chromate")) &&
          Number(v) > 0
      ))
  ) {
    completionPopup = {
      id: "exp07-p2",
      title: "Blank Endpoint Reached (0.00 mL)",
      ctaLabel: "Lab Report",
      onCta: () => {
        onRecordReading?.(0);
        onOpenReport?.();
      },
    };
  } else if (phEqDone || condEqDone || potEqDone) {
    completionPopup = {
      id: `${expId}-complete`,
      title: "Equivalence Point Detected",
      ctaLabel: "Lab Report",
      onCta: () => onOpenReport?.(),
    };
  } else if (isExp02 && exp02MReached && currentPart === 1) {
    completionPopup = {
      id: "exp02-p1-done",
      title: `Part I Complete (V₁: ${Number(exp02Obs.v1).toFixed(2)}, V₂: ${Number(exp02Obs.v2).toFixed(2)} mL)`,
      ctaLabel: "Move to Part II",
      onCta: () => onSwitchPart?.(2),
    };
  } else if (isExp02 && exp02MReached && currentPart === 2) {
    completionPopup = {
      id: "exp02-p2-done",
      title: `Part II Complete (V₁: ${Number(exp02Obs.v1).toFixed(2)}, V₂: ${Number(exp02Obs.v2).toFixed(2)} mL)`,
      ctaLabel: "Move to Part III",
      onCta: () => onSwitchPart?.(3),
    };
  } else if (isExp02 && exp02MReached && currentPart === 3) {
    completionPopup = {
      id: "exp02-p3-done",
      title: `All 3 Samples Complete (V₁: ${Number(exp02Obs.v1).toFixed(2)}, V₂: ${Number(exp02Obs.v2).toFixed(2)} mL)`,
      ctaLabel: "Lab Report",
      onCta: () => onOpenReport?.(),
    };
  } else if (isExp02 && exp02PReached && !exp02MReached && !exp02HasMeO) {
    completionPopup = {
      id: `exp02-p${currentPart}-pe`,
      title: `P-Endpoint Reached (V₁: ${Number(exp02Obs.v1).toFixed(2)} mL) — Add Methyl Orange`,
      ctaLabel: null,
      onCta: null,
    };
  }

  const showCompletionPopup =
    Boolean(completionPopup) && dismissedBannerId !== completionPopup.id;

  return (
    <main
      style={{
        width: "100%",
        height: "100%",
        paddingTop: "66px",
        paddingBottom: "62px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        userSelect: "none",
      }}
    >
      {/* Warning / Validation Banner */}
      {activeWarning && (
        <div
          className="apple-glass-pill"
          style={{
            position: "fixed",
            top: "66px",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 44,
            padding: "5px 14px",
            display: "flex",
            alignItems: "center",
            gap: "7px",
            borderColor: "rgba(245, 158, 11, 0.65)",
            background: "rgba(15, 23, 42, 0.88)",
            color: "#fbbf24",
            fontSize: "11px",
            fontWeight: 700,
            maxWidth: "min(460px, 54vw)",
          }}
        >
          <AlertTriangle size={13} style={{ flexShrink: 0 }} />
          <span>{activeWarning}</span>
        </div>
      )}

      {/* Live pH Graph Window (EXP-03) */}
      {showPhMeter && (
        <PhLiveGraphWindow
          observations={observations}
          currentVol={buretteUsedMl}
          displayedPh={effectiveMeterPh}
          hasSolution={flask.current_volume_ml > 0}
          probeDipped={phMeterState.dipped}
          unswirled={unswirledActive}
        />
      )}

      {/* Live Conductance Graph Window (EXP-04) */}
      {showCondMeter && !showPhMeter && (
        <CondLiveGraphWindow
          observations={observations}
          currentVol={buretteUsedMl}
          displayedCond={effectiveMeterCond}
          hasSolution={flask.current_volume_ml > 0}
          probeDipped={condMeterState.dipped}
          unswirled={unswirledActive}
        />
      )}

      {/* Live Potentiometry Dual-Graph Window (EXP-06: E vs V & ΔE/ΔV vs V) */}
      {showPotMeter && !showPhMeter && !showCondMeter && (
        <PotLiveGraphWindow
          observations={observations}
          currentVol={buretteUsedMl}
          displayedEmf={effectiveMeterEmf}
          hasSolution={flask.current_volume_ml > 0}
          probeDipped={potMeterState.dipped && potMeterState.connected}
          unswirled={unswirledActive}
        />
      )}

      {/* Playground Active Apparatus Badges */}
      {mode === "playground" && benchApparatus.length > 0 && (
        <div
          style={{
            position: "fixed",
            top: "66px",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 28,
            display: "flex",
            gap: "6px",
            flexWrap: "wrap",
          }}
        >
          {benchApparatus.map((appItem, idx) => (
            <span
              key={`${appItem.id}-${idx}`}
              className="apple-glass-pill"
              style={{ padding: "4px 10px", fontSize: "10.5px", fontWeight: 700, color: "var(--accent)" }}
            >
              {appItem.name}
            </span>
          ))}
        </div>
      )}

      {/* Responsive Coaxial Lab Rig */}
      <div
        ref={rigRef}
        className="valence-rig-scaler"
        style={{ height: "610px", transform: `scale(${rigScale})` }}
      >
        {showBurette && (
          <>
            <div
              style={{
                position: "absolute",
                left: "48px",
                bottom: "44px",
                width: "10px",
                height: "501px",
                borderRadius: "6px",
                background: "linear-gradient(90deg, #64748b 0%, #cbd5e1 45%, #475569 100%)",
                boxShadow: "2px 0 14px rgba(0, 0, 0, 0.35)",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: "52px",
                top: "178px",
                width: "128px",
                height: "10px",
                borderRadius: "6px",
                background: "linear-gradient(180deg, #94a3b8, #475569)",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: "173px",
                transform: "translateX(-50%)",
                width: "38px",
                height: "18px",
                borderRadius: "6px",
                background: "#334155",
                border: "1px solid rgba(255,255,255,0.2)",
                zIndex: 12,
              }}
            />
          </>
        )}

        {/* Burette Fill Pouring Animation */}
        {showBurette && burettePourState && (
          <React.Fragment key={burettePourState.key}>
            <div
              className="animate-bottle-pour"
              style={{
                position: "absolute",
                left: "50%",
                marginLeft: "14px",
                top: "-19px",
                zIndex: 28,
                pointerEvents: "none",
                "--pour-start-x": "-140px",
                "--pour-start-y": "28px",
              }}
            >
              <ReagentBottle chemical={burettePourState.chemical} size="sm" tilted />
            </div>

            <svg
              width="52"
              height="40"
              viewBox="0 0 52 40"
              style={{
                position: "absolute",
                left: "50%",
                marginLeft: "-18px",
                top: "14px",
                zIndex: 27,
                pointerEvents: "none",
                overflow: "visible",
              }}
            >
              <path
                className="animate-pour-stream"
                d="M 33 8 Q 21 12 18 24"
                fill="none"
                stroke={burettePourState.chemical.rgba}
                strokeWidth="3.6"
                strokeLinecap="round"
              />
            </svg>
          </React.Fragment>
        )}

        {/* Digital pH Meter Console + Glass Electrode Probe (EXP-03) */}
        {showPhMeter && (
          <>
            <svg
              width="190"
              height="240"
              viewBox="0 0 190 240"
              style={{
                position: "absolute",
                left: "18px",
                bottom: "68px",
                zIndex: 14,
                pointerEvents: "none",
                overflow: "visible",
              }}
            >
              <path
                d={
                  phMeterState.dipped
                    ? "M 32 175 C 32 55, 128 42, 132 129"
                    : "M 32 175 C 24 72, 86 42, 92 84"
                }
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.4"
                strokeLinecap="round"
                style={{ transition: "all 0.35s ease" }}
              />
              <g
                transform={phMeterState.dipped ? "translate(126, 127)" : "translate(86, 82)"}
                style={{ transition: "transform 0.35s ease" }}
              >
                <rect x="2" y="0" width="8" height="14" rx="2" fill="#1e293b" stroke="#64748b" strokeWidth="1" />
                <rect
                  x="3"
                  y="14"
                  width="6"
                  height="86"
                  rx="2"
                  fill="rgba(224, 242, 254, 0.35)"
                  stroke="rgba(255, 255, 255, 0.78)"
                  strokeWidth="1.1"
                />
                <line x1="6" y1="16" x2="6" y2="96" stroke="#94a3b8" strokeWidth="1.2" />
                <circle
                  cx="6"
                  cy="103"
                  r="4.5"
                  fill={phMeterState.dipped ? "rgba(56, 189, 248, 0.72)" : "rgba(148, 163, 184, 0.45)"}
                  stroke="#e2e8f0"
                  strokeWidth="1.1"
                />
              </g>
            </svg>

            <div
              className="apple-glass"
              style={{
                position: "absolute",
                left: "-16px",
                bottom: "42px",
                width: "126px",
                padding: "8px 9px",
                borderRadius: "14px",
                zIndex: 16,
                display: "flex",
                flexDirection: "column",
                gap: "5px",
                border: unswirledActive
                  ? "1px solid rgba(239, 68, 68, 0.6)"
                  : !phMeterState.dipped
                  ? "1px solid rgba(251, 191, 36, 0.45)"
                  : "1px solid var(--glass-border)",
                boxShadow: "0 10px 24px rgba(0, 0, 0, 0.32)",
                boxSizing: "border-box",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: "8.5px", fontWeight: 800, color: "var(--text-muted)", letterSpacing: "0.04em" }}>
                  DIGITAL pH METER
                </span>
                <span
                  style={{
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    background: unswirledActive ? "#ef4444" : phMeterState.dipped ? "#22c55e" : "#fbbf24",
                  }}
                />
              </div>

              <div
                className="tabular-nums"
                style={{
                  background: "rgba(6, 24, 38, 0.9)",
                  border: `1px solid ${unswirledActive ? "rgba(239, 68, 68, 0.5)" : "rgba(56, 189, 248, 0.35)"}`,
                  borderRadius: "8px",
                  padding: "5px 4px",
                  textAlign: "center",
                  fontSize: unswirledActive ? "10.5px" : "12px",
                  fontWeight: 800,
                  color: unswirledActive ? "#f87171" : phMeterState.dipped ? "#38bdf8" : "#fbbf24",
                  letterSpacing: "0.02em",
                  whiteSpace: "nowrap",
                }}
              >
                {meterLcdReading}
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: "4px",
                  width: "100%",
                }}
              >
                <button
                  onClick={handleCalibrateMeter}
                  style={{
                    width: "100%",
                    minWidth: 0,
                    border: "none",
                    cursor: "pointer",
                    padding: "4px 2px",
                    borderRadius: "6px",
                    fontSize: "8.5px",
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    background: phMeterState.calibrated ? "rgba(34, 197, 94, 0.2)" : "var(--accent)",
                    color: phMeterState.calibrated ? "#22c55e" : "#0f172a",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "2px",
                  }}
                >
                  {phMeterState.calibrated && <Check size={8} style={{ flexShrink: 0 }} />}
                  <span>Calibrate</span>
                </button>

                <button
                  onClick={handleWashElectrode}
                  style={{
                    width: "100%",
                    minWidth: 0,
                    border: "1px solid var(--glass-border)",
                    cursor: "pointer",
                    padding: "4px 2px",
                    borderRadius: "6px",
                    fontSize: "8.5px",
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    background: phMeterState.washed ? "rgba(34, 197, 94, 0.2)" : "var(--pill-bg)",
                    color: phMeterState.washed ? "#22c55e" : "var(--text-primary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "2px",
                  }}
                >
                  {phMeterState.washed && <Check size={8} style={{ flexShrink: 0 }} />}
                  <span>Wash</span>
                </button>
              </div>

              <button
                onClick={handleToggleDipElectrode}
                style={{
                  width: "100%",
                  border: phMeterState.dipped ? "1px solid rgba(34, 197, 94, 0.45)" : "1px solid rgba(251, 191, 36, 0.55)",
                  cursor: "pointer",
                  padding: "4px 6px",
                  borderRadius: "6px",
                  fontSize: "9.5px",
                  fontWeight: 800,
                  background: phMeterState.dipped ? "rgba(34, 197, 94, 0.16)" : "rgba(251, 191, 36, 0.16)",
                  color: phMeterState.dipped ? "#22c55e" : "#fbbf24",
                }}
              >
                {phMeterState.dipped ? "Probe Dipped ✓" : "Dip Glass Probe"}
              </button>
            </div>
          </>
        )}

        {/* Digital Conductivity Meter Console + Pt Conductivity Cell Probe (EXP-04) */}
        {showCondMeter && !showPhMeter && (
          <>
            <svg
              width="190"
              height="240"
              viewBox="0 0 190 240"
              style={{
                position: "absolute",
                left: "18px",
                bottom: "68px",
                zIndex: 14,
                pointerEvents: "none",
                overflow: "visible",
              }}
            >
              <path
                d={
                  condMeterState.dipped
                    ? "M 32 175 C 32 58, 128 46, 132 138"
                    : "M 32 175 C 24 72, 86 42, 92 84"
                }
                fill="none"
                stroke="#10b981"
                strokeWidth="2.4"
                strokeLinecap="round"
                style={{ transition: "all 0.35s ease" }}
              />
              <g
                transform={condMeterState.dipped ? "translate(126, 136)" : "translate(86, 82)"}
                style={{ transition: "transform 0.35s ease" }}
              >
                <rect x="2" y="0" width="10" height="14" rx="2" fill="#064e3b" stroke="#34d399" strokeWidth="1" />
                <rect
                  x="3"
                  y="14"
                  width="8"
                  height="88"
                  rx="2.5"
                  fill="rgba(209, 250, 229, 0.28)"
                  stroke="rgba(255, 255, 255, 0.78)"
                  strokeWidth="1.1"
                />
                <line x1="5.5" y1="16" x2="5.5" y2="94" stroke="#94a3b8" strokeWidth="1" />
                <line x1="8.5" y1="16" x2="8.5" y2="94" stroke="#94a3b8" strokeWidth="1" />
                <rect
                  x="4"
                  y="93"
                  width="2"
                  height="8"
                  rx="0.5"
                  fill={condMeterState.dipped ? "#34d399" : "#cbd5e1"}
                />
                <rect
                  x="8"
                  y="93"
                  width="2"
                  height="8"
                  rx="0.5"
                  fill={condMeterState.dipped ? "#34d399" : "#cbd5e1"}
                />
              </g>
            </svg>

            <div
              className="apple-glass"
              style={{
                position: "absolute",
                left: "-16px",
                bottom: "42px",
                width: "126px",
                padding: "8px 9px",
                borderRadius: "14px",
                zIndex: 16,
                display: "flex",
                flexDirection: "column",
                gap: "5px",
                border: unswirledActive
                  ? "1px solid rgba(239, 68, 68, 0.6)"
                  : !condMeterState.dipped
                  ? "1px solid rgba(251, 191, 36, 0.45)"
                  : "1px solid rgba(52, 211, 153, 0.35)",
                boxShadow: "0 10px 24px rgba(0, 0, 0, 0.32)",
                boxSizing: "border-box",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: "8px", fontWeight: 800, color: "var(--text-muted)", letterSpacing: "0.03em" }}>
                  CONDUCTIVITY METER
                </span>
                <span
                  style={{
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    background: unswirledActive ? "#ef4444" : condMeterState.dipped ? "#22c55e" : "#fbbf24",
                  }}
                />
              </div>

              <div
                className="tabular-nums"
                style={{
                  background: "rgba(4, 26, 22, 0.92)",
                  border: `1px solid ${unswirledActive ? "rgba(239, 68, 68, 0.5)" : "rgba(52, 211, 153, 0.38)"}`,
                  borderRadius: "8px",
                  padding: "5px 4px",
                  textAlign: "center",
                  fontSize: unswirledActive ? "10px" : "11.5px",
                  fontWeight: 800,
                  color: unswirledActive ? "#f87171" : condMeterState.dipped ? "#34d399" : "#fbbf24",
                  letterSpacing: "0.02em",
                  whiteSpace: "nowrap",
                }}
              >
                {condLcdReading}
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: "4px",
                  width: "100%",
                }}
              >
                <button
                  onClick={handleCalibrateCondMeter}
                  style={{
                    width: "100%",
                    minWidth: 0,
                    border: "none",
                    cursor: "pointer",
                    padding: "4px 2px",
                    borderRadius: "6px",
                    fontSize: "8.5px",
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    background: condMeterState.calibrated ? "rgba(34, 197, 94, 0.2)" : "#34d399",
                    color: condMeterState.calibrated ? "#22c55e" : "#0f172a",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "2px",
                  }}
                >
                  {condMeterState.calibrated && <Check size={8} style={{ flexShrink: 0 }} />}
                  <span>Calibrate</span>
                </button>

                <button
                  onClick={handleWashCondCell}
                  style={{
                    width: "100%",
                    minWidth: 0,
                    border: "1px solid var(--glass-border)",
                    cursor: "pointer",
                    padding: "4px 2px",
                    borderRadius: "6px",
                    fontSize: "8.5px",
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    background: condMeterState.washed ? "rgba(34, 197, 94, 0.2)" : "var(--pill-bg)",
                    color: condMeterState.washed ? "#22c55e" : "var(--text-primary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "2px",
                  }}
                >
                  {condMeterState.washed && <Check size={8} style={{ flexShrink: 0 }} />}
                  <span>Wash</span>
                </button>
              </div>

              <button
                onClick={handleToggleDipCondCell}
                style={{
                  width: "100%",
                  border: condMeterState.dipped ? "1px solid rgba(34, 197, 94, 0.45)" : "1px solid rgba(251, 191, 36, 0.55)",
                  cursor: "pointer",
                  padding: "4px 6px",
                  borderRadius: "6px",
                  fontSize: "9.5px",
                  fontWeight: 800,
                  background: condMeterState.dipped ? "rgba(34, 197, 94, 0.16)" : "rgba(251, 191, 36, 0.16)",
                  color: condMeterState.dipped ? "#22c55e" : "#fbbf24",
                }}
              >
                {condMeterState.dipped ? "Cell Dipped ✓" : "Dip Cond. Cell"}
              </button>
            </div>
          </>
        )}

        {/* Digital Potentiometer Console + Dual Pt (+ Red) & Calomel (- Black) Electrodes (EXP-06) */}
        {showPotMeter && !showPhMeter && !showCondMeter && (
          <>
            <svg
              width="205"
              height="245"
              viewBox="0 0 205 245"
              style={{
                position: "absolute",
                left: "18px",
                bottom: "68px",
                zIndex: 14,
                pointerEvents: "none",
                overflow: "visible",
              }}
            >
              {/* Red Lead: Pt Indicator Electrode (+ Positive Terminal) */}
             <path
                d={
                  potMeterState.dipped
                    ? "M 26 175 C 26 55, 122 42, 126 139"
                    : "M 26 175 C 18 72, 78 42, 84 80"
                }
                fill="none"
                stroke={potMeterState.connected ? "#ef4444" : "rgba(239, 68, 68, 0.35)"}
                strokeWidth="2.2"
                strokeDasharray={potMeterState.connected ? undefined : "4 3"}
                strokeLinecap="round"
                style={{ transition: "all 0.35s ease" }}
              />

              {/* Black Lead: Saturated Calomel Reference Electrode (- Negative Terminal) */}
              <path
                d={
                  potMeterState.dipped
                    ? "M 42 175 C 44 63, 142 48, 146 139"
                    : "M 42 175 C 36 78, 98 48, 104 80"
                }
                fill="none"
                stroke={potMeterState.connected ? "#94a3b8" : "rgba(148, 163, 184, 0.3)"}
                strokeWidth="2.2"
                strokeDasharray={potMeterState.connected ? undefined : "4 3"}
                strokeLinecap="round"
                style={{ transition: "all 0.35s ease" }}
              />

              {/* Dual Electrode Pair (Pt Foil + Calomel Reference Barrel) */}
              <g
                transform={potMeterState.dipped ? "translate(120, 137)" : "translate(78, 78)"}
                style={{ transition: "transform 0.35s ease" }}
              >
                {/* Pt Indicator Electrode (+ Red) */}
                <rect x="2" y="0" width="8" height="13" rx="2" fill="#dc2626" stroke="#fca5a5" strokeWidth="0.9" />
                <rect
                  x="3"
                  y="13"
                  width="6"
                  height="86"
                  rx="2"
                  fill="rgba(254, 226, 226, 0.25)"
                  stroke="rgba(255, 255, 255, 0.78)"
                  strokeWidth="1.1"
                />
                <line x1="6" y1="15" x2="6" y2="96" stroke="#e2e8f0" strokeWidth="1.2" />
                <rect x="3.5" y="96" width="5" height="8" rx="0.8" fill="#cbd5e1" stroke="#f8fafc" strokeWidth="0.7" />

                {/* Calomel Reference Electrode (- Black) */}
                <rect x="22" y="0" width="9" height="13" rx="2" fill="#0f172a" stroke="#94a3b8" strokeWidth="0.9" />
                <rect
                  x="23"
                  y="13"
                  width="7"
                  height="88"
                  rx="2.5"
                  fill="rgba(226, 232, 240, 0.28)"
                  stroke="rgba(255, 255, 255, 0.78)"
                  strokeWidth="1.1"
                />
                <rect x="25" y="64" width="3" height="28" rx="1" fill="rgba(148, 163, 184, 0.75)" />
                <circle cx="26.5" cy="103" r="3" fill="#e2e8f0" />
              </g>
            </svg>

            <div
              className="apple-glass"
              style={{
                position: "absolute",
                left: "-18px",
                bottom: "42px",
                width: "130px",
                padding: "8px 9px",
                borderRadius: "14px",
                zIndex: 16,
                display: "flex",
                flexDirection: "column",
                gap: "5px",
                border: unswirledActive
                  ? "1px solid rgba(239, 68, 68, 0.6)"
                  : !potMeterState.dipped || !potMeterState.connected
                  ? "1px solid rgba(245, 158, 11, 0.5)"
                  : "1px solid rgba(245, 158, 11, 0.35)",
                boxShadow: "0 10px 24px rgba(0, 0, 0, 0.32)",
                boxSizing: "border-box",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: "8px", fontWeight: 800, color: "var(--text-muted)", letterSpacing: "0.03em" }}>
                  POTENTIOMETER
                </span>
                <div style={{ display: "flex", alignItems: "center", gap: "3px" }}>
                  <span
                    title="Pt (+ Red Terminal)"
                    style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#ef4444" }}
                  />
                  <span
                    title="Calomel (- Black Terminal)"
                    style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#0f172a", border: "1px solid #94a3b8" }}
                  />
                </div>
              </div>

              <div
                className="tabular-nums"
                style={{
                  background: "rgba(24, 16, 6, 0.92)",
                  border: `1px solid ${unswirledActive ? "rgba(239, 68, 68, 0.5)" : "rgba(245, 158, 11, 0.4)"}`,
                  borderRadius: "8px",
                  padding: "5px 4px",
                  textAlign: "center",
                  fontSize: unswirledActive ? "10px" : "11.5px",
                  fontWeight: 800,
                  color: unswirledActive
                    ? "#f87171"
                    : potMeterState.connected && potMeterState.dipped
                    ? "#f59e0b"
                    : "#fbbf24",
                  letterSpacing: "0.02em",
                  whiteSpace: "nowrap",
                }}
              >
                {potLcdReading}
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: "4px",
                  width: "100%",
                }}
              >
                <button
                  onClick={handleCalibratePotMeter}
                  style={{
                    width: "100%",
                    minWidth: 0,
                    border: "none",
                    cursor: "pointer",
                    padding: "4px 2px",
                    borderRadius: "6px",
                    fontSize: "8.5px",
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    background: potMeterState.calibrated ? "rgba(34, 197, 94, 0.2)" : "#f59e0b",
                    color: potMeterState.calibrated ? "#22c55e" : "#0f172a",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "2px",
                  }}
                >
                  {potMeterState.calibrated && <Check size={8} style={{ flexShrink: 0 }} />}
                  <span>Calibrate</span>
                </button>

                <button
                  onClick={handleConnectPotTerminals}
                  title="Connect Calomel to - Black and Pt to + Red"
                  style={{
                    width: "100%",
                    minWidth: 0,
                    border: "1px solid var(--glass-border)",
                    cursor: "pointer",
                    padding: "4px 2px",
                    borderRadius: "6px",
                    fontSize: "8.5px",
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    background: potMeterState.connected ? "rgba(34, 197, 94, 0.2)" : "var(--pill-bg)",
                    color: potMeterState.connected ? "#22c55e" : "var(--text-primary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "2px",
                  }}
                >
                  {potMeterState.connected && <Check size={8} style={{ flexShrink: 0 }} />}
                  <span>Connect</span>
                </button>
              </div>

              <button
                onClick={handleToggleDipPotElectrodes}
                style={{
                  width: "100%",
                  border: potMeterState.dipped ? "1px solid rgba(34, 197, 94, 0.45)" : "1px solid rgba(251, 191, 36, 0.55)",
                  cursor: "pointer",
                  padding: "4px 6px",
                  borderRadius: "6px",
                  fontSize: "9.5px",
                  fontWeight: 800,
                  background: potMeterState.dipped ? "rgba(34, 197, 94, 0.16)" : "rgba(251, 191, 36, 0.16)",
                  color: potMeterState.dipped ? "#22c55e" : "#fbbf24",
                }}
              >
                {potMeterState.dipped ? "Pt & Calomel Dipped ✓" : "Dip Electrodes"}
              </button>
            </div>
          </>
        )}
        {/* Optical Stand / Heating Base */}
        <div
          className="apple-glass"
          style={{
            position: "absolute",
            left: "50%",
            bottom: "28px",
            transform: "translateX(-50%)",
            width: "280px",
            height: "20px",
            borderRadius: "12px",
          }}
        />

        {/* Bunsen Burner Flame Animation under Flask when Ignited */}
        {showBurner && flask.burner_on && (
          <svg
            className="animate-flame"
            width="44"
            height="42"
            viewBox="0 0 44 42"
            style={{
              position: "absolute",
              left: "50%",
              marginLeft: "-22px",
              bottom: "44px",
              zIndex: 8,
              pointerEvents: "none",
            }}
          >
            <path d="M 22 2 C 32 16 38 28 22 40 C 6 28 12 16 22 2 Z" fill="rgba(56, 189, 248, 0.72)" />
            <path d="M 22 14 C 28 22 30 30 22 39 C 14 30 16 22 22 14 Z" fill="rgba(224, 242, 254, 0.95)" />
          </svg>
        )}

        {/* Burette Assembly */}
        {showBurette && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setHoverTarget("burette");
            }}
            onDragLeave={() => setHoverTarget(null)}
            onDrop={handleBuretteDrop}
            title="Drag titrant bottle here to fill burette"
            style={{
              position: "relative",
              zIndex: 10,
              marginBottom: "8px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <div
              className="apple-glass-pill"
              style={{
                padding: "3px 10px",
                fontSize: "10px",
                fontWeight: 700,
                color: buretteLoaded ? "var(--text-secondary)" : "#fbbf24",
                marginBottom: "4px",
                whiteSpace: "nowrap",
              }}
            >
              {buretteLoaded && buretteChem
                ? `${buretteChem.formula} (${buretteChem.default_concentration}${buretteChem.unit})`
                : "Empty Burette (Drag or Fill)"}
            </div>

            <GlassVessel
              type="burette"
              fillRatio={buretteFillRatio}
              liquidRgba={buretteChem?.rgba || "rgba(56, 189, 248, 0.35)"}
              buretteReadingMl={buretteUsedMl}
              snapHighlight={Boolean(draggedChem) && hoverTarget === "burette"}
            />

            {dropletKey > 0 && (
  <>
    <style>{`
      @keyframes valenceDropToLiquid {
        0% {
          transform: translateY(0px) scale(0.85);
          opacity: 0.95;
        }
        85% {
          opacity: 1;
        }
        100% {
          transform: translateY(var(--drop-dist, 150px)) scale(1.05);
          opacity: 0;
        }
      }
      .valence-drop-to-liquid {
        animation: valenceDropToLiquid 0.36s cubic-bezier(0.45, 0.05, 0.85, 0.45) forwards;
      }
    `}</style>
    <svg
      key={dropletKey}
      className="valence-drop-to-liquid"
      width="9"
      height="14"
      viewBox="0 0 14 20"
      style={{
        position: "absolute",
        left: "50%",
        marginLeft: "-2.5px",
        top: "354px",
        pointerEvents: "none",
        "--drop-dist": `${Math.max(
          40,
          22 +
            (useBeaker
              ? 204 - 142 * Math.pow(flaskFillRatio, 0.85)
              : 202 - 126 * Math.pow(flaskFillRatio, 0.72)) +
            (isSwirling ? -13 : 0)
        )}px`,
      }}
    >
      <path
        d="M 7 1 C 7 1 13 9 13 13.5 A 6 6 0 1 1 1 13.5 C 1 9 7 1 7 1 Z"
        fill={buretteChem?.rgba || "rgba(56, 189, 248, 0.85)"}
        stroke="rgba(255,255,255,0.85)"
        strokeWidth="1"
      />
    </svg>
  </>
)}
          </div>
        )}

        {/* Dropper Pipette (1, 3, or 5 Drops based on localDropper.count) */}
        {localDropper && (() => {
          const dropCount =
            localDropper.count === 5 ? 5 : localDropper.count === 3 ? 3 : 1;
          const dropDelays =
            dropCount === 5
              ? ["0.26s", "0.58s", "0.90s", "1.22s", "1.54s"]
              : dropCount === 3
              ? ["0.26s", "0.58s", "0.90s"]
              : ["0.22s"];
          const hoverDuration =
            dropCount === 5 ? "2.35s" : dropCount === 3 ? "1.6s" : "0.76s";

          return (
            <React.Fragment key={localDropper.key}>
              <div
                className="animate-dropper-hover"
                style={{
                  position: "absolute",
                  left: "50%",
                  marginLeft: "-16px",
                  top: "292px",
                  zIndex: 27,
                  pointerEvents: "none",
                  transformOrigin: "16px 84px",
                  animationDuration: hoverDuration,
                }}
              >
                <svg width="32" height="92" viewBox="0 0 32 92" fill="none">
                  <path
                    className="animate-bulb-squeeze"
                    d="M16 2 C10 2 7 8 7 15 C7 20 10 23 11 26 L21 26 C22 23 25 20 25 15 C25 8 22 2 16 2 Z"
                    fill="#1e293b"
                    stroke="#64748b"
                    strokeWidth="1.2"
                    style={
                      dropCount > 1
                        ? {
                            animationDuration: "0.32s",
                            animationIterationCount: dropCount,
                            animationDelay: "0.2s",
                          }
                        : undefined
                    }
                  />
                  <rect x="10" y="25" width="12" height="4" rx="1.5" fill="#94a3b8" />
                  <path
                    d="M12 29 H20 L18.5 68 L16.8 84 H15.2 L13.5 68 L12 29 Z"
                    fill="rgba(226, 232, 240, 0.22)"
                    stroke="rgba(255, 255, 255, 0.65)"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M13.2 46 H18.8 L17.8 68 L16.6 83 H15.4 L14.2 68 L13.2 46 Z"
                    fill={localDropper.chemical.rgba}
                  />
                </svg>
              </div>

              {dropDelays.map((delay, idx) => (
                <svg
                  key={idx}
                  className="animate-droplet"
                  width="9"
                  height="14"
                  viewBox="0 0 14 20"
                  style={{
                    position: "absolute",
                    left: "50%",
                    marginLeft: "-4.5px",
                    top: "372px",
                    zIndex: 27,
                    pointerEvents: "none",
                    opacity: 0,
                    animationDelay: delay,
                    animationFillMode: "forwards",
                  }}
                >
                  <path
                    d="M 7 1 C 7 1 13 9 13 13.5 A 6 6 0 1 1 1 13.5 C 1 9 7 1 7 1 Z"
                    fill={localDropper.chemical.rgba}
                    stroke="rgba(255,255,255,0.85)"
                    strokeWidth="1"
                  />
                </svg>
              ))}
            </React.Fragment>
          );
        })()}

        {/* Pouring Bottle Animation */}
        {pouringState && (
          <React.Fragment key={pouringState.key}>
            <div
              className="animate-bottle-pour"
              style={{
                position: "absolute",
                left: "50%",
                marginLeft: "16px",
                top: "307px",
                zIndex: 26,
                pointerEvents: "none",
                "--pour-start-x": `${pouringState.startX}px`,
                "--pour-start-y": `${pouringState.startY}px`,
              }}
            >
              <ReagentBottle chemical={pouringState.chemical} size="md" tilted />
            </div>

            <svg
              width="70"
              height="220"
              viewBox="0 0 70 220"
              style={{
                position: "absolute",
                left: "50%",
                marginLeft: "-20px",
                top: "350px",
                zIndex: 25,
                pointerEvents: "none",
                overflow: "visible",
              }}
            >
              <defs>
                <linearGradient id="pour-stream-taper" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={pouringState.chemical.rgba} stopOpacity="0.95" />
                  <stop offset="100%" stopColor={pouringState.chemical.rgba} stopOpacity="0.78" />
                </linearGradient>
              </defs>

              <path
                className="animate-pour-stream"
                d={`M 36 4 Q 22 24 20 ${streamEndY}`}
                fill="none"
                stroke="url(#pour-stream-taper)"
                strokeWidth="4.2"
                strokeLinecap="round"
              />

              <g transform={`translate(20, ${streamEndY})`}>
                <ellipse
                  className="animate-ripple"
                  cx="0"
                  cy="0"
                  rx="6"
                  ry="2"
                  fill="none"
                  stroke="rgba(255,255,255,0.92)"
                  strokeWidth="1.8"
                />
                <circle className="animate-splash-1" cx="-3" cy="-2" r="2.6" fill={pouringState.chemical.rgba} />
                <circle className="animate-splash-2" cx="3" cy="-2" r="2.6" fill={pouringState.chemical.rgba} />
                <circle className="animate-splash-3" cx="-1" cy="-3" r="2.0" fill="rgba(255,255,255,0.88)" />
                <circle className="animate-splash-4" cx="2" cy="-3" r="2.0" fill="rgba(255,255,255,0.88)" />
              </g>
            </svg>
          </React.Fragment>
        )}

        {/* Reaction Vessel (Beaker for EXP-03/04/06, Conical Flask for Titration/General) */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setHoverTarget("flask");
          }}
          onDragLeave={() => setHoverTarget(null)}
          onDrop={handleFlaskDrop}
          onClick={handleToggleSwirl}
          title="Click vessel to toggle continuous swirl • Drag reagent bottle here to pour"
          style={{
            position: "relative",
            zIndex: 10,
            cursor: "pointer",
            display: "flex",
            justifyContent: "center",
            marginBottom: flask.burner_on ? "18px" : "0px",
            transition: "margin-bottom 0.25s ease",
          }}
        >
          <GlassVessel
          type={useBeaker ? "beaker" : "flask"}
          fillRatio={flaskFillRatio}
          liquidRgba={flask.liquid_rgba}
          secondaryRgba={mergeColor || externalMergeRgba}
          precipitate={flask.precipitate}
          precipitateRgba={flask.precipitate_rgba}
          precipitateAmount={
            flask.precipitate_amount ??
            (flask.precipitate ? Math.min(1, Math.max(0.08, buretteUsedMl / 10.0)) : 0)
          }
  swirling={isSwirling}
  snapHighlight={Boolean(draggedChem) && hoverTarget === "flask"}
/>

          {rippleKey > 0 && flaskFillRatio > 0.01 && (
  <svg
    key={rippleKey}
    width="140"
    height="4"
    viewBox="0 0 140 4"
    style={{
      position: "absolute",
      left: "50%",
      transform: "translateX(-50%)",
      top: `${
        (useBeaker
          ? 204 - 142 * Math.pow(flaskFillRatio, 0.85)
          : 202 - 126 * Math.pow(flaskFillRatio, 0.72)) - 4
      }px`,
      pointerEvents: "none",
      overflow: "visible",
    }}
  >
    <ellipse
      className="animate-ripple"
      cx="70"
      cy="2"
      rx="18"
      ry="1.4"
      fill="rgba(255, 255, 255, 0.16)"
      stroke="rgba(255, 255, 255, 0.96)"
      strokeWidth="1.5"
    />
    <ellipse
      className="animate-ripple"
      cx="70"
      cy="2"
      rx="10"
      ry="0.9"
      fill="none"
      stroke="rgba(125, 211, 252, 0.95)"
      strokeWidth="1.2"
    />
  </svg>
)}
        </div>
      </div>

{/* Floating Endpoint / Next-Part Notification Above Bottom Dock */}
      {showCompletionPopup && (
        <>
          <style>{`
            @keyframes valencePopupIn {
              0% { opacity: 0; transform: translate(-50%, 8px) scale(0.97); }
              100% { opacity: 1; transform: translate(-50%, 0px) scale(1); }
            }
          `}</style>
          <div
            className="apple-glass-pill"
            style={{
              position: "fixed",
              bottom: "58px",
              left: "50%",
              transform: "translateX(-50%)",
              zIndex: 42,
              padding: "6px 8px 6px 12px",
              borderRadius: "14px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
              maxWidth: "min(500px, 48vw)",
              background: "rgba(15, 23, 42, 0.88)",
              backdropFilter: "blur(18px)",
              WebkitBackdropFilter: "blur(18px)",
              border: "1px solid rgba(56, 189, 248, 0.38)",
              boxShadow:
                "0 12px 30px rgba(2, 6, 23, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.08)",
              animation: "valencePopupIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards",
            }}
          >
            {/* Status Icon */}
            <div
              style={{
                width: "24px",
                height: "24px",
                borderRadius: "8px",
                background: "rgba(56, 189, 248, 0.14)",
                border: "1px solid rgba(56, 189, 248, 0.35)",
                display: "grid",
                placeItems: "center",
                flexShrink: 0,
              }}
            >
              <CheckCircle2 size={14} color="var(--accent)" />
            </div>

            {/* Crisp Title Only */}
            <div
              className="tabular-nums"
              style={{
                fontSize: "11px",
                fontWeight: 800,
                color: "var(--text-primary)",
                letterSpacing: "0.01em",
                whiteSpace: "nowrap",
              }}
            >
              {completionPopup.title}
            </div>

            {/* Primary Cyan CTA (auto-logs & moves / opens report) */}
            {completionPopup.onCta && (
              <button
                onClick={completionPopup.onCta}
                style={{
                  border: "none",
                  cursor: "pointer",
                  padding: "6px 11px",
                  borderRadius: "9px",
                  fontSize: "10.5px",
                  fontWeight: 800,
                  background: "var(--accent)",
                  color: "#0f172a",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                  boxShadow: "0 2px 10px rgba(56, 189, 248, 0.28)",
                }}
              >
                <span>{completionPopup.ctaLabel}</span>
                <ArrowRight size={12} />
              </button>
            )}

            </div>
        </>
      )}
      
      {/* Bottom Floating Single-Row Responsive Control Dock */}
      <div className="apple-glass-pill valence-bottom-dock">
        {showBurette && (
          <>
            {isStepIncrementExp ? (
              <button
                onClick={() => triggerDropVisuals(isExp06 ? 0.5 : 3.0)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  border: "none",
                  cursor: "pointer",
                  padding: "5px 11px",
                  borderRadius: "999px",
                  fontSize: "11px",
                  fontWeight: 700,
                  background: buretteLoaded ? "var(--accent)" : "var(--pill-bg)",
                  color: buretteLoaded ? "#0f172a" : "var(--text-muted)",
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                }}
              >
                <Droplets size={12} />
                <span>{isExp06 ? "+0.5 mL" : "+3.0 mL"}</span>
              </button>
            ) : (
              <>
                <button
                  onClick={() => triggerDropVisuals(0.05)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                    border: "none",
                    cursor: "pointer",
                    padding: "5px 9px",
                    borderRadius: "999px",
                    fontSize: "11px",
                    fontWeight: 700,
                    background: buretteLoaded ? "var(--accent)" : "var(--pill-bg)",
                    color: buretteLoaded ? "#0f172a" : "var(--text-muted)",
                    flexShrink: 0,
                    whiteSpace: "nowrap",
                  }}
                >
                  <Droplets size={12} />
                  <span>1 Drop (0.05 mL)</span>
                </button>

                <button
                  onClick={() => triggerDropVisuals(1.0)}
                  style={{
                    border: "1px solid var(--glass-border)",
                    cursor: "pointer",
                    padding: "5px 9px",
                    borderRadius: "999px",
                    fontSize: "11px",
                    fontWeight: 600,
                    background: "var(--pill-bg)",
                    color: buretteLoaded ? "var(--text-primary)" : "var(--text-muted)",
                    flexShrink: 0,
                    whiteSpace: "nowrap",
                  }}
                >
                  +1.0 mL
                </button>

                <button
                  onClick={toggleAutoDrip}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                    border: "1px solid var(--glass-border)",
                    cursor: "pointer",
                    padding: "5px 9px",
                    borderRadius: "999px",
                    fontSize: "11px",
                    fontWeight: 600,
                    background: autoDripping ? "rgba(239, 68, 68, 0.22)" : "var(--pill-bg)",
                    color: autoDripping ? "#f87171" : buretteLoaded ? "var(--text-primary)" : "var(--text-muted)",
                    flexShrink: 0,
                    whiteSpace: "nowrap",
                  }}
                >
                  {autoDripping ? <Square size={10} /> : <Play size={10} />}
                  <span>{autoDripping ? "Stop" : "Drip Stream"}</span>
                </button>
              </>
            )}
          </>
        )}

        <button
          onClick={handleToggleSwirl}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
            border: unswirledActive
              ? "1px solid rgba(251, 191, 36, 0.7)"
              : "1px solid var(--glass-border)",
            cursor: "pointer",
            padding: "5px 9px",
            borderRadius: "999px",
            fontSize: "11px",
            fontWeight: 700,
            background: isSwirling
              ? "var(--accent-soft)"
              : unswirledActive
              ? "rgba(251, 191, 36, 0.2)"
              : "var(--pill-bg)",
            color: isSwirling ? "var(--accent)" : unswirledActive ? "#fbbf24" : "var(--text-primary)",
            flexShrink: 0,
            whiteSpace: "nowrap",
          }}
        >
          <RefreshCw size={11} className={isSwirling ? "animate-spin" : ""} />
          <span>{isSwirling ? "Swirling (Stop)" : unswirledActive ? "Swirl (Required)" : "Swirl"}</span>
        </button>

        {!isStepIncrementExp && !hideBunsenBurner && (
          <button
            onClick={() => onToggleBurner(!flask.burner_on, 20.0)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              border: "1px solid var(--glass-border)",
              cursor: "pointer",
              padding: "5px 9px",
              borderRadius: "999px",
              fontSize: "11px",
              fontWeight: 700,
              background: flask.burner_on ? "rgba(249, 115, 22, 0.22)" : "var(--pill-bg)",
              color: flask.burner_on ? "#fb923c" : "var(--text-primary)",
              flexShrink: 0,
              whiteSpace: "nowrap",
            }}
          >
            <Flame size={11} />
            <span>{flask.burner_on ? `Burner (${flask.temperature_c}°C)` : "Bunsen Burner"}</span>
          </button>
          )}
        {showBurette && (
          <button
            onClick={handleLogClick}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              border: "none",
              cursor: "pointer",
              padding: "5px 9px",
              borderRadius: "999px",
              fontSize: "11px",
              fontWeight: 700,
              background: "var(--accent-soft)",
              color: "var(--accent)",
              flexShrink: 0,
              whiteSpace: "nowrap",
            }}
          >
            <BookmarkCheck size={12} />
            <span>Log {buretteUsedMl.toFixed(2)} mL</span>
          </button>
        )}

        {/* Dedicated Spaced Reset Button */}
        <div style={{ width: "1px", height: "16px", background: "var(--glass-border)", margin: "0 1px", flexShrink: 0 }} />
        <button
          onClick={() => {
            setDismissedBannerId(null);
            handleFullReset();
          }}
          title="Empty flask, rinse burette, and reset experiment"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
            border: "1px solid rgba(239, 68, 68, 0.38)",
            cursor: "pointer",
            padding: "5px 10px",
            borderRadius: "999px",
            fontSize: "11px",
            fontWeight: 700,
            background: "rgba(239, 68, 68, 0.14)",
            color: "#f87171",
            flexShrink: 0,
            whiteSpace: "nowrap",
          }}
        >
          <RotateCcw size={11} />
          <span>Reset</span>
        </button>
      </div>
    </main>
  );
}