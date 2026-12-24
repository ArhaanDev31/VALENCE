import React, { useState, useEffect, useRef } from "react";
import ReagentBottle from "./ReagentBottle.jsx";
import {
  Droplets,
  RotateCcw,
  BookmarkCheck,
  Activity,
  Maximize2,
  Minimize2,
  ArrowLeftRight,
  ArrowRight,
  Check,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
} from "lucide-react";

export const COLORIMETER_FILTERS = [
  { wl: 400, name: "Violet", hex: "#8b5cf6", weight: 0.14 },
  { wl: 420, name: "Indigo", hex: "#6366f1", weight: 0.24 },
  { wl: 470, name: "Blue", hex: "#3b82f6", weight: 0.35 },
  { wl: 500, name: "Cyan", hex: "#06b6d4", weight: 0.57 },
  { wl: 530, name: "Green", hex: "#22c55e", weight: 1.0 },
  { wl: 620, name: "Orange", hex: "#f97316", weight: 0.21 },
  { wl: 660, name: "Red", hex: "#ef4444", weight: 0.16 },
  { wl: 700, name: "Deep Red", hex: "#991b1b", weight: 0.08 },
];

export const INITIAL_EXP05_STATE = {
  part: "A", // "A" | "B" | "C"
  kmno4BuretteFilled: false,
  waterBuretteFilled: false,
  activeBeakerIdx: 0,
  activeStation: "kmno4", // "kmno4" | "water"
  beakers: [
    { id: 1, targetConc: 0.002, targetKmno4: 2, targetWater: 8, kmno4Ml: 0, waterMl: 0 },
    { id: 2, targetConc: 0.004, targetKmno4: 4, targetWater: 6, kmno4Ml: 0, waterMl: 0 },
    { id: 3, targetConc: 0.006, targetKmno4: 6, targetWater: 4, kmno4Ml: 0, waterMl: 0 },
    { id: 4, targetConc: 0.008, targetKmno4: 8, targetWater: 2, kmno4Ml: 0, waterMl: 0 },
    { id: 5, targetConc: 0.01, targetKmno4: 10, targetWater: 0, kmno4Ml: 0, waterMl: 0 },
  ],
  unknownLoaded: false,
  powerOn: false,
  wavelength: 400,
  zeroedWavelengths: {},
  cuvetteSample: "none", // "none" | "blank" | "0.002".."0.010" | "unknown"
  lambdaLogs: [],
  beerLogs: [],
};

export function isBeakerPrepared(b) {
  return b.kmno4Ml === b.targetKmno4 && b.waterMl === b.targetWater;
}

export function getSampleConc(sampleKey, unknownConc) {
  if (sampleKey === "blank" || sampleKey === "none") return 0;
  if (sampleKey === "unknown") return unknownConc;
  return parseFloat(sampleKey) || 0;
}

export function computeColorimeterReading(sampleKey, wavelength, unknownConc) {
  if (sampleKey === "none" || sampleKey === "blank") {
    return { absorbance: 0.0, transmittance: 100.0 };
  }
  const conc = getSampleConc(sampleKey, unknownConc);
  const filter =
    COLORIMETER_FILTERS.find((f) => f.wl === wavelength) || COLORIMETER_FILTERS[4];
  const absorbance = Number(Math.min(1.95, conc * 82.0 * filter.weight).toFixed(3));
  const transmittance = Number((100 * Math.pow(10, -absorbance)).toFixed(1));
  return { absorbance, transmittance };
}

export function computeBeerCalibration(beerLogs) {
  const known = (beerLogs || []).filter((r) => !r.isUnknown && r.conc > 0);
  const unk = (beerLogs || []).find((r) => r.isUnknown);
  if (known.length < 2) return null;

  let sumCA = 0;
  let sumCC = 0;
  for (const r of known) {
    sumCA += r.conc * r.absorbance;
    sumCC += r.conc * r.conc;
  }
  const slope = sumCC > 0 ? sumCA / sumCC : 82.0;
  const estUnknownConc = unk ? Number((unk.absorbance / slope).toFixed(5)) : null;
  return { slope, estUnknownConc, unkAbs: unk?.absorbance ?? null };
}

function kmno4Shade(conc) {
  if (conc <= 0) return "rgba(186, 230, 253, 0.34)";
  const alpha = Math.min(0.95, 0.24 + (conc / 0.01) * 0.7);
  return `rgba(176, 28, 152, ${alpha.toFixed(2)})`;
}

function kmno4MeniscusShade(conc) {
  if (conc <= 0) return "rgba(224, 242, 254, 0.6)";
  return "rgba(245, 208, 254, 0.55)";
}

/* ==================== NON-OVERLAPPING LIVE GRAPH CARD ==================== */
function ColorimetryGraphWindow({ mode, lambdaLogs, beerLogs, isMobile }) {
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
    }, 220);
  };

  useEffect(() => {
    if (!maximized) return;
    const onKey = (e) => {
      if (e.key === "Escape") handleCloseMax();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [maximized, closingModal]);

  const isLambda = mode === "B";
  const sortedLambda = [...(lambdaLogs || [])].sort((a, b) => a.wavelength - b.wavelength);
  const peakLambda =
    sortedLambda.length > 0
      ? sortedLambda.reduce(
          (best, cur) => (cur.absorbance > best.absorbance ? cur : best),
          sortedLambda[0]
        )
      : null;

  const knownBeer = [...(beerLogs || [])]
    .filter((r) => !r.isUnknown)
    .sort((a, b) => a.conc - b.conc);
  const calib = computeBeerCalibration(beerLogs);

  const toMiniX = (val) =>
    isLambda ? 28 + ((val - 400) / 300) * 160 : 28 + (val / 0.01) * 160;
  const toMiniY = (abs) => 148 - (Math.max(0, Math.min(1.0, abs)) / 1.0) * 124;

  const miniPts = isLambda
    ? sortedLambda.map((p) => ({ x: toMiniX(p.wavelength), y: toMiniY(p.absorbance) }))
    : knownBeer.map((p) => ({ x: toMiniX(p.conc), y: toMiniY(p.absorbance) }));
  const miniPoly = miniPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  const cellPx = 28;
  const numCols = isLambda ? 12 : 10;
  const numRows = 10;
  const padL = 48;
  const padR = 22;
  const padT = 20;
  const padB = 42;
  const plotW = numCols * cellPx;
  const plotH = numRows * cellPx;
  const vbW = padL + plotW + padR;
  const vbH = padT + plotH + padB;

  const toMaxX = (val) =>
    isLambda ? padL + ((val - 400) / 300) * plotW : padL + (val / 0.01) * plotW;
  const toMaxY = (abs) =>
    padT + plotH - (Math.max(0, Math.min(1.0, abs)) / 1.0) * plotH;

  const maxPts = isLambda
    ? sortedLambda.map((p) => ({ x: toMaxX(p.wavelength), y: toMaxY(p.absorbance) }))
    : knownBeer.map((p) => ({ x: toMaxX(p.conc), y: toMaxY(p.absorbance) }));
  const maxPoly = maxPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <>
      <div
        className="apple-glass"
        style={{
          width: isMobile ? "100%" : "clamp(182px, 15.8vw, 214px)",
          height: isMobile ? "170px" : "212px",
          flexShrink: 0,
          borderRadius: "16px",
          padding: "9px 10px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          boxShadow: "0 10px 26px rgba(0, 0, 0, 0.28)",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "4px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "5px", minWidth: 0 }}>
            <Activity size={12} color="#e879f9" style={{ flexShrink: 0 }} />
            <span
              style={{
                fontSize: "10px",
                fontWeight: 800,
                color: "var(--text-primary)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {isLambda ? "Abs vs λ" : "Abs vs Conc"}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "4px", flexShrink: 0 }}>
            <span
              className="tabular-nums"
              style={{
                fontSize: "8.5px",
                fontWeight: 700,
                padding: "1px 5px",
                borderRadius: "999px",
                background: "rgba(232, 121, 249, 0.16)",
                color: "#e879f9",
              }}
            >
              {isLambda ? sortedLambda.length : (beerLogs || []).length} pts
            </span>
            <button
              onClick={handleOpenMax}
              title="Maximize graph paper view"
              style={{
                border: "1px solid var(--glass-border)",
                background: "var(--pill-bg)",
                color: "var(--text-primary)",
                width: "21px",
                height: "21px",
                borderRadius: "6px",
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
              }}
            >
              <Maximize2 size={10} />
            </button>
          </div>
        </div>

        <svg width="100%" height="100%" viewBox="0 0 198 164" style={{ flex: 1, minHeight: 0 }}>
          {[0, 0.5, 1.0].map((aTick) => {
            const y = toMiniY(aTick);
            return (
              <g key={aTick}>
                <line
                  x1="28"
                  y1={y}
                  x2="188"
                  y2={y}
                  stroke="rgba(148, 163, 184, 0.2)"
                  strokeWidth="0.9"
                  strokeDasharray={aTick === 0.5 ? "3 3" : undefined}
                />
                <text
                  x="23"
                  y={y + 3}
                  textAnchor="end"
                  fontSize="7.5"
                  fill="var(--text-muted)"
                  fontWeight="700"
                >
                  {aTick.toFixed(1)}
                </text>
              </g>
            );
          })}

          <line x1="28" y1="24" x2="28" y2="148" stroke="rgba(148, 163, 184, 0.55)" strokeWidth="1.2" />
          <line x1="28" y1="148" x2="188" y2="148" stroke="rgba(148, 163, 184, 0.55)" strokeWidth="1.2" />

          {(isLambda ? [400, 530, 700] : [0, 0.005, 0.01]).map((tick, i) => (
            <text
              key={i}
              x={toMiniX(tick)}
              y="159"
              textAnchor="middle"
              fontSize="7.5"
              fill="var(--text-muted)"
              fontWeight="700"
            >
              {isLambda ? tick : tick === 0 ? "0" : tick.toFixed(3)}
            </text>
          ))}

          {isLambda && peakLambda && (
            <line
              x1={toMiniX(peakLambda.wavelength)}
              y1="24"
              x2={toMiniX(peakLambda.wavelength)}
              y2="148"
              stroke="#22c55e"
              strokeWidth="1.3"
              strokeDasharray="3 2"
            />
          )}

          {!isLambda && calib && calib.estUnknownConc !== null && (
            <g>
              <line
                x1="28"
                y1={toMiniY(calib.unkAbs)}
                x2={toMiniX(calib.estUnknownConc)}
                y2={toMiniY(calib.unkAbs)}
                stroke="#fbbf24"
                strokeWidth="1.2"
                strokeDasharray="3 2"
              />
              <line
                x1={toMiniX(calib.estUnknownConc)}
                y1={toMiniY(calib.unkAbs)}
                x2={toMiniX(calib.estUnknownConc)}
                y2="148"
                stroke="#fbbf24"
                strokeWidth="1.2"
                strokeDasharray="3 2"
              />
              <circle
                cx={toMiniX(calib.estUnknownConc)}
                cy={toMiniY(calib.unkAbs)}
                r="3.4"
                fill="#fbbf24"
              />
            </g>
          )}

          {miniPts.length >= 2 && (
            <polyline
              fill="none"
              stroke="#e879f9"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={miniPoly}
            />
          )}

          {miniPts.map((pt, idx) => (
            <circle
              key={idx}
              cx={pt.x}
              cy={pt.y}
              r="3"
              fill="#e879f9"
              stroke="#0f172a"
              strokeWidth="1"
            />
          ))}
        </svg>

        <div
          className="tabular-nums"
          style={{
            fontSize: "9px",
            fontWeight: 700,
            color: (isLambda ? peakLambda : calib?.estUnknownConc)
              ? "#22c55e"
              : "var(--text-muted)",
            textAlign: "center",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {isLambda
            ? peakLambda
              ? `λmax ${peakLambda.wavelength} nm (${peakLambda.absorbance})`
              : "Log filters to plot"
            : calib?.estUnknownConc
            ? `Unk: ${calib.estUnknownConc.toFixed(4)} M`
            : "Log standards + unk"}
        </div>
      </div>

      {maximized && (
        <div
          onClick={handleCloseMax}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(2, 6, 23, 0.84)",
            backdropFilter: "blur(5px)",
            zIndex: 60,
            animation: closingModal
              ? "colGraphBackdropOut 0.22s ease forwards"
              : "colGraphBackdropIn 0.24s ease forwards",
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
              border: "1px solid rgba(232, 121, 249, 0.42)",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.72)",
              animation: closingModal
                ? "colGraphMin 0.22s ease forwards"
                : "colGraphMax 0.28s cubic-bezier(0.22, 1, 0.36, 1) forwards",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                <Activity size={14} color="#e879f9" />
                <span style={{ fontSize: "12.5px", fontWeight: 800, color: "var(--text-primary)" }}>
                  {isLambda
                    ? "Selection of λmax (Absorbance vs. Wavelength)"
                    : "Beer-Lambert Calibration Curve (A vs. C)"}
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
                    background: "rgba(6, 20, 28, 0.9)",
                    border: "1px solid rgba(232, 121, 249, 0.35)",
                    color: "#e2e8f0",
                    display: "flex",
                    alignItems: "center",
                    gap: "7px",
                  }}
                >
                  <span style={{ color: "#e879f9", fontWeight: 800 }}>Scale:</span>
                  <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.25 }}>
                    <span>{isLambda ? "X-axis: 1 cm = 25 nm" : "X-axis: 1 cm = 0.001 M"}</span>
                    <span>Y-axis: 1 cm = 0.10 O.D.</span>
                  </div>
                </div>

                <button
                  onClick={handleCloseMax}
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
              <svg
                width="100%"
                height="100%"
                viewBox={`0 0 ${vbW} ${vbH}`}
                preserveAspectRatio="xMidYMid meet"
              >
                {Array.from({ length: numCols + 1 }).map((_, i) => {
                  const x = padL + i * cellPx;
                  const labelVal = isLambda ? 400 + i * 25 : i * 0.001;
                  return (
                    <g key={`x-${i}`}>
                      <line
                        x1={x}
                        y1={padT}
                        x2={x}
                        y2={padT + plotH}
                        stroke={i === 0 ? "rgba(148,163,184,0.8)" : "rgba(45,212,191,0.22)"}
                        strokeWidth={i === 0 ? "1.6" : "0.9"}
                      />
                      {i % 2 === 0 && (
                        <text
                          x={x}
                          y={padT + plotH + 15}
                          textAnchor="middle"
                          fontSize="9.5"
                          fill="#cbd5e1"
                          fontWeight="700"
                        >
                          {isLambda ? labelVal : labelVal === 0 ? "0" : labelVal.toFixed(3)}
                        </text>
                      )}
                    </g>
                  );
                })}

                {Array.from({ length: numRows + 1 }).map((_, i) => {
                  const y = padT + plotH - i * cellPx;
                  return (
                    <g key={`y-${i}`}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={padL + plotW}
                        y2={y}
                        stroke={i === 0 ? "rgba(148,163,184,0.8)" : "rgba(45,212,191,0.22)"}
                        strokeWidth={i === 0 ? "1.6" : "0.9"}
                      />
                      <text
                        x={padL - 7}
                        y={y + 3.5}
                        textAnchor="end"
                        fontSize="9.5"
                        fill="#cbd5e1"
                        fontWeight="700"
                      >
                        {(i * 0.1).toFixed(1)}
                      </text>
                    </g>
                  );
                })}

                <text
                  x={padL + plotW / 2}
                  y={vbH - 6}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#e879f9"
                  fontWeight="800"
                >
                  {isLambda ? "Wavelength λ (nm)" : "Concentration of KMnO4 (M)"}
                </text>
                <text
                  x={14}
                  y={padT + plotH / 2}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#e879f9"
                  fontWeight="800"
                  transform={`rotate(-90, 14, ${padT + plotH / 2})`}
                >
                  Absorbance (O.D.)
                </text>

                {isLambda && peakLambda && (
                  <g>
                    <line
                      x1={toMaxX(peakLambda.wavelength)}
                      y1={padT}
                      x2={toMaxX(peakLambda.wavelength)}
                      y2={padT + plotH}
                      stroke="#22c55e"
                      strokeWidth="1.6"
                      strokeDasharray="5 3"
                    />
                    <text
                      x={toMaxX(peakLambda.wavelength)}
                      y={padT + 13}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#86efac"
                      fontWeight="800"
                    >
                      λmax = {peakLambda.wavelength} nm
                    </text>
                  </g>
                )}

                {!isLambda && calib && (
                  <line
                    x1={toMaxX(0)}
                    y1={toMaxY(0)}
                    x2={toMaxX(0.01)}
                    y2={toMaxY(Math.min(1.0, calib.slope * 0.01))}
                    stroke="rgba(232, 121, 249, 0.45)"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                  />
                )}

                {!isLambda && calib && calib.estUnknownConc !== null && (
                  <g>
                    <line
                      x1={padL}
                      y1={toMaxY(calib.unkAbs)}
                      x2={toMaxX(calib.estUnknownConc)}
                      y2={toMaxY(calib.unkAbs)}
                      stroke="#fbbf24"
                      strokeWidth="1.6"
                      strokeDasharray="5 3"
                    />
                    <line
                      x1={toMaxX(calib.estUnknownConc)}
                      y1={toMaxY(calib.unkAbs)}
                      x2={toMaxX(calib.estUnknownConc)}
                      y2={padT + plotH}
                      stroke="#fbbf24"
                      strokeWidth="1.6"
                      strokeDasharray="5 3"
                    />
                    <circle
                      cx={toMaxX(calib.estUnknownConc)}
                      cy={toMaxY(calib.unkAbs)}
                      r="5"
                      fill="#fbbf24"
                      stroke="#0f172a"
                      strokeWidth="1.5"
                    />
                  </g>
                )}

                {maxPts.length >= 2 && (
                  <polyline
                    fill="none"
                    stroke="#e879f9"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={maxPoly}
                  />
                )}

                {maxPts.map((pt, idx) => (
                  <circle
                    key={idx}
                    cx={pt.x}
                    cy={pt.y}
                    r="4.2"
                    fill="#e879f9"
                    stroke="#0f172a"
                    strokeWidth="1.4"
                  />
                ))}
              </svg>
            </div>

            {(isLambda ? peakLambda : calib?.estUnknownConc) && (
              <div
                className="tabular-nums"
                style={{
                  marginTop: "6px",
                  textAlign: "center",
                  fontSize: "11px",
                  fontWeight: 800,
                  color: "#22c55e",
                }}
              >
                {isLambda
                  ? `Selected λmax = ${peakLambda.wavelength} nm (Peak Absorbance = ${peakLambda.absorbance.toFixed(3)} O.D.)`
                  : `Unknown KMnO4 Concentration = ${calib.estUnknownConc.toFixed(4)} M (from A = ${calib.unkAbs.toFixed(3)})`}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/* ==================== SVG REAGENT BOTTLE POURING STREAM ==================== */
function SvgPourBottle({ x, y, liquidColor, label, streamLen = 28 }) {
  const chemObj = {
    name: label,
    formula: label,
    rgba: liquidColor,
    category: label === "H2O" ? "solvent" : label === "UNK" ? "analyte" : "oxidizer",
  };
  return (
    <g transform={`translate(${x}, ${y})`} style={{ pointerEvents: "none" }}>
      <foreignObject x="27" y="-60" width="64" height="64" style={{ overflow: "visible" }}>
        <div
          className="col-svg-pour-down"
          style={{
            width: "fit-content",
            transformBox: "fill-box",
            transformOrigin: "100% 100%",
          }}
        >
          <ReagentBottle chemical={chemObj} size="sm" />
        </div>
      </foreignObject>
      <line
        className="col-svg-stream"
        x1="0"
        y1="0"
        x2="0"
        y2={streamLen}
        stroke={liquidColor}
        strokeWidth="3.6"
        strokeLinecap="round"
      />
    </g>
  );
}

/* ==================== PART A: REALISTIC DOUBLE-BURETTE STAND ==================== */
function PartADilutionBench({
  kmno4BuretteFilled,
  waterBuretteFilled,
  burettePourAnim,
  beakers,
  activeBeakerIdx,
  activeStation,
  dropPulse,
  stopcockOpen,
  flaskSwitchKey,
  onSelectStation,
  onSelectBeaker,
}) {
  const activeBeaker = beakers[activeBeakerIdx] || beakers[0];
  const currentTotalMl = activeBeaker.kmno4Ml + activeBeaker.waterMl;
  const currentConc =
    currentTotalMl > 0 ? (activeBeaker.kmno4Ml * 0.01) / currentTotalMl : 0;
  const prepared = isBeakerPrepared(activeBeaker);

  const totalKmno4Used = beakers.reduce((sum, b) => sum + b.kmno4Ml, 0);
  const totalWaterUsed = beakers.reduce((sum, b) => sum + b.waterMl, 0);

  const kmno4TopY = 46 + totalKmno4Used * 2.4;
  const waterTopY = 46 + totalWaterUsed * 2.4;

  const beakerOffsetX = activeStation === "kmno4" ? 0 : 230;
  const liquidH = (currentTotalMl / 10) * 44;
  const liquidTopY = 266 - liquidH;

  const renderBurette = ({
    cx,
    filled,
    usedMl,
    liquidTopY: liqY,
    liquidColor,
    handleColor,
    label,
    sub,
    isActive,
    stationKey,
  }) => {
    const isTurning = isActive && stopcockOpen;
    const isPouringHere = burettePourAnim?.station === stationKey;

    return (
      <g onClick={() => onSelectStation(stationKey)} style={{ cursor: "pointer" }}>
        {isActive && (
          <rect
            x={cx - 12}
            y="24"
            width="24"
            height="176"
            rx="10"
            fill={handleColor}
            fillOpacity="0.06"
          />
        )}

        {/* Flared Funnel Rim */}
        <path
          d={`M ${cx - 12} 28 Q ${cx - 8} 32 ${cx - 8} 38 L ${cx + 8} 38 Q ${cx + 8} 32 ${cx + 12} 28 Z`}
          fill="url(#cb-glass-tube)"
          stroke="rgba(226, 232, 240, 0.72)"
          strokeWidth="1.2"
        />

        {/* Cylindrical 50 mL Borosilicate Body */}
        <rect
          x={cx - 8}
          y="38"
          width="16"
          height="130"
          fill="url(#cb-glass-tube)"
          stroke="rgba(226, 232, 240, 0.68)"
          strokeWidth="1.25"
        />

        {/* Liquid Column */}
        {filled && (
          <g>
            <rect
              x={cx - 6.8}
              y={liqY}
              width="13.6"
              height={Math.max(4, 168 - liqY)}
              fill={liquidColor}
              style={{ transition: "all 0.35s ease" }}
            />
            <path
              d={`M ${cx - 6.8} ${liqY} Q ${cx} ${liqY + 2.8} ${cx + 6.8} ${liqY}`}
              fill="none"
              stroke="rgba(255,255,255,0.72)"
              strokeWidth="1.2"
              style={{ transition: "all 0.35s ease" }}
            />
          </g>
        )}

        {/* Precision Graduation Marks (0 to 50 mL) */}
        {Array.from({ length: 26 }).map((_, i) => {
          const ml = i * 2;
          const y = 46 + ml * 2.4;
          const isMajor = ml % 10 === 0;
          return (
            <g key={ml}>
              <line
                x1={cx - 7.5}
                y1={y}
                x2={isMajor ? cx + 2 : cx - 2.5}
                y2={y}
                stroke="rgba(241, 245, 249, 0.65)"
                strokeWidth={isMajor ? "1" : "0.65"}
              />
              {isMajor && (
                <text
                  x={stationKey === "kmno4" ? cx - 12 : cx + 12}
                  y={y + 2.8}
                  textAnchor={stationKey === "kmno4" ? "end" : "start"}
                  fontSize="7"
                  fill="#94a3b8"
                  fontWeight="700"
                  fontFamily="ui-monospace, monospace"
                >
                  {ml}
                </text>
              )}
            </g>
          );
        })}

        {/* Glass Specular Streak */}
        <rect
          x={cx - 5.2}
          y="40"
          width="2.1"
          height="126"
          rx="1"
          fill="rgba(255,255,255,0.28)"
          pointerEvents="none"
        />

        {/* Lower Stopcock Collar */}
        <rect
          x={cx - 7}
          y="168"
          width="14"
          height="12"
          rx="2"
          fill="rgba(226, 232, 240, 0.2)"
          stroke="rgba(226, 232, 240, 0.65)"
          strokeWidth="1.1"
        />

        {/* Tapered Jet Nozzle */}
        <path
          d={`M ${cx - 4.5} 180 L ${cx - 1.3} 199 L ${cx + 1.3} 199 L ${cx + 4.5} 180 Z`}
          fill={filled ? liquidColor : "rgba(226, 232, 240, 0.16)"}
          stroke="rgba(226, 232, 240, 0.65)"
          strokeWidth="1"
        />

        {/* Rotating PTFE Stopcock Valve */}
        <g
          transform={`translate(${cx}, 174) rotate(${isTurning ? 90 : 0})`}
          style={{ transition: "transform 0.18s ease" }}
        >
          <rect
            x="-16"
            y="-2.6"
            width="32"
            height="5.2"
            rx="2.6"
            fill={isActive ? handleColor : "#475569"}
            stroke="#0f172a"
            strokeWidth="0.9"
          />
          <circle cx="0" cy="0" r="4" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1" />
        </g>

        {/* Side Reagent Readout Tag */}
        <g
          transform={
            stationKey === "kmno4" ? `translate(${cx - 134}, 88)` : `translate(${cx + 34}, 88)`
          }
        >
          <rect
            width="102"
            height="42"
            rx="9"
            fill="rgba(15, 23, 42, 0.78)"
            stroke={isActive ? handleColor : "rgba(148, 163, 184, 0.28)"}
            strokeWidth={isActive ? "1.3" : "1"}
          />
          <text x="10" y="16" fontSize="8.5" fontWeight="800" fill={filled ? "#e2e8f0" : "#fbbf24"}>
            {label}
          </text>
          <text x="10" y="29" fontSize="8" fontWeight="600" fill="#94a3b8" fontFamily="ui-monospace, monospace">
            {filled ? `Read: ${usedMl.toFixed(1)} mL` : "Empty — Fill"}
          </text>
          <text x="10" y="38" fontSize="6.6" fill="#64748b" fontWeight="700">
            {sub}
          </text>
        </g>

        {/* Stockroom -> Burette Pouring Bottle Animation */}
        {isPouringHere && (
          <SvgPourBottle
            key={burettePourAnim.key}
            x={cx}
            y={6}
            liquidColor={stationKey === "kmno4" ? "rgba(192, 38, 211, 0.9)" : "rgba(56, 189, 248, 0.65)"}
            label={stationKey === "kmno4" ? "KMnO4" : "H2O"}
            streamLen={30}
          />
        )}
      </g>
    );
  };

  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 640 400"
      preserveAspectRatio="xMidYMid meet"
      style={{ maxWidth: "660px", maxHeight: "100%", overflow: "visible" }}
    >
      <defs>
        <linearGradient id="cb-glass-tube" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
          <stop offset="28%" stopColor="rgba(226,232,240,0.06)" />
          <stop offset="82%" stopColor="rgba(148,163,184,0.08)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.22)" />
        </linearGradient>
        <linearGradient id="cb-chrome-rod" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="35%" stopColor="#e2e8f0" />
          <stop offset="68%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <linearGradient id="cb-cast-iron" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
        <linearGradient id="cb-porcelain" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id="cb-alu-tray" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#263244" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>

      {/* Subtle Ground Shadow under Retort Stand */}
      <ellipse cx="320" cy="296" rx="220" ry="9" fill="rgba(0,0,0,0.45)" />

      {/* Rubber Feet */}
      <rect x="128" y="291" width="18" height="5" rx="2" fill="#090d16" />
      <rect x="494" y="291" width="18" height="5" rx="2" fill="#090d16" />

      {/* Powder-Coated Cast-Iron Retort Base */}
      <polygon
        points="114,274 526,274 542,286 98,286"
        fill="url(#cb-cast-iron)"
        stroke="#475569"
        strokeWidth="1"
      />
      <rect x="98" y="286" width="444" height="7" rx="2" fill="#0f172a" stroke="#334155" strokeWidth="0.9" />

      {/* White Glazed Porcelain Titration Tiles */}
      <g onClick={() => onSelectStation("kmno4")} style={{ cursor: "pointer" }}>
        <polygon
          points="154,268 256,268 264,278 146,278"
          fill="url(#cb-porcelain)"
          stroke={activeStation === "kmno4" ? "#e879f9" : "#94a3b8"}
          strokeWidth={activeStation === "kmno4" ? "1.6" : "0.9"}
        />
        <rect x="146" y="278" width="118" height="3.5" rx="1" fill="#94a3b8" />
      </g>

      <g onClick={() => onSelectStation("water")} style={{ cursor: "pointer" }}>
        <polygon
          points="384,268 486,268 494,278 376,278"
          fill="url(#cb-porcelain)"
          stroke={activeStation === "water" ? "#38bdf8" : "#94a3b8"}
          strokeWidth={activeStation === "water" ? "1.6" : "0.9"}
        />
        <rect x="376" y="278" width="118" height="3.5" rx="1" fill="#94a3b8" />
      </g>

      {/* Central Chrome Retort Rod & Flange Collar */}
      <rect x="315.5" y="18" width="9" height="254" rx="4.5" fill="url(#cb-chrome-rod)" />
      <rect x="307" y="264" width="26" height="10" rx="3" fill="#475569" stroke="#64748b" strokeWidth="1" />
      <circle cx="320" cy="18" r="5" fill="#94a3b8" stroke="#334155" strokeWidth="1" />

      {/* Central Cast-Aluminum Double Burette Clamp & Bosshead */}
      <rect x="195" y="96" width="250" height="7" rx="3.5" fill="url(#cb-chrome-rod)" stroke="#475569" strokeWidth="0.8" />
      <rect x="309" y="88" width="22" height="22" rx="4" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
      <rect x="314" y="109" width="12" height="6" rx="1.5" fill="#ca8a04" stroke="#713f12" strokeWidth="0.7" />
      <rect x="194" y="93" width="22" height="13" rx="3" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
      <rect x="424" y="93" width="22" height="13" rx="3" fill="#334155" stroke="#94a3b8" strokeWidth="1" />

      {/* Both 50 mL Graduated Burettes */}
      {renderBurette({
        cx: 205,
        filled: kmno4BuretteFilled,
        usedMl: totalKmno4Used,
        liquidTopY: kmno4TopY,
        liquidColor: "rgba(168, 28, 146, 0.88)",
        handleColor: "#d946ef",
        label: "0.01 M KMnO4",
        sub: "Burette 1 (Stock)",
        isActive: activeStation === "kmno4",
        stationKey: "kmno4",
      })}

      {renderBurette({
        cx: 435,
        filled: waterBuretteFilled,
        usedMl: totalWaterUsed,
        liquidTopY: waterTopY,
        liquidColor: "rgba(56, 189, 248, 0.45)",
        handleColor: "#38bdf8",
        label: "Distilled H2O",
        sub: "Burette 2 (Solvent)",
        isActive: activeStation === "water",
        stationKey: "water",
      })}

      {/* Gliding Active 10 mL Graduated Beaker directly under active jet */}
      <g
        transform={`translate(${beakerOffsetX}, 0)`}
        style={{ transition: "transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)" }}
      >
        {/* Falling Droplet + Meniscus Ripple (anchored to active burette nozzle cx=205, y=199) */}
        {dropPulse > 0 && (() => {
          const nozzleY = 199;
          const surfaceY = currentTotalMl > 0 ? liquidTopY : 265;
          const dropDist = Math.max(18, surfaceY - nozzleY - 8);
          const dropColor = activeStation === "kmno4" ? "#d946ef" : "#38bdf8";

          return (
            <g key={`drop-cycle-${dropPulse}`} style={{ pointerEvents: "none" }}>
              <g
                className="col-drop-fall"
                style={{ "--col-drop-dist": `${dropDist}px` }}
              >
                <path
                  d="M 205 199 C 205 199 209.5 206 209.5 209.5 A 4.5 4.5 0 1 1 200.5 209.5 C 200.5 206 205 199 205 199 Z"
                  fill={dropColor}
                  stroke="rgba(255,255,255,0.85)"
                  strokeWidth="0.9"
                />
              </g>
              <ellipse
                className="col-ripple"
                cx="205"
                cy={surfaceY}
                rx="11"
                ry="2.2"
                fill="none"
                stroke={dropColor}
                strokeWidth="1.4"
              />
            </g>
          );
        })()}

        {/* Inner Flask Switch/Place Lift Animation */}
        <g key={flaskSwitchKey} className="col-flask-place">
          <ellipse cx="205" cy="272" rx="30" ry="3.5" fill="rgba(15, 23, 42, 0.25)" />

          {currentTotalMl > 0 && (
            <g>
              <rect
                x="178"
                y={liquidTopY}
                width="54"
                height={liquidH + 3}
                rx="3"
                fill={kmno4Shade(currentConc)}
                style={{ transition: "all 0.3s ease" }}
              />
              <ellipse
                cx="205"
                cy={liquidTopY}
                rx="27"
                ry="2.6"
                fill={kmno4MeniscusShade(currentConc)}
                style={{ transition: "all 0.3s ease" }}
              />
            </g>
          )}

          <path
            d="M 173 215 L 176 266 Q 176 271 182 271 L 228 271 Q 234 271 234 266 L 237 215"
            fill="url(#cb-glass-tube)"
            stroke="rgba(226, 232, 240, 0.85)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line x1="170" y1="215" x2="175" y2="215" stroke="rgba(226,232,240,0.85)" strokeWidth="1.8" strokeLinecap="round" />

          {[2, 4, 6, 8, 10].map((ml) => {
            const y = 266 - (ml / 10) * 44;
            return (
              <g key={ml}>
                <line x1="221" y1={y} x2="230" y2={y} stroke="rgba(255,255,255,0.68)" strokeWidth="0.9" />
                <text x="218" y={y + 2.2} textAnchor="end" fontSize="5.8" fill="rgba(15,23,42,0.75)" fontWeight="800">
                  {ml}
                </text>
              </g>
            );
          })}

          <text
            x="193"
            y="246"
            textAnchor="middle"
            fontSize="10"
            fill={currentConc > 0.003 ? "#ffffff" : "#1e293b"}
            fontWeight="800"
            fontFamily="ui-monospace, monospace"
          >
            #{activeBeaker.id}
          </text>
        </g>
      </g>

      {/* Clean centered status pill clear of the rod/collar */}
      <g transform="translate(320, 303)">
        <rect
          x="-148"
          y="-9"
          width="296"
          height="16"
          rx="8"
          fill="rgba(15, 23, 42, 0.88)"
          stroke={prepared ? "rgba(56, 189, 248, 0.55)" : "rgba(148, 163, 184, 0.25)"}
          strokeWidth="1"
        />
        <text
          y="2.5"
          textAnchor="middle"
          fontSize="8"
          fontWeight="800"
          fill={prepared ? "#38bdf8" : "#e2e8f0"}
          fontFamily="ui-monospace, monospace"
        >
          {`Flask #${activeBeaker.id} · KMnO₄ ${activeBeaker.kmno4Ml}/${activeBeaker.targetKmno4} mL · H₂O ${activeBeaker.waterMl}/${activeBeaker.targetWater} mL`}
        </text>
      </g>

      {/* ==================== ANODIZED 5-BAY SAMPLE RACK TRAY ==================== */}
      <g>
        <rect
          x="74"
          y="314"
          width="492"
          height="78"
          rx="14"
          fill="url(#cb-alu-tray)"
          stroke="rgba(148, 163, 184, 0.25)"
          strokeWidth="1.2"
        />
        <text x="90" y="328" fontSize="7.2" fontWeight="800" fill="#64748b" letterSpacing="0.08em">
          STANDARD DILUTION RACK (CLICK FLASK TO PLACE ON TILE)
        </text>

        {beakers.map((b, idx) => {
          const cx = 132 + idx * 94;
          const isSelected = idx === activeBeakerIdx;
          const done = isBeakerPrepared(b);
          const tot = b.kmno4Ml + b.waterMl;
          const bConc = tot > 0 ? (b.kmno4Ml * 0.01) / tot : 0;
          const miniH = (tot / 10) * 26;

          return (
            <g key={b.id} onClick={() => onSelectBeaker(idx)} style={{ cursor: "pointer" }}>
              <rect
                x={cx - 34}
                y="334"
                width="68"
                height="50"
                rx="9"
                fill={isSelected ? "rgba(232, 121, 249, 0.07)" : "rgba(2, 6, 23, 0.48)"}
                stroke={
                  isSelected
                    ? "#e879f9"
                    : done
                    ? "rgba(34, 197, 94, 0.55)"
                    : "rgba(148, 163, 184, 0.16)"
                }
                strokeWidth={isSelected ? "1.4" : "1"}
                strokeDasharray={isSelected ? "4 3" : undefined}
              />

              {isSelected ? (
                <text x={cx} y="354" textAnchor="middle" fontSize="7" fontWeight="800" fill="#e879f9" letterSpacing="0.05em">
                  ON TILE
                </text>
              ) : (
                <g>
                  {tot > 0 && (
                    <rect x={cx - 12} y={364 - miniH} width="24" height={miniH} rx="2" fill={kmno4Shade(bConc)} />
                  )}
                  <path
                    d={`M ${cx - 14} 338 L ${cx - 12} 363 Q ${cx - 12} 365 ${cx - 9} 365 L ${cx + 9} 365 Q ${cx + 12} 365 ${cx + 12} 363 L ${cx + 14} 338`}
                    fill="rgba(226,232,240,0.06)"
                    stroke="rgba(226,232,240,0.58)"
                    strokeWidth="1.2"
                  />
                </g>
              )}

              {done && <circle cx={cx + 25} cy="342" r="4" fill="#22c55e" stroke="#0f172a" strokeWidth="1" />}

              <text x={cx} y="376" textAnchor="middle" fontSize="8" fontWeight="800" fill="#e2e8f0" fontFamily="ui-monospace, monospace">
                {`${b.targetConc.toFixed(3)} M`}
              </text>
              <text x={cx} y="388" textAnchor="middle" fontSize="6.4" fontWeight="700" fill="#94a3b8">
                {`${b.targetKmno4} + ${b.targetWater} mL`}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/* ==================== PART B & C: BENCHTOP PHOTO-COLORIMETER ==================== */
function PhotoColorimeterInstrument({
  part,
  powerOn,
  warmingUp,
  shutterClosed,
  darkZeroed,
  isZeroed,
  wavelength,
  cuvetteSample,
  unknownConc,
  unknownFilled,
  unknownPourKey,
  liveReading,
  lambdaLogs,
  beerLogs,
  onTogglePower,
  onSelectWavelength,
  onStepWavelength,
  onSetDarkZero,
  onSetHundredZero,
  onSelectCuvette,
}) {
  const [showOptics, setShowOptics] = useState(false);

  const activeIdx = Math.max(
    0,
    COLORIMETER_FILTERS.findIndex((f) => f.wl === wavelength)
  );
  const activeFilter = COLORIMETER_FILTERS[activeIdx];
  const wheelAngle = -activeIdx * 45;

  const sampleList =
    part === "B"
      ? [
          { key: "blank", label: "Blank", sub: "H₂O", conc: 0, isUnk: false },
          { key: "0.006", label: "0.006 M", sub: "Flask #3", conc: 0.006, isUnk: false },
        ]
      : [
          { key: "blank", label: "Blank", sub: "H₂O", conc: 0, isUnk: false },
          { key: "0.002", label: "0.002", sub: "M", conc: 0.002, isUnk: false },
          { key: "0.004", label: "0.004", sub: "M", conc: 0.004, isUnk: false },
          { key: "0.006", label: "0.006", sub: "M", conc: 0.006, isUnk: false },
          { key: "0.008", label: "0.008", sub: "M", conc: 0.008, isUnk: false },
          { key: "0.010", label: "0.010", sub: "M", conc: 0.01, isUnk: false },
          { key: "unknown", label: "UNK", sub: unknownFilled ? "Sample" : "Fill First", conc: unknownConc, isUnk: true },
        ];

  const isSampleLogged = (key) =>
    part === "C" && beerLogs.some((r) => r.sampleKey === key);

  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 510 398"
      preserveAspectRatio="xMidYMid meet"
      style={{ maxWidth: "540px", maxHeight: "100%", overflow: "visible" }}
    >
      <defs>
        <linearGradient id="cb-chassis-top" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
        <linearGradient id="cb-chassis-front" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#243044" />
          <stop offset="100%" stopColor="#111827" />
        </linearGradient>
        <linearGradient id="cb-knob-cap" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#64748b" />
          <stop offset="45%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id="cb-cuvette-glass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(255,255,255,0.34)" />
          <stop offset="22%" stopColor="rgba(226,232,240,0.08)" />
          <stop offset="85%" stopColor="rgba(226,232,240,0.08)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.24)" />
        </linearGradient>
        <linearGradient id="cb-rack-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1f2937" />
          <stop offset="100%" stopColor="#0b1120" />
        </linearGradient>
      </defs>

      {/* Bench Shadow beneath Colorimeter */}
      <ellipse cx="255" cy="285" rx="224" ry="11" fill="rgba(0,0,0,0.52)" />

      {/* Rubber Feet */}
      <rect x="44" y="276" width="26" height="8" rx="3" fill="#090d16" />
      <rect x="440" y="276" width="26" height="8" rx="3" fill="#090d16" />

      {/* Unified Solid Outer Chassis — no pinch gap at the sides */}
      <path
        d="M 54 18 L 456 18 Q 470 18 472 32 L 486 148 L 486 262 Q 486 276 472 276 L 38 276 Q 24 276 24 262 L 24 148 L 38 32 Q 40 18 54 18 Z"
        fill="url(#cb-chassis-top)"
        stroke="#475569"
        strokeWidth="1.3"
      />

      {/* Lower Front Fascia clipped cleanly to the outer side edges */}
      <path
        d="M 24.6 154 L 485.4 154 L 485.4 262 Q 485.4 275.4 472 275.4 L 38 275.4 Q 24.6 275.4 24.6 262 Z"
        fill="url(#cb-chassis-front)"
      />

      {/* Subtle Bevel Seam across the full width */}
      <line
        x1="25"
        y1="154"
        x2="485"
        y2="154"
        stroke="rgba(255,255,255,0.18)"
        strokeWidth="1.1"
      />

      {/* Top Instrument Nameplate */}
      <text x="58" y="39" fontSize="8.5" fontWeight="900" fill="#cbd5e1" letterSpacing="0.1em">
        VALENCE PC-118
      </text>
      <text x="160" y="39" fontSize="7.5" fontWeight="700" fill="#94a3b8" letterSpacing="0.06em">
        DIGITAL PHOTO-COLORIMETER
      </text>

      {/* Subtle Front View / Optical Path Toggle */}
      <g onClick={() => setShowOptics((s) => !s)} style={{ cursor: "pointer" }}>
        <rect
          x="362"
          y="26"
          width="88"
          height="19"
          rx="9.5"
          fill={showOptics ? `${activeFilter.hex}28` : "rgba(15, 23, 42, 0.72)"}
          stroke={showOptics ? activeFilter.hex : "rgba(148, 163, 184, 0.36)"}
          strokeWidth="1"
        />
        <text x="406" y="38.5" textAnchor="middle" fontSize="7.5" fontWeight="800" fill={showOptics ? "#ffffff" : "#cbd5e1"}>
          {showOptics ? "← Instrument" : "Optical Path"}
        </text>
      </g>

      {/* ==================== UPPER PANEL: NORMAL INSTRUMENT VIEW ==================== */}
      {!showOptics ? (
        <g>
          {/* Left: Square Sample Cuvette Chamber with Hinged Flip-Lid */}
          <g>
            <rect x="72" y="50" width="76" height="16" rx="4" fill="#0f172a" stroke="#475569" strokeWidth="1" />
            <line x1="88" y1="66" x2="132" y2="66" stroke="#64748b" strokeWidth="2.4" strokeLinecap="round" />

            <rect x="66" y="66" width="88" height="74" rx="10" fill="#090d16" stroke="#475569" strokeWidth="1.4" />
            <rect x="82" y="76" width="56" height="52" rx="6" fill="#020617" stroke="rgba(148,163,184,0.2)" strokeWidth="1" />

            {powerOn && !shutterClosed && (
              <rect x="84" y="98" width="52" height="8" fill={activeFilter.hex} fillOpacity="0.28" />
            )}

            {cuvetteSample !== "none" ? (
              <g>
                <rect
                  x="93"
                  y="73"
                  width="34"
                  height="52"
                  rx="2.5"
                  fill={kmno4Shade(getSampleConc(cuvetteSample, unknownConc))}
                  style={{ transition: "fill 0.25s ease" }}
                />
                <rect
                  x="93"
                  y="73"
                  width="34"
                  height="3.5"
                  rx="1"
                  fill={kmno4MeniscusShade(getSampleConc(cuvetteSample, unknownConc))}
                />
                <rect
                  x="91"
                  y="59"
                  width="38"
                  height="67"
                  rx="3"
                  fill="url(#cb-cuvette-glass)"
                  stroke={cuvetteSample === "unknown" ? "#fbbf24" : "rgba(241, 245, 249, 0.85)"}
                  strokeWidth="1.4"
                />
                <text
                  x="110"
                  y="108"
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="800"
                  fill={cuvetteSample === "blank" ? "#0f172a" : "#ffffff"}
                  fontFamily="ui-monospace, monospace"
                >
                  {cuvetteSample === "blank"
                    ? "H2O"
                    : cuvetteSample === "unknown"
                    ? "UNK"
                    : cuvetteSample}
                </text>
              </g>
            ) : (
              <text x="110" y="106" textAnchor="middle" fontSize="8" fontWeight="700" fill="#475569" letterSpacing="0.06em">
                EMPTY
              </text>
            )}

            <text x="110" y="148" textAnchor="middle" fontSize="7" fontWeight="800" fill="#94a3b8" letterSpacing="0.06em">
              SAMPLE WELL (10 mm)
            </text>
          </g>

          {/* Right: Recessed Beveled LED Digital Display Panel */}
          <g>
            <rect
              x="174"
              y="55"
              width="284"
              height="85"
              rx="10"
              fill="#030712"
              stroke={powerOn ? `${activeFilter.hex}77` : "#334155"}
              strokeWidth="1.8"
            />
            <circle cx="192" cy="70" r="4.2" fill={activeFilter.hex} />
            <text x="202" y="73" fontSize="8.5" fontWeight="800" fill="#cbd5e1" fontFamily="ui-monospace, monospace">
              {`${wavelength} nm · ${activeFilter.name.toUpperCase()}`}
            </text>

            <circle cx="348" cy="70" r="3" fill={darkZeroed ? "#22c55e" : "#334155"} />
            <text x="355" y="72.8" fontSize="7" fontWeight="700" fill={darkZeroed ? "#4ade80" : "#64748b"}>
              0% T
            </text>
            <circle cx="394" cy="70" r="3" fill={isZeroed ? "#22c55e" : "#ca8a04"} />
            <text x="401" y="72.8" fontSize="7" fontWeight="700" fill={isZeroed ? "#4ade80" : "#fbbf24"}>
              100% T
            </text>

            <line x1="186" y1="80" x2="446" y2="80" stroke="rgba(148,163,184,0.14)" strokeWidth="1" />

            {!powerOn ? (
              <g>
                <text x="252" y="119" textAnchor="middle" fontSize="26" fontWeight="800" fill="rgba(148,163,184,0.1)" fontFamily="ui-monospace, monospace">
                  8.888
                </text>
                <text x="388" y="119" textAnchor="middle" fontSize="26" fontWeight="800" fill="rgba(148,163,184,0.1)" fontFamily="ui-monospace, monospace">
                  888.8
                </text>
                <text x="316" y="115" textAnchor="middle" fontSize="10" fontWeight="800" fill="#475569" letterSpacing="0.14em">
                  STANDBY · OFF
                </text>
              </g>
            ) : warmingUp ? (
              <g>
                <text x="316" y="108" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fbbf24" letterSpacing="0.08em" fontFamily="ui-monospace, monospace">
                  LAMP WARM-UP...
                </text>
                <rect x="220" y="118" width="192" height="5" rx="2.5" fill="rgba(255,255,255,0.1)" />
                <rect x="220" y="118" height="5" rx="2.5" fill="#fbbf24" className="col-warm-rect" />
              </g>
            ) : shutterClosed ? (
              <text x="316" y="116" textAnchor="middle" fontSize="17" fontWeight="900" fill="#4ade80" fontFamily="ui-monospace, monospace" letterSpacing="0.06em">
                SHUTTER · 0.0 %T
              </text>
            ) : cuvetteSample === "none" ? (
              <text x="316" y="116" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fbbf24" fontFamily="ui-monospace, monospace" letterSpacing="0.08em">
                INSERT CUVETTE
              </text>
            ) : (
              <g>
                <text x="248" y="95" textAnchor="middle" fontSize="7" fontWeight="800" fill="#94a3b8" letterSpacing="0.08em">
                  ABSORBANCE (O.D.)
                </text>
                <text x="248" y="126" textAnchor="middle" fontSize="27" fontWeight="900" fill="#f0abfc" fontFamily="ui-monospace, monospace">
                  {liveReading.absorbance.toFixed(3)}
                </text>

                <line x1="322" y1="88" x2="322" y2="128" stroke="rgba(148,163,184,0.22)" strokeWidth="1" />

                <text x="388" y="95" textAnchor="middle" fontSize="7" fontWeight="800" fill="#94a3b8" letterSpacing="0.08em">
                  TRANSMITTANCE (%T)
                </text>
                <text x="388" y="126" textAnchor="middle" fontSize="27" fontWeight="900" fill="#38bdf8" fontFamily="ui-monospace, monospace">
                  {`${liveReading.transmittance.toFixed(1)}%`}
                </text>
              </g>
            )}

            <polygon points="184,56 268,56 218,139 175,139" fill="rgba(255,255,255,0.03)" pointerEvents="none" />
          </g>
        </g>
      ) : (
        /* ==================== UPPER PANEL: OPTICAL PATH CUTAWAY ==================== */
        <g>
          <rect x="56" y="53" width="402" height="90" rx="10" fill="#040b16" stroke={activeFilter.hex} strokeOpacity="0.55" strokeWidth="1.4" />
          <circle cx="88" cy="96" r="13" fill={powerOn ? "#fef08a" : "#334155"} opacity={powerOn ? 0.85 : 0.55} />
          <circle cx="88" cy="96" r="6.5" fill={powerOn ? "#fff" : "#475569"} />
          <text x="88" y="130" textAnchor="middle" fontSize="7.5" fill="#94a3b8" fontWeight="700">Lamp</text>

          {powerOn && <rect x="101" y="92" width="44" height="8" fill="#fef9c3" fillOpacity="0.45" />}

          <ellipse cx="150" cy="96" rx="5.5" ry="22" fill="rgba(186,230,253,0.28)" stroke="#7dd3fc" strokeWidth="1.2" />
          <text x="150" y="130" textAnchor="middle" fontSize="7.5" fill="#94a3b8" fontWeight="700">Lens</text>

          {powerOn && <rect x="156" y="93" width="42" height="6" fill="#fef9c3" fillOpacity="0.4" />}

          <rect x="198" y="74" width="12" height="44" rx="2" fill={activeFilter.hex} fillOpacity="0.9" stroke="#fff" strokeWidth="0.9" />
          <text x="204" y="130" textAnchor="middle" fontSize="7.5" fill={activeFilter.hex} fontWeight="800">{wavelength}nm</text>

          {powerOn && <rect x="210" y="92.5" width="42" height="7" fill={activeFilter.hex} fillOpacity="0.88" />}

          <rect
            x="252"
            y={shutterClosed ? "74" : "64"}
            width="4.5"
            height={shutterClosed ? "44" : "18"}
            rx="1.5"
            fill="#cbd5e1"
            style={{ transition: "all 0.25s ease" }}
          />
          <text x="254" y="130" textAnchor="middle" fontSize="7.5" fill="#94a3b8" fontWeight="700">Shutter</text>

          {powerOn && !shutterClosed && <rect x="256" y="92.5" width="40" height="7" fill={activeFilter.hex} fillOpacity="0.88" />}

          <rect x="296" y="68" width="34" height="54" rx="3" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.72)" strokeWidth="1.3" />
          {cuvetteSample !== "none" && (
            <rect x="298" y="78" width="30" height="42" rx="1.5" fill={kmno4Shade(getSampleConc(cuvetteSample, unknownConc))} />
          )}
          <text x="313" y="132" textAnchor="middle" fontSize="7.2" fill="#cbd5e1" fontWeight="700">
            {cuvetteSample === "none" ? "Empty" : cuvetteSample === "blank" ? "Blank" : cuvetteSample === "unknown" ? "Unk" : `${cuvetteSample}M`}
          </text>

          {powerOn && !shutterClosed && (
            <rect
              x="330"
              y="92.5"
              width="76"
              height="7"
              fill={activeFilter.hex}
              fillOpacity={Math.max(0.08, liveReading.transmittance / 100)}
            />
          )}

          <rect x="406" y="76" width="24" height="40" rx="4" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.2" />
          <rect
            x="412"
            y="84"
            width="12"
            height="24"
            rx="2"
            fill={powerOn && !shutterClosed ? activeFilter.hex : "#334155"}
            fillOpacity={Math.max(0.18, liveReading.transmittance / 100)}
          />
          <text x="418" y="130" textAnchor="middle" fontSize="7.5" fill="#94a3b8" fontWeight="700">Detector</text>
        </g>
      )}

      {/* ==================== LOWER CONTROL FASCIA ==================== */}
      {/* 1. Power Rocker Switch */}
      <g onClick={onTogglePower} style={{ cursor: "pointer" }}>
        <rect x="52" y="182" width="44" height="58" rx="8" fill="#0f172a" stroke="#475569" strokeWidth="1.2" />
        <rect
          x="59"
          y={powerOn ? "189" : "207"}
          width="30"
          height="25"
          rx="4"
          fill={powerOn ? "#15803d" : "#991b1b"}
          stroke={powerOn ? "#4ade80" : "#f87171"}
          strokeWidth="1.1"
          style={{ transition: "all 0.2s ease" }}
        />
        <text x="74" y={powerOn ? "204" : "223"} textAnchor="middle" fontSize="10" fontWeight="900" fill="#ffffff" style={{ transition: "all 0.2s ease" }}>
          {powerOn ? "I" : "O"}
        </text>
        <circle cx="74" cy="252" r="4" fill={powerOn ? "#22c55e" : "#334155"} />
        <text x="74" y="266" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#94a3b8">
          POWER
        </text>
      </g>

      {/* 2. Physical Rotating 8-Filter Turret Wheel */}
      <g>
        <circle cx="198" cy="213" r="45" fill="#090d16" stroke="#475569" strokeWidth="1.5" />
        <polygon points="198,162 193,170 203,170" fill={activeFilter.hex} />

        <g transform={`translate(198, 213) rotate(${wheelAngle})`} style={{ transition: "transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)" }}>
          <circle r="39" fill="#1e293b" stroke="#64748b" strokeWidth="1.1" />
          {COLORIMETER_FILTERS.map((f, i) => {
            const rad = ((i * 45 - 90) * Math.PI) / 180;
            const fx = Math.cos(rad) * 26;
            const fy = Math.sin(rad) * 26;
            const logged = part === "B" && lambdaLogs.some((l) => l.wavelength === f.wl);
            return (
              <g key={f.wl} onClick={() => onSelectWavelength(f.wl)} style={{ cursor: "pointer" }}>
                <circle
                  cx={fx}
                  cy={fy}
                  r={f.wl === wavelength ? 8.2 : 6.6}
                  fill={f.hex}
                  stroke={logged ? "#4ade80" : "#e2e8f0"}
                  strokeWidth={f.wl === wavelength ? "1.8" : "0.9"}
                />
              </g>
            );
          })}
          <circle r="12" fill="#0f172a" stroke="#475569" strokeWidth="1" />
        </g>

        <text x="198" y="215.5" textAnchor="middle" fontSize="7.8" fontWeight="900" fill="#f8fafc" fontFamily="ui-monospace, monospace" pointerEvents="none">
          {wavelength}
        </text>

        <g onClick={() => onStepWavelength(-1)} style={{ cursor: "pointer" }}>
          <circle cx="136" cy="213" r="11" fill="#0f172a" stroke="#475569" strokeWidth="1" />
          <ChevronLeft x="129" y="206" size={14} color="#cbd5e1" />
        </g>
        <g onClick={() => onStepWavelength(1)} style={{ cursor: "pointer" }}>
          <circle cx="260" cy="213" r="11" fill="#0f172a" stroke="#475569" strokeWidth="1" />
          <ChevronRight x="253" y="206" size={14} color="#cbd5e1" />
        </g>

        <text x="198" y="268" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#94a3b8" letterSpacing="0.04em">
          {`FILTER WHEEL (${activeFilter.name.toUpperCase()})`}
        </text>
      </g>

      {/* 3. Knurled Rotary Knob: SET 0% T */}
      <g onClick={onSetDarkZero} style={{ cursor: "pointer" }}>
        {powerOn && !darkZeroed && (
          <circle cx="332" cy="213" r="28" fill="none" stroke="#fbbf24" strokeWidth="1.2" strokeDasharray="4 3" opacity="0.7" />
        )}
        <circle cx="332" cy="213" r="23" fill="#090d16" stroke={darkZeroed ? "#22c55e" : "#475569"} strokeWidth="1.6" />
        <g transform={`translate(332, 213) rotate(${darkZeroed ? 45 : -35})`} style={{ transition: "transform 0.3s ease" }}>
          <circle r="17" fill="url(#cb-knob-cap)" stroke="#94a3b8" strokeWidth="0.9" />
          <line x1="0" y1="-16" x2="0" y2="-6" stroke="#f8fafc" strokeWidth="2.2" strokeLinecap="round" />
        </g>
        <text x="332" y="253" textAnchor="middle" fontSize="7.8" fontWeight="800" fill={darkZeroed ? "#4ade80" : "#e2e8f0"}>
          {darkZeroed ? "0% T ✓" : "SET 0% T"}
        </text>
        <text x="332" y="264" textAnchor="middle" fontSize="6.4" fontWeight="700" fill="#64748b">
          (SHUTTER)
        </text>
      </g>

      {/* 4. Knurled Rotary Knob: SET 100% T */}
      <g onClick={onSetHundredZero} style={{ cursor: "pointer" }}>
        {powerOn && !isZeroed && cuvetteSample === "blank" && (
          <circle cx="420" cy="213" r="28" fill="none" stroke="#38bdf8" strokeWidth="1.4" strokeDasharray="4 3" opacity="0.85" />
        )}
        <circle cx="420" cy="213" r="23" fill="#090d16" stroke={isZeroed ? "#22c55e" : "#475569"} strokeWidth="1.6" />
        <g transform={`translate(420, 213) rotate(${isZeroed ? 60 : -40})`} style={{ transition: "transform 0.3s ease" }}>
          <circle r="17" fill="url(#cb-knob-cap)" stroke="#94a3b8" strokeWidth="0.9" />
          <line x1="0" y1="-16" x2="0" y2="-6" stroke="#f8fafc" strokeWidth="2.2" strokeLinecap="round" />
        </g>
        <text x="420" y="253" textAnchor="middle" fontSize="7.8" fontWeight="800" fill={isZeroed ? "#4ade80" : "#e2e8f0"}>
          {isZeroed ? "100% T ✓" : "SET 100% T"}
        </text>
        <text x="420" y="264" textAnchor="middle" fontSize="6.4" fontWeight="700" fill="#64748b">
          (BLANK ZERO)
        </text>
      </g>

      {/* ==================== PHYSICAL SQUARE CUVETTE HOLDER RACK ==================== */}
      <g>
        <rect x="24" y="304" width="462" height="86" rx="14" fill="url(#cb-rack-body)" stroke="rgba(148, 163, 184, 0.24)" strokeWidth="1.2" />
        <text x="42" y="320" fontSize="7.2" fontWeight="800" fill="#64748b" letterSpacing="0.08em">
          {part === "B" ? "CUVETTE RACK — PART B (BLANK + 0.006 M)" : "CUVETTE RACK — PART C (CLICK UNK TO FILL, THEN INSERT)"}
        </text>

        {sampleList.map((item, i) => {
          const total = sampleList.length;
          const slotW = total === 2 ? 120 : 58;
          const gap = total === 2 ? 32 : 5;
          const rackW = total * slotW + (total - 1) * gap;
          const startX = 255 - rackW / 2;
          const sx = startX + i * (slotW + gap);
          const cx = sx + slotW / 2;
          const inWell = cuvetteSample === item.key;
          const logged = isSampleLogged(item.key);
          const isUnfilledUnk = item.isUnk && !unknownFilled;

          return (
            <g key={item.key} onClick={() => onSelectCuvette(item.key)} style={{ cursor: "pointer" }}>
              <rect
                x={sx}
                y="327"
                width={slotW}
                height="56"
                rx="8"
                fill={inWell ? "rgba(232, 121, 249, 0.08)" : "rgba(2, 6, 23, 0.5)"}
                stroke={
                  inWell
                    ? "#e879f9"
                    : item.isUnk
                    ? "rgba(251, 191, 36, 0.6)"
                    : logged
                    ? "rgba(34, 197, 94, 0.55)"
                    : "rgba(148, 163, 184, 0.16)"
                }
                strokeWidth={inWell ? "1.4" : "1"}
                strokeDasharray={inWell || isUnfilledUnk ? "3 2.5" : undefined}
              />

              {inWell ? (
                <text x={cx} y="353" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#e879f9">
                  IN WELL
                </text>
              ) : (
                <g>
                  {/* Liquid inside cuvette (empty for Unfilled Unknown) */}
                  {!isUnfilledUnk && (
                    <rect
                      x={cx - 10}
                      y="339"
                      width="20"
                      height="24"
                      rx="1.5"
                      fill={kmno4Shade(item.conc)}
                      style={{ transition: "all 0.35s ease" }}
                    />
                  )}
                  <rect
                    x={cx - 11}
                    y="332"
                    width="22"
                    height="32"
                    rx="2"
                    fill="url(#cb-cuvette-glass)"
                    stroke={item.isUnk ? "#fbbf24" : "rgba(226,232,240,0.68)"}
                    strokeWidth="1.1"
                  />
                  {isUnfilledUnk && (
                    <text x={cx} y="350" textAnchor="middle" fontSize="5.4" fontWeight="800" fill="#fbbf24">
                      EMPTY
                    </text>
                  )}
                </g>
              )}

              {/* Pouring Animation directly into the Unknown Cuvette */}
              {item.isUnk && unknownPourKey > 0 && (
                <SvgPourBottle
                  key={unknownPourKey}
                  x={cx}
                  y={302}
                  liquidColor="rgba(192, 38, 211, 0.92)"
                  label="UNK"
                  streamLen={54}
                />
              )}

              {logged && <circle cx={sx + slotW - 8} cy="335" r="3.5" fill="#22c55e" stroke="#0f172a" strokeWidth="0.9" />}

              <text
                x={cx}
                y="374"
                textAnchor="middle"
                fontSize="7.5"
                fontWeight="800"
                fill={item.isUnk ? "#fbbf24" : "#e2e8f0"}
                fontFamily="ui-monospace, monospace"
              >
                {item.label}
              </text>
              <text x={cx} y="380.5" textAnchor="middle" fontSize="5.6" fontWeight="700" fill={isUnfilledUnk ? "#fbbf24" : "#64748b"}>
                {item.sub}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/* ==================== MAIN COMPONENT ==================== */
export default function ColorimetryBench({
  session,
  exp05State,
  onChangeExp05State,
  onReset,
  onOpenReport,
}) {
  const [banner, setBanner] = useState(null);
  const [dropPulse, setDropPulse] = useState(0);
  const [stopcockOpen, setStopcockOpen] = useState(false);
  const [warmingUp, setWarmingUp] = useState(false);
  const [darkZeroed, setDarkZeroed] = useState(false);
  const [shutterClosed, setShutterClosed] = useState(false);
  const [flaskSwitchKey, setFlaskSwitchKey] = useState(0);
  const [burettePourAnim, setBurettePourAnim] = useState(null);
  const [unknownFilled, setUnknownFilled] = useState(false);
  const [unknownPourKey, setUnknownPourKey] = useState(0);
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth < 900 : false
  );

  const warmTimerRef = useRef(null);
  const stopcockTimerRef = useRef(null);
  const bannerTimerRef = useRef(null);
  const pourTimerRef = useRef(null);
  const unkPourTimerRef = useRef(null);
  const prevKmno4Ref = useRef(Boolean(exp05State?.kmno4BuretteFilled));
  const prevWaterRef = useRef(Boolean(exp05State?.waterBuretteFilled));

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 900);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (warmTimerRef.current) clearTimeout(warmTimerRef.current);
      if (stopcockTimerRef.current) clearTimeout(stopcockTimerRef.current);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      if (pourTimerRef.current) clearTimeout(pourTimerRef.current);
      if (unkPourTimerRef.current) clearTimeout(unkPourTimerRef.current);
    };
  }, []);

  // Trigger Stockroom -> Burette pouring animation when filled from Stockroom
  useEffect(() => {
    if (exp05State?.kmno4BuretteFilled && !prevKmno4Ref.current) {
      if (pourTimerRef.current) clearTimeout(pourTimerRef.current);
      setBurettePourAnim({ station: "kmno4", key: Date.now() });
      pourTimerRef.current = setTimeout(() => setBurettePourAnim(null), 1050);
    }
    prevKmno4Ref.current = Boolean(exp05State?.kmno4BuretteFilled);
  }, [exp05State?.kmno4BuretteFilled]);

  useEffect(() => {
    if (exp05State?.waterBuretteFilled && !prevWaterRef.current) {
      if (pourTimerRef.current) clearTimeout(pourTimerRef.current);
      setBurettePourAnim({ station: "water", key: Date.now() });
      pourTimerRef.current = setTimeout(() => setBurettePourAnim(null), 1050);
    }
    prevWaterRef.current = Boolean(exp05State?.waterBuretteFilled);
  }, [exp05State?.waterBuretteFilled]);

  const showBanner = (msg) => {
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    setBanner(msg);
    bannerTimerRef.current = setTimeout(() => setBanner(null), 3200);
  };

  const rawUnknown = Number(session?.unknown_conc || 0.0054);
  const unknownConc =
    rawUnknown >= 0.002 && rawUnknown <= 0.0095 ? rawUnknown : 0.0054;

  const {
    part,
    kmno4BuretteFilled,
    waterBuretteFilled,
    activeBeakerIdx,
    activeStation,
    beakers,
    powerOn,
    wavelength,
    zeroedWavelengths,
    cuvetteSample,
    lambdaLogs,
    beerLogs,
  } = exp05State;

  const activeBeaker = beakers[activeBeakerIdx] || beakers[0];
  const preparedCount = beakers.filter(isBeakerPrepared).length;
  const isZeroed = Boolean(zeroedWavelengths[wavelength]);
  const liveReading = computeColorimeterReading(cuvetteSample, wavelength, unknownConc);
  const currentTotalMl = activeBeaker.kmno4Ml + activeBeaker.waterMl;

  const bestLambda =
    lambdaLogs.length > 0
      ? lambdaLogs.reduce(
          (best, cur) => (cur.absorbance > best.absorbance ? cur : best),
          lambdaLogs[0]
        ).wavelength
      : 530;

const handleSelectBeaker = (idx) => {
    if (idx === activeBeakerIdx) return;
    setFlaskSwitchKey((k) => k + 1);
    onChangeExp05State((p) => ({
      ...p,
      activeBeakerIdx: idx,
      activeStation: "kmno4",
    }));
  };

  const activePrepared = isBeakerPrepared(activeBeaker);
  const nextFlaskIdx = activeBeakerIdx < beakers.length - 1 ? activeBeakerIdx + 1 : null;

  const handleNextFlask = () => {
    if (nextFlaskIdx === null) return;
    setFlaskSwitchKey((k) => k + 1);
    onChangeExp05State((p) => ({
      ...p,
      activeBeakerIdx: nextFlaskIdx,
      activeStation: "kmno4",
    }));
  };

  const handleTogglePower = () => {
    if (powerOn) {
      if (warmTimerRef.current) clearTimeout(warmTimerRef.current);
      setWarmingUp(false);
      setDarkZeroed(false);
      setShutterClosed(false);
      onChangeExp05State((p) => ({ ...p, powerOn: false }));
    } else {
      onChangeExp05State((p) => ({ ...p, powerOn: true }));
      setWarmingUp(true);
      warmTimerRef.current = setTimeout(() => setWarmingUp(false), 1300);
    }
  };

  const handleDispenseStation = () => {
    if (activeStation === "kmno4" && !kmno4BuretteFilled) {
      showBanner("Fill Burette 1 (0.01 M KMnO₄) from the Stockroom first.");
      return;
    }
    if (activeStation === "water" && !waterBuretteFilled) {
      showBanner("Fill Burette 2 (Distilled Water) from the Stockroom first.");
      return;
    }

    // Strict per-flask volume limit guards
    if (activeStation === "kmno4" && activeBeaker.kmno4Ml >= activeBeaker.targetKmno4) {
      showBanner(
        `Flask #${activeBeaker.id} (${activeBeaker.targetConc.toFixed(3)} M) only needs ${activeBeaker.targetKmno4} mL KMnO₄. Switch to Water (${activeBeaker.targetWater} mL).`
      );
      return;
    }
    if (activeStation === "water" && activeBeaker.waterMl >= activeBeaker.targetWater) {
      showBanner(
        activeBeaker.targetWater === 0
          ? `Flask #${activeBeaker.id} (0.010 M) needs 0 mL Water — only 10 mL KMnO₄.`
          : `Flask #${activeBeaker.id} (${activeBeaker.targetConc.toFixed(3)} M) only needs ${activeBeaker.targetWater} mL Water. Switch to KMnO₄ (${activeBeaker.targetKmno4} mL).`
      );
      return;
    }

    if (currentTotalMl >= 10) {
      showBanner(`Flask #${activeBeaker.id} is already complete at 10.0 mL! Pick the next flask.`);
      return;
    }

    setStopcockOpen(true);
    if (stopcockTimerRef.current) clearTimeout(stopcockTimerRef.current);
    stopcockTimerRef.current = setTimeout(() => setStopcockOpen(false), 320);

    setDropPulse((k) => k + 1);
    onChangeExp05State((prev) => ({
      ...prev,
      beakers: prev.beakers.map((b, idx) => {
        if (idx !== prev.activeBeakerIdx) return b;
        return prev.activeStation === "kmno4"
          ? { ...b, kmno4Ml: Math.min(b.targetKmno4, b.kmno4Ml + 2) }
          : { ...b, waterMl: Math.min(b.targetWater, b.waterMl + 2) };
      }),
    }));
  };

  const handleEmptyCurrentBeaker = () => {
    onChangeExp05State((prev) => ({
      ...prev,
      beakers: prev.beakers.map((b, idx) =>
        idx === prev.activeBeakerIdx ? { ...b, kmno4Ml: 0, waterMl: 0 } : b
      ),
    }));
  };

  const handleStepWavelength = (dir) => {
    const curIdx = Math.max(
      0,
      COLORIMETER_FILTERS.findIndex((f) => f.wl === wavelength)
    );
    const nextIdx = (curIdx + dir + COLORIMETER_FILTERS.length) % COLORIMETER_FILTERS.length;
    onChangeExp05State((p) => ({ ...p, wavelength: COLORIMETER_FILTERS[nextIdx].wl }));
  };

  const handleSetDarkZero = () => {
    if (!powerOn) {
      showBanner("Switch ON the colorimeter first.");
      return;
    }
    if (warmingUp) {
      showBanner("Lamp is still warming up.");
      return;
    }
    setShutterClosed(true);
    setDarkZeroed(true);
    showBanner("Shutter closed — 0% T baseline adjusted.");
    setTimeout(() => setShutterClosed(false), 700);
  };

  const handleSetHundredZero = () => {
    if (!powerOn) {
      showBanner("Switch ON the colorimeter first.");
      return;
    }
    if (warmingUp) {
      showBanner("Lamp is still warming up.");
      return;
    }
    if (cuvetteSample !== "blank") {
      showBanner("Insert the Blank (H₂O) cuvette first to set 100% T.");
      return;
    }
    setShutterClosed(false);
    onChangeExp05State((prev) => ({
      ...prev,
      zeroedWavelengths: { ...prev.zeroedWavelengths, [prev.wavelength]: true },
    }));
    showBanner(`Calibrated 100% T (0.000 Abs) at ${wavelength} nm.`);
  };

  // Sub-part inside Part C: clicking empty Unknown cuvette pours it with animation first
  const handleSelectCuvette = (key) => {
    if (part === "C" && key === "unknown" && !unknownFilled) {
      const k = Date.now();
      setUnknownPourKey(k);
      if (unkPourTimerRef.current) clearTimeout(unkPourTimerRef.current);
      unkPourTimerRef.current = setTimeout(() => {
        setUnknownFilled(true);
        setUnknownPourKey(0);
        showBanner("Unknown KMnO₄ cuvette filled! Click UNK again to insert.");
      }, 950);
      return;
    }

    onChangeExp05State((p) => ({
      ...p,
      cuvetteSample: key,
      unknownLoaded: key === "unknown" ? true : p.unknownLoaded,
    }));
  };

  const handleLogColorimeter = () => {
    if (!powerOn) {
      showBanner("Switch ON the colorimeter first.");
      return;
    }
    if (!isZeroed) {
      showBanner(`Insert Blank & press 'Set 100% T' at ${wavelength} nm first.`);
      return;
    }
    if (cuvetteSample === "none" || cuvetteSample === "blank") {
      showBanner("Insert a KMnO₄ sample cuvette to log its absorbance.");
      return;
    }

    if (part === "B") {
      onChangeExp05State((prev) => {
        const filtered = prev.lambdaLogs.filter((l) => l.wavelength !== prev.wavelength);
        return {
          ...prev,
          lambdaLogs: [
            ...filtered,
            {
              wavelength: prev.wavelength,
              absorbance: liveReading.absorbance,
              transmittance: liveReading.transmittance,
            },
          ].sort((a, b) => a.wavelength - b.wavelength),
        };
      });
      return;
    }

    if (part === "C") {
      if (wavelength !== bestLambda) {
        showBanner(`Select λmax = ${bestLambda} nm on the filter wheel before logging Part C.`);
        return;
      }
      const isUnk = cuvetteSample === "unknown";
      const srMap = {
        "0.002": 1,
        "0.004": 2,
        "0.006": 3,
        "0.008": 4,
        "0.010": 5,
        unknown: 6,
      };
      onChangeExp05State((prev) => {
        const filtered = prev.beerLogs.filter((r) => r.sampleKey !== cuvetteSample);
        return {
          ...prev,
          beerLogs: [
            ...filtered,
            {
              srNo: srMap[cuvetteSample] || prev.beerLogs.length + 1,
              sampleKey: cuvetteSample,
              label: isUnk ? "Unknown" : cuvetteSample,
              conc: isUnk ? null : parseFloat(cuvetteSample),
              isUnknown: isUnk,
              absorbance: liveReading.absorbance,
              transmittance: liveReading.transmittance,
            },
          ].sort((a, b) => a.srNo - b.srNo),
        };
      });
    }
  };

  const handleFullReset = () => {
    if (warmTimerRef.current) clearTimeout(warmTimerRef.current);
    if (pourTimerRef.current) clearTimeout(pourTimerRef.current);
    if (unkPourTimerRef.current) clearTimeout(unkPourTimerRef.current);
    setWarmingUp(false);
    setDarkZeroed(false);
    setShutterClosed(false);
    setBurettePourAnim(null);
    setUnknownFilled(false);
    setUnknownPourKey(0);
    onReset?.();
  };

  const logDisabled = cuvetteSample === "none" || cuvetteSample === "blank";
  const logLabel =
    cuvetteSample === "none"
      ? "Insert Sample"
      : cuvetteSample === "blank"
      ? "Blank Loaded"
      : part === "B"
      ? `Log ${wavelength} nm`
      : cuvetteSample === "unknown"
      ? "Log Unknown"
      : `Log ${cuvetteSample} M`;

  // Floating Completion Popup Above Bottom Dock (removed from bottom bar)
  const knownCountC = beerLogs.filter((r) => !r.isUnknown).length;
  const unknownLoggedC = beerLogs.some((r) => r.isUnknown);

  let completionPopup = null;
  if (part === "A" && preparedCount === 5) {
    completionPopup = {
      title: "Part A Complete — All 5 Standard Flasks Ready",
      ctaLabel: "Move to Part B (λmax)",
      onCta: () =>
        onChangeExp05State((p) => ({
          ...p,
          part: "B",
          wavelength: 400,
          cuvetteSample: "none",
        })),
    };
  } else if (part === "B" && lambdaLogs.length >= 8) {
    completionPopup = {
      title: `Part B Complete — Peak λmax = ${bestLambda} nm`,
      ctaLabel: `Move to Part C (${bestLambda} nm)`,
      onCta: () =>
        onChangeExp05State((p) => ({
          ...p,
          part: "C",
          wavelength: bestLambda,
          cuvetteSample: "blank",
          zeroedWavelengths: { ...p.zeroedWavelengths, [bestLambda]: false },
        })),
    };
  } else if (part === "C" && knownCountC >= 5 && unknownLoggedC) {
    completionPopup = {
      title: "Experiment Complete — All Readings Logged",
      ctaLabel: "Lab Report",
      onCta: () => onOpenReport?.(),
    };
  }

  return (
    <main
      style={{
        width: "100%",
        height: "100%",
        paddingTop: "64px",
        paddingBottom: "62px",
        paddingLeft: isMobile ? "12px" : "calc(clamp(220px, 19.5vw, 268px) + 14px)",
        paddingRight: isMobile ? "12px" : "calc(clamp(248px, 21.5vw, 298px) + 14px)",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        userSelect: "none",
      }}
    >
      <style>{`
        @keyframes colDropFall {
          0% {
            transform: translate3d(0, 0, 0) scale(0.82);
            opacity: 0;
          }
          15% {
            opacity: 1;
          }
          85% {
            opacity: 1;
          }
          100% {
            transform: translate3d(0, var(--col-drop-dist, 56px), 0) scale(1.08);
            opacity: 0;
          }
        }
        @keyframes colRipple {
          0% {
            transform: scaleX(0.25);
            opacity: 0.95;
          }
          100% {
            transform: scaleX(2.1);
            opacity: 0;
          }
        }
        .col-drop-fall {
          transform-box: fill-box;
          transform-origin: center top;
          animation: colDropFall 0.38s cubic-bezier(0.4, 0, 0.85, 0.5) forwards;
          will-change: transform, opacity;
        }
        .col-ripple {
          transform-box: fill-box;
          transform-origin: center;
          animation: colRipple 0.42s ease-out 0.28s forwards;
          opacity: 0;
          will-change: transform, opacity;
        }
        @keyframes colFlaskPlace {
          0% { transform: translateY(34px) scale(0.84); opacity: 0.35; }
          65% { transform: translateY(-4px) scale(1.02); opacity: 1; }
          100% { transform: translateY(0px) scale(1); opacity: 1; }
        }
        @keyframes colSvgStream {
          0%, 15% { opacity: 0; }
          25%, 78% { opacity: 0.95; }
          100% { opacity: 0; }
        }
        @keyframes colWarmWidth {
          0% { width: 0px; }
          100% { width: 192px; }
        }
        @keyframes colPopupIn {
          0% { opacity: 0; transform: translate(-50%, 8px) scale(0.97); }
          100% { opacity: 1; transform: translate(-50%, 0px) scale(1); }
        }
        @keyframes colGraphBackdropIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes colGraphBackdropOut { from { opacity: 1; } to { opacity: 0; } }
        @keyframes colGraphMax {
          0% { opacity: 0.25; transform: scale(0.88); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes colGraphMin {
          0% { opacity: 1; transform: scale(1); }
          100% { opacity: 0; transform: scale(0.88); }
        }
        .col-flask-place {
          transform-box: fill-box;
          transform-origin: center bottom;
          animation: colFlaskPlace 0.38s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @keyframes colSvgPourDown {
          0% {
            opacity: 0;
            transform: translate(calc(-100% + 14px), calc(-100% - 10px)) rotate(0deg);
          }
          20% {
            opacity: 1;
            transform: translate(calc(-100% + 6px), calc(-100% + 4px)) rotate(-125deg);
          }
          80% {
            opacity: 1;
            transform: translate(calc(-100% + 6px), calc(-100% + 4px)) rotate(-125deg);
          }
          100% {
            opacity: 0;
            transform: translate(calc(-100% + 14px), calc(-100% - 10px)) rotate(-20deg);
          }
        }

.col-svg-pour-down {
  animation: colSvgPourDown 1.05s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
        .col-svg-stream {
          animation: colSvgStream 1.0s ease forwards;
        }
        .col-warm-rect {
          animation: colWarmWidth 1.3s linear forwards;
        }
      `}</style>

      {/* Validation Banner */}
      {banner && (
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
            background: "rgba(15, 23, 42, 0.92)",
            color: "#fbbf24",
            fontSize: "11px",
            fontWeight: 700,
            maxWidth: "min(520px, 56vw)",
          }}
        >
          <AlertTriangle size={13} style={{ flexShrink: 0 }} />
          <span>{banner}</span>
        </div>
      )}

      {/* ==================== PART A: OPEN BENCHTOP DOUBLE-BURETTE STAND ==================== */}
      {part === "A" && (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "4px",
            minHeight: 0,
          }}
        >
          <span
            className="apple-glass-pill"
            style={{
              padding: "3px 12px",
              fontSize: "10px",
              fontWeight: 800,
              color: "#e2e8f0",
              borderColor: "rgba(232, 121, 249, 0.35)",
              flexShrink: 0,
            }}
          >
            {`Part A · Dilution Bench (${preparedCount}/5 Prepared)`}
          </span>

          <div
            style={{
              flex: 1,
              width: "100%",
              minHeight: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <PartADilutionBench
              kmno4BuretteFilled={kmno4BuretteFilled}
              waterBuretteFilled={waterBuretteFilled}
              burettePourAnim={burettePourAnim}
              beakers={beakers}
              activeBeakerIdx={activeBeakerIdx}
              activeStation={activeStation}
              dropPulse={dropPulse}
              stopcockOpen={stopcockOpen}
              flaskSwitchKey={flaskSwitchKey}
              onSelectStation={(st) =>
                onChangeExp05State((p) => ({ ...p, activeStation: st }))
              }
              onSelectBeaker={handleSelectBeaker}
            />
          </div>
        </div>
      )}

      {/* ==================== PART B & C: SIDE-BY-SIDE INSTRUMENT + GRAPH ==================== */}
      {(part === "B" || part === "C") && (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: isMobile ? "column" : "row",
            alignItems: "center",
            justifyContent: "center",
            gap: isMobile ? "10px" : "14px",
            minHeight: 0,
          }}
        >
          <div
            style={{
              flex: 1,
              minWidth: 0,
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <PhotoColorimeterInstrument
              part={part}
              powerOn={powerOn}
              warmingUp={warmingUp}
              shutterClosed={shutterClosed}
              darkZeroed={darkZeroed}
              isZeroed={isZeroed}
              wavelength={wavelength}
              cuvetteSample={cuvetteSample}
              unknownConc={unknownConc}
              unknownFilled={unknownFilled}
              unknownPourKey={unknownPourKey}
              liveReading={liveReading}
              lambdaLogs={lambdaLogs}
              beerLogs={beerLogs}
              onTogglePower={handleTogglePower}
              onSelectWavelength={(wl) =>
                onChangeExp05State((p) => ({ ...p, wavelength: wl }))
              }
              onStepWavelength={handleStepWavelength}
              onSetDarkZero={handleSetDarkZero}
              onSetHundredZero={handleSetHundredZero}
              onSelectCuvette={handleSelectCuvette}
            />
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "10px",
              flexShrink: 0,
              width: isMobile ? "100%" : "auto",
            }}
          >
            <ColorimetryGraphWindow
              mode={part}
              lambdaLogs={lambdaLogs}
              beerLogs={beerLogs}
              isMobile={isMobile}
            />
          </div>
        </div>
      )}

      {/* ==================== FLOATING NEXT FLASK POPUP ==================== */}
      {!completionPopup && activePrepared && nextFlaskIdx !== null && (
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
            background: "rgba(15, 23, 42, 0.9)",
            backdropFilter: "blur(18px)",
            border: "1px solid rgba(56, 189, 248, 0.42)",
            boxShadow: "0 12px 30px rgba(2, 6, 23, 0.55)",
            animation: "colPopupIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards",
          }}
        >
          <CheckCircle2 size={14} color="var(--accent)" />
          <span
            className="tabular-nums"
            style={{
              fontSize: "11px",
              fontWeight: 800,
              color: "var(--text-primary)",
              whiteSpace: "nowrap",
            }}
          >
            {`Flask #${activeBeaker.id} Ready (${activeBeaker.targetConc.toFixed(3)} M)`}
          </span>
          <button
            onClick={handleNextFlask}
            style={{
              border: "none",
              cursor: "pointer",
              padding: "5px 10px",
              borderRadius: "9px",
              fontSize: "10.5px",
              fontWeight: 800,
              background: "var(--accent)",
              color: "#0f172a",
              display: "flex",
              alignItems: "center",
              gap: "4px",
              whiteSpace: "nowrap",
            }}
          >
            <span>{`Next Flask #${activeBeaker.id + 1}`}</span>
            <ArrowRight size={12} />
          </button>
        </div>
      )}

      {/* ==================== FLOATING PART COMPLETION / LAB REPORT NOTIFICATION ==================== */}
      {completionPopup && (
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
            maxWidth: "min(520px, 50vw)",
            background: "rgba(15, 23, 42, 0.88)",
            backdropFilter: "blur(18px)",
            WebkitBackdropFilter: "blur(18px)",
            border: "1px solid rgba(56, 189, 248, 0.38)",
            boxShadow:
              "0 12px 30px rgba(2, 6, 23, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.08)",
            animation: "colPopupIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards",
          }}
        >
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
          <div
            className="tabular-nums"
            style={{
              fontSize: "11px",
              fontWeight: 800,
              color: "var(--text-primary)",
              whiteSpace: "nowrap",
            }}
          >
            {completionPopup.title}
          </div>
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
            }}
          >
            <span>{completionPopup.ctaLabel}</span>
            <ArrowRight size={12} />
          </button>
        </div>
      )}

      {/* ==================== BOTTOM FLOATING CONTROL DOCK ==================== */}
      <div className="apple-glass-pill valence-bottom-dock">
        {part === "A" ? (
          <>
            <button
              onClick={handleDispenseStation}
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
                background:
                  (activeStation === "kmno4" && kmno4BuretteFilled) ||
                  (activeStation === "water" && waterBuretteFilled)
                    ? "var(--accent)"
                    : "var(--pill-bg)",
                color:
                  (activeStation === "kmno4" && kmno4BuretteFilled) ||
                  (activeStation === "water" && waterBuretteFilled)
                    ? "#0f172a"
                    : "var(--text-muted)",
                whiteSpace: "nowrap",
              }}
            >
              <Droplets size={12} />
              <span>{`+2 mL ${activeStation === "kmno4" ? "KMnO₄" : "H₂O"}`}</span>
            </button>

            <button
              onClick={() =>
                onChangeExp05State((p) => ({
                  ...p,
                  activeStation: p.activeStation === "kmno4" ? "water" : "kmno4",
                }))
              }
              style={{
                display: "flex",
                alignItems: "center",
                gap: "4px",
                border: "1px solid var(--glass-border)",
                cursor: "pointer",
                padding: "5px 10px",
                borderRadius: "999px",
                fontSize: "11px",
                fontWeight: 700,
                background: "var(--pill-bg)",
                color: "var(--text-primary)",
                whiteSpace: "nowrap",
              }}
            >
              <ArrowLeftRight size={11} />
              <span>{`Switch to ${activeStation === "kmno4" ? "Water" : "KMnO₄"}`}</span>
            </button>

            <button
              onClick={handleEmptyCurrentBeaker}
              style={{
                border: "1px solid var(--glass-border)",
                cursor: "pointer",
                padding: "5px 9px",
                borderRadius: "999px",
                fontSize: "11px",
                fontWeight: 600,
                background: "var(--pill-bg)",
                color: "var(--text-secondary)",
                whiteSpace: "nowrap",
              }}
            >
              {`Empty #${activeBeaker.id}`}
            </button>
          </>
        ) : (
          <>
            <button
              onClick={handleSetDarkZero}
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
                background: darkZeroed ? "rgba(34, 197, 94, 0.2)" : "var(--pill-bg)",
                color: darkZeroed ? "#4ade80" : "var(--text-primary)",
                whiteSpace: "nowrap",
              }}
            >
              {darkZeroed && <Check size={11} />}
              <span>0% T</span>
            </button>

            <button
              onClick={handleSetHundredZero}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "4px",
                border:
                  !isZeroed && cuvetteSample === "blank"
                    ? "1px solid rgba(56, 189, 248, 0.7)"
                    : "1px solid var(--glass-border)",
                cursor: "pointer",
                padding: "5px 9px",
                borderRadius: "999px",
                fontSize: "11px",
                fontWeight: 700,
                background: isZeroed
                  ? "rgba(34, 197, 94, 0.2)"
                  : !isZeroed && cuvetteSample === "blank"
                  ? "rgba(56, 189, 248, 0.16)"
                  : "var(--pill-bg)",
                color: isZeroed ? "#4ade80" : "var(--text-primary)",
                whiteSpace: "nowrap",
              }}
            >
              <Eye size={11} />
              <span>{isZeroed ? "100% T ✓" : "100% T"}</span>
            </button>

            <button
              onClick={handleLogColorimeter}
              disabled={logDisabled}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "4px",
                border: "none",
                cursor: logDisabled ? "not-allowed" : "pointer",
                padding: "5px 11px",
                borderRadius: "999px",
                fontSize: "11px",
                fontWeight: 700,
                background: logDisabled ? "var(--pill-bg)" : "var(--accent)",
                color: logDisabled ? "var(--text-muted)" : "#0f172a",
                opacity: logDisabled ? 0.65 : 1,
                whiteSpace: "nowrap",
              }}
            >
              <BookmarkCheck size={12} />
              <span>{logLabel}</span>
            </button>
          </>
        )}

        <div
          style={{
            width: "1px",
            height: "16px",
            background: "var(--glass-border)",
            margin: "0 1px",
            flexShrink: 0,
          }}
        />
        <button
          onClick={handleFullReset}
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