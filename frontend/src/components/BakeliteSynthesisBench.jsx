import React, { useState, useEffect, useRef } from "react";
import {
  RotateCcw,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  X,
  BookmarkCheck,
  Maximize2,
  Minimize2,
  Zap,
  Shield,
  Flame,
  Atom,
  Sparkles,
  Check,
} from "lucide-react";
import ReagentBottle from "./ReagentBottle.jsx";

const SIM_DURATION_SEC = 300; // 5 minutes per manual
const REAL_DURATION_MS = 10000; // 10 seconds real time

const CHEM_ID_MAP = {
  phenol_sol: {
    key: "phenol",
    name: "Phenol",
    volMl: 5.0,
    pourColor: "rgba(254, 243, 199, 0.8)",
  },
  glacial_acetic_acid: {
    key: "acetic",
    name: "Glacial Acetic Acid",
    volMl: 5.0,
    pourColor: "rgba(226, 232, 240, 0.72)",
  },
  formaldehyde_sol: {
    key: "formaldehyde",
    name: "40% Formaldehyde",
    volMl: 2.5,
    pourColor: "rgba(186, 230, 253, 0.76)",
  },
  hcl_conc: {
    key: "hcl",
    name: "Conc. HCl",
    volMl: 2.0,
    pourColor: "rgba(253, 224, 71, 0.75)",
  },
};

export function createInitialExp10State() {
  return {
    beakerWrapped: false,
    added: {
      phenol: false,
      acetic: false,
      formaldehyde: false,
      hcl: false,
    },
    totalVolMl: 0,
    stirring: false,
    elapsedSimSec: 0,
    temperatureC: 25.0,
    peakTempC: 25.0,
    completed: false,
    loggedResult: false,
    testedProps: {
      hard: false,
      infusible: false,
      insulator: false,
      waterproof: false,
    },
    pourEvent: null, // { key, chem, pourColor }
    notice: null, // { id, text }
  };
}

export function applyExp10Reagent(prev, chem) {
  const info = CHEM_ID_MAP[chem?.id];
  if (!info) return prev;

  if (prev.stirring && !prev.completed) {
    return {
      ...prev,
      notice: { id: Date.now(), text: "Exothermic condensation and stirring are already in progress." },
    };
  }
  if (prev.added[info.key]) {
    return {
      ...prev,
      notice: { id: Date.now(), text: `${info.name} (${info.volMl.toFixed(1)} mL) has already been added.` },
    };
  }
  if (!prev.beakerWrapped) {
    return {
      ...prev,
      notice: {
        id: Date.now(),
        text: "Wrap the 100 mL beaker with thermal insulation paper first before adding chemicals.",
      },
    };
  }
  if (info.key === "acetic" && !prev.added.phenol) {
    return {
      ...prev,
      notice: { id: Date.now(), text: "Add 5.0 mL Phenol from the Stockroom first." },
    };
  }
  if (info.key === "formaldehyde" && (!prev.added.phenol || !prev.added.acetic)) {
    return {
      ...prev,
      notice: { id: Date.now(), text: "Add 5.0 mL Phenol and 5.0 mL Glacial Acetic Acid first." },
    };
  }
  if (
    info.key === "hcl" &&
    (!prev.added.phenol || !prev.added.acetic || !prev.added.formaldehyde)
  ) {
    return {
      ...prev,
      notice: {
        id: Date.now(),
        text: "Add Phenol, Glacial Acetic Acid, and 40% Formaldehyde before adding Conc. HCl.",
      },
    };
  }

  // Conc. HCl triggers simultaneous slow wall-addition + continuous stirring for 10 seconds
  if (info.key === "hcl") {
    return {
      ...prev,
      notice: null,
      added: { ...prev.added, hcl: true },
      totalVolMl: Number((prev.totalVolMl + info.volMl).toFixed(1)),
      stirring: true,
      temperatureC: 31.5,
      peakTempC: Math.max(prev.peakTempC, 31.5),
      pourEvent: null,
    };
  }

  // Standard stockroom bottle tilt-and-pour into the beaker
  return {
    ...prev,
    notice: null,
    added: { ...prev.added, [info.key]: true },
    totalVolMl: Number((prev.totalVolMl + info.volMl).toFixed(1)),
    pourEvent: {
      key: Date.now(),
      chem,
      pourColor: info.pourColor,
    },
  };
}

export function computeExp10Results(exp10State) {
  if (!exp10State) return null;
  const progress = Math.min(1, (exp10State.elapsedSimSec || 0) / SIM_DURATION_SEC);
  const phase = !exp10State.added?.hcl
    ? exp10State.totalVolMl > 0
      ? "Monomer Solution"
      : "Empty Beaker"
    : progress < 0.28
    ? "Slow HCl Wall-Addition"
    : progress < 0.65
    ? "Exothermic Gelation"
    : progress < 1
    ? "Cross-Linking Cure"
    : "Pink Bakelite Resin";

  return {
    totalVolMl: exp10State.totalVolMl,
    peakTempC: exp10State.peakTempC,
    progress,
    crossLinkPct: Math.round(progress * 100),
    estimatedYieldG: Number((progress * 6.85).toFixed(2)),
    phase,
    completed: Boolean(exp10State.completed),
    loggedResult: Boolean(exp10State.loggedResult),
  };
}

/* ==================== SMOOTH STATIC-BOUND GLOW HELPER ==================== */

function makeGlowFilter(baseShadow, glowColor) {
  return `drop-shadow(${baseShadow}) drop-shadow(0 0 18px ${glowColor})`;
}

/* ==================== EXPANDABLE MOLECULAR POLYMERIZATION ZOOM ==================== */

function MolecularPolymerSVG({ added, stirring, progress, tempC, compact = false }) {
  const hasMonomers = added.phenol || added.formaldehyde;
  const isReacting = added.hcl && (stirring || progress > 0);
  const bridgeAlpha = Math.min(1, progress * 1.6);
  const crossLinkAlpha = Math.max(0, Math.min(1, (progress - 0.35) / 0.55));
  const ringShift = progress * 14;

  const hexPath = (cx, cy, r = 17) => {
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = ((i * 60 - 90) * Math.PI) / 180;
      pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
    }
    return `M ${pts.join(" L ")} Z`;
  };

  if (compact) {
    const compactRings = [42, 90, 138];
    const ringStroke = progress > 0.45 ? "#f472b6" : hasMonomers ? "#38bdf8" : "#334155";
    const ringFill =
      progress > 0.45
        ? "rgba(236, 72, 153, 0.22)"
        : hasMonomers
        ? "rgba(56, 189, 248, 0.1)"
        : "rgba(15, 23, 42, 0.5)";

    return (
      <svg
        width="100%"
        height="58"
        viewBox="0 0 180 58"
        style={{
          display: "block",
          borderRadius: "8px",
          background:
            progress > 0.5
              ? "radial-gradient(circle at 50% 50%, rgba(157, 23, 77, 0.32) 0%, #060d1c 85%)"
              : "radial-gradient(circle at 50% 50%, #0d1b32 0%, #060d1c 85%)",
          border: "1px solid rgba(244, 114, 182, 0.22)",
        }}
      >
        <g opacity={bridgeAlpha} style={{ transition: "opacity 0.35s ease" }}>
          <line x1="54" y1="29" x2="78" y2="29" stroke="#f472b6" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="102" y1="29" x2="126" y2="29" stroke="#f472b6" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="66" cy="29" r="3" fill="#fbcfe8" />
          <circle cx="114" cy="29" r="3" fill="#fbcfe8" />
        </g>

        <g opacity={crossLinkAlpha} style={{ transition: "opacity 0.4s ease" }}>
          {compactRings.map((cx) => (
            <g key={`cl-${cx}`}>
              <line x1={cx} y1="6" x2={cx} y2="16" stroke="#fb7185" strokeWidth="1.6" strokeDasharray="2 2" />
              <line x1={cx} y1="42" x2={cx} y2="52" stroke="#fb7185" strokeWidth="1.6" strokeDasharray="2 2" />
            </g>
          ))}
        </g>

        {compactRings.map((cx) => (
          <g key={cx}>
            <path
              d={hexPath(cx, 29, 12)}
              fill={ringFill}
              stroke={ringStroke}
              strokeWidth="1.6"
              strokeDasharray={hasMonomers ? "none" : "3 2"}
              style={{ transition: "all 0.35s ease" }}
            />
            {hasMonomers && (
              <circle
                cx={cx}
                cy="29"
                r="5.2"
                fill="none"
                stroke={progress > 0.45 ? "#fbcfe8" : "#7dd3fc"}
                strokeWidth="1"
                opacity="0.7"
              />
            )}
          </g>
        ))}

        <rect x="0" y="55" width="180" height="3" fill="rgba(15, 23, 42, 0.7)" />
        <rect
          x="0"
          y="55"
          width={Math.round(progress * 180)}
          height="3"
          fill={progress >= 1 ? "#4ade80" : "#f472b6"}
          style={{ transition: "width 0.2s linear" }}
        />
      </svg>
    );
  }

  const topRow = [
    { x: 78 + ringShift * 0.4, y: 66 },
    { x: 180, y: 66 },
    { x: 282 - ringShift * 0.4, y: 66 },
  ];
  const botRow = [
    { x: 78 + ringShift * 0.4, y: 138 },
    { x: 180, y: 138 },
    { x: 282 - ringShift * 0.4, y: 138 },
  ];

  return (
    <svg
      width="100%"
      viewBox="0 0 360 198"
      style={{
        display: "block",
        borderRadius: compact ? "8px" : "12px",
        background:
          progress > 0.55
            ? "radial-gradient(circle at 50% 54%, rgba(157, 23, 77, 0.36) 0%, #070d1b 82%)"
            : "radial-gradient(circle at 50% 54%, #0d1b32 0%, #050b16 82%)",
        border: "1px solid rgba(244, 114, 182, 0.28)",
        transition: "background 0.6s ease",
      }}
    >
      <g opacity="0.14" stroke="#f472b6" strokeWidth="0.7" strokeDasharray="3 5">
        <line x1="180" y1="24" x2="180" y2="176" />
        <line x1="20" y1="102" x2="340" y2="102" />
      </g>

      <rect x="74" y="6" width="212" height="19" rx="9.5" fill="#091224" stroke="rgba(244,114,182,0.42)" strokeWidth="1" />
      <text x="180" y="18.5" textAnchor="middle" fill={progress >= 1 ? "#f472b6" : isReacting ? "#fde047" : "#94a3b8"} fontSize="8.8" fontWeight="800">
        {progress >= 1
          ? "3D Cross-Linked Bakelite Network"
          : isReacting
          ? "Condensation: −CH₂− Linking + H₂O ↑"
          : hasMonomers
          ? "Phenol + Formaldehyde Monomers"
          : "Add Reagents to View Polymerization"}
      </text>

      {hasMonomers ? (
        <>
          <g opacity={bridgeAlpha} style={{ transition: "opacity 0.35s ease" }}>
            {[topRow, botRow].map((row, rIdx) => (
              <g key={`hrow-${rIdx}`}>
                {[0, 1].map((i) => {
                  const mx = (row[i].x + row[i + 1].x) / 2;
                  const my = row[i].y;
                  return (
                    <g key={`hb-${rIdx}-${i}`}>
                      <line x1={row[i].x + 17} y1={my} x2={row[i + 1].x - 17} y2={my} stroke="#f472b6" strokeWidth="2.4" />
                      <rect x={mx - 15} y={my - 8} width="30" height="16" rx="5" fill="#1e1b2e" stroke="#f472b6" strokeWidth="1" />
                      <text x={mx} y={my + 3} textAnchor="middle" fill="#fbcfe8" fontSize="8" fontWeight="800">CH₂</text>
                    </g>
                  );
                })}
                <line x1={row[0].x - 17} y1={row[0].y} x2={row[0].x - 36} y2={row[0].y} stroke="#f472b6" strokeWidth="2" strokeDasharray="3 3" />
                <line x1={row[2].x + 17} y1={row[2].y} x2={row[2].x + 36} y2={row[2].y} stroke="#f472b6" strokeWidth="2" strokeDasharray="3 3" />
              </g>
            ))}
          </g>

          <g opacity={crossLinkAlpha} style={{ transition: "opacity 0.4s ease" }}>
            {[0, 1, 2].map((i) => {
              const cx = topRow[i].x;
              return (
                <g key={`vb-${i}`}>
                  <line x1={cx} y1="84" x2={cx} y2="120" stroke="#fb7185" strokeWidth="2.6" />
                  <rect x={cx - 15} y="94" width="30" height="16" rx="5" fill="#2d1224" stroke="#fb7185" strokeWidth="1.1" />
                  <text x={cx} y="105" textAnchor="middle" fill="#fecdd3" fontSize="8" fontWeight="800">CH₂</text>
                </g>
              );
            })}
          </g>

          {[...topRow.map((p) => ({ ...p, ohDir: -1 })), ...botRow.map((p) => ({ ...p, ohDir: 1 }))].map((ring, idx) => (
            <g key={`ring-${idx}`}>
              <line x1={ring.x} y1={ring.y + ring.ohDir * 18} x2={ring.x} y2={ring.y + ring.ohDir * 27} stroke="#38bdf8" strokeWidth="1.8" />
              <text x={ring.x} y={ring.y + ring.ohDir * 33 + (ring.ohDir > 0 ? 4 : 2)} textAnchor="middle" fill="#7dd3fc" fontSize="8.5" fontWeight="800">OH</text>
              <path
                d={hexPath(ring.x, ring.y, 17)}
                fill={progress > 0.5 ? "rgba(236, 72, 153, 0.22)" : "rgba(56, 189, 248, 0.12)"}
                stroke={progress > 0.5 ? "#f472b6" : "#94a3b8"}
                strokeWidth="1.8"
              />
              <circle cx={ring.x} cy={ring.y} r="8.5" fill="none" stroke={progress > 0.5 ? "#fbcfe8" : "#64748b"} strokeWidth="1.2" strokeDasharray="3 2" />
            </g>
          ))}

          {added.formaldehyde && progress < 0.7 && (
            <g opacity={Math.max(0, 1 - progress * 1.4)}>
              {[{ x: 129, y: 102 }, { x: 231, y: 102 }].map((m, i) => (
                <g key={`hcho-${i}`} style={{ animation: `hchoFloat 2.4s ease-in-out ${i * 0.6}s infinite` }}>
                  <rect x={m.x - 19} y={m.y - 9} width="38" height="18" rx="9" fill="#082f49" stroke="#38bdf8" strokeWidth="1.1" />
                  <text x={m.x} y={m.y + 3} textAnchor="middle" fill="#bae6fd" fontSize="7.5" fontWeight="800">HCHO</text>
                </g>
              ))}
            </g>
          )}

          {isReacting && progress < 0.98 &&
            [124, 180, 236].map((x, idx) => (
              <g key={`h2o-${idx}`} style={{ animation: `h2oRise 2.1s linear ${(idx * 0.65).toFixed(2)}s infinite` }}>
                <circle cx={x} cy="126" r="10" fill="rgba(14, 165, 233, 0.35)" stroke="#7dd3fc" strokeWidth="1.1" />
                <text x={x} y="129" textAnchor="middle" fill="#e0f2fe" fontSize="7" fontWeight="800">H₂O</text>
              </g>
            ))}
        </>
      ) : (
        <text x="180" y="106" textAnchor="middle" fill="#64748b" fontSize="10" fontWeight="700">
          n(Phenol) + n(HCHO) → Bakelite + n(H₂O)
        </text>
      )}

      {!compact && (
        <>
          <rect x="16" y="177" width="328" height="16" rx="5" fill="rgba(15, 23, 42, 0.85)" stroke="rgba(148,163,184,0.22)" strokeWidth="0.8" />
          <text x="180" y="188" textAnchor="middle" fill="#cbd5e1" fontSize="7.8" fontWeight="700">
            n C₆H₅OH + n HCHO  —(Glacial CH₃COOH / Conc. HCl, {tempC.toFixed(0)}°C)→  Bakelite + n H₂O
          </text>
        </>
      )}
    </svg>
  );
}

/* ==================== STUDIO-GRADE REACTION APPARATUS SVG ==================== */

function StudioReactionApparatus({
  beakerWrapped,
  totalVolMl,
  pourEvent,
  stirring,
  progress,
  tempC,
  completed,
  isDragOver,
  awaitingReagent,
}) {
  const liquidHeight = totalVolMl > 0 ? Math.min(110, 14 + (totalVolMl / 14.5) * 92) : 0;
  const liquidTopY = 266 - liquidHeight;

  const liquidFill =
    progress > 0.62
      ? "url(#exp10PinkResinFill)"
      : progress > 0.22
      ? "url(#exp10BlushGelFill)"
      : "url(#exp10ClearSolFill)";

  const resinHeight = progress > 0.26 ? Math.min(104, ((progress - 0.26) / 0.74) * 102) : 0;
  const showSlowHclWallPour = stirring && progress < 0.82;
  const showVapor = tempC >= 42;

  const glowColor = isDragOver
    ? "rgba(56, 189, 248, 0.78)"
    : completed
    ? "rgba(244, 114, 182, 0.45)"
    : stirring
    ? "rgba(244, 114, 182, 0.34)"
    : awaitingReagent
    ? "rgba(56, 189, 248, 0.35)"
    : "rgba(0, 0, 0, 0)";

  return (
    <div
      style={{
        position: "relative",
        width: "372px",
        height: "312px",
        filter: makeGlowFilter("0 18px 26px rgba(0, 0, 0, 0.48)", glowColor),
        transition: "filter 0.28s ease",
      }}
    >
      {/* Animated Tilting Stockroom Bottle — Mouth Locked to (155, 56) */}
      {pourEvent?.chem && (
        <div
          key={pourEvent.key}
          style={{
            position: "absolute",
            left: "155px",
            top: "56px",
            transform: "translateX(-50%)",
            zIndex: 14,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              transformOrigin: "50% 6%",
              animation: "stockBottlePour 1.15s cubic-bezier(0.22, 1, 0.36, 1) forwards",
            }}
          >
            <ReagentBottle chemical={pourEvent.chem} size="md" />
          </div>
        </div>
      )}

      <svg width="372" height="312" viewBox="0 0 372 312" style={{ overflow: "visible" }}>
        <defs>
          <clipPath id="hqBeakerInner">
            <path d="M 110 92 L 110 252 Q 110 268 128 268 L 244 268 Q 262 268 262 252 L 262 92 Z" />
          </clipPath>

          <linearGradient id="hqGlassBody" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(186, 230, 253, 0.22)" />
            <stop offset="14%" stopColor="rgba(224, 242, 254, 0.06)" />
            <stop offset="82%" stopColor="rgba(15, 23, 42, 0.08)" />
            <stop offset="100%" stopColor="rgba(186, 230, 253, 0.24)" />
          </linearGradient>

          <linearGradient id="hqStandRod" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="45%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>

          <linearGradient id="hqStirrerMotor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>

          <linearGradient id="exp10ClearSolFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(224, 242, 254, 0.34)" />
            <stop offset="100%" stopColor="rgba(148, 163, 184, 0.42)" />
          </linearGradient>

          <linearGradient id="exp10BlushGelFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(251, 207, 232, 0.72)" />
            <stop offset="100%" stopColor="rgba(244, 114, 182, 0.85)" />
          </linearGradient>

          <linearGradient id="exp10PinkResinFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fbcfe8" />
            <stop offset="38%" stopColor="#f472b6" />
            <stop offset="76%" stopColor="#db2777" />
            <stop offset="100%" stopColor="#9d174d" />
          </linearGradient>

          <linearGradient id="hqKraftPaper" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6b4423" />
            <stop offset="22%" stopColor="#a47548" />
            <stop offset="50%" stopColor="#c49566" />
            <stop offset="78%" stopColor="#9a6b3f" />
            <stop offset="100%" stopColor="#5c391c" />
          </linearGradient>

          <pattern id="paperGrainPattern" width="8" height="8" patternUnits="userSpaceOnUse">
            <line x1="0" y1="4" x2="8" y2="4" stroke="rgba(45, 24, 10, 0.14)" strokeWidth="0.7" />
            <circle cx="3" cy="2" r="0.6" fill="rgba(254, 243, 199, 0.12)" />
          </pattern>

          <linearGradient id="hqPadGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>

        {/* Retort Stand Base Plate */}
        <rect x="24" y="272" width="324" height="14" rx="6" fill="url(#hqPadGrad)" stroke="#64748b" strokeWidth="1.2" />
        <rect x="92" y="268" width="188" height="7" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1" />

        {/* Vertical Chrome Support Rod */}
        <rect x="44" y="20" width="9" height="252" rx="4" fill="url(#hqStandRod)" stroke="#475569" strokeWidth="0.8" />
        <rect x="38" y="28" width="22" height="16" rx="3.5" fill="#1e293b" stroke="#64748b" strokeWidth="1" />
        <rect x="58" y="33" width="106" height="6" rx="2.5" fill="url(#hqStandRod)" />

        {/* Overhead Stirrer Motor */}
        <g>
          <rect
            x="158"
            y="16"
            width="56"
            height="36"
            rx="7"
            fill="url(#hqStirrerMotor)"
            stroke={stirring ? "#f472b6" : "#475569"}
            strokeWidth="1.3"
          />
          <text x="186" y="31" textAnchor="middle" fill="#cbd5e1" fontSize="6.5" fontWeight="800" letterSpacing="0.06em">
            STIRRER
          </text>
          <circle cx="171" cy="42" r="2.8" fill={stirring ? "#22c55e" : "#475569"} />
          <text x="191" y="44.5" textAnchor="middle" fill={stirring ? "#4ade80" : "#64748b"} fontSize="6.5" fontWeight="800" fontFamily="monospace">
            {stirring ? "180 RPM" : "IDLE"}
          </text>
          <rect x="178" y="52" width="16" height="6" rx="1.5" fill="#64748b" stroke="#94a3b8" strokeWidth="0.8" />
          <rect x="181" y="58" width="10" height="6" rx="1.5" fill="#94a3b8" stroke="#cbd5e1" strokeWidth="0.7" />
        </g>

        {/* Digital Thermocouple Stand */}
        <g>
          <rect x="282" y="128" width="80" height="58" rx="10" fill="#091224" stroke={tempC > 45 ? "rgba(251,146,60,0.65)" : "#334155"} strokeWidth="1.3" />
          <text x="292" y="142" fill="#64748b" fontSize="6.8" fontWeight="800" letterSpacing="0.06em">
            {tempC > 45 ? "EXOTHERM" : "PROBE TEMP"}
          </text>
          <text x="352" y="162" textAnchor="end" fill={tempC > 45 ? "#fb923c" : "#38bdf8"} fontSize="14.5" fontWeight="800" fontFamily="monospace">
            {tempC.toFixed(1)}°C
          </text>
          <rect x="291" y="170" width="62" height="6" rx="3" fill="#1e293b" />
          <rect
            x="291"
            y="170"
            width={Math.min(62, Math.max(6, ((tempC - 20) / 68) * 62))}
            height="6"
            rx="3"
            fill={tempC > 55 ? "#ef4444" : tempC > 38 ? "#fb923c" : "#38bdf8"}
            style={{ transition: "width 0.25s linear" }}
          />
          <path d="M 282 146 Q 272 146 270 118 L 266 90 Q 262 84 256 92 L 256 178" fill="none" stroke="#94a3b8" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="256" cy="178" r="2.6" fill="#fb923c" />
        </g>

        {/* Exothermic Vapor Wisps */}
        {showVapor && (
          <g opacity={Math.min(0.85, (tempC - 40) / 38)}>
            {[146, 186, 224].map((x, idx) => (
              <path
                key={x}
                d={`M ${x} 82 Q ${x - 8} 66 ${x + 4} 50 Q ${x + 10} 38 ${x} 24`}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="2.4"
                strokeLinecap="round"
                style={{ animation: `vaporRise 2.1s ease-in-out ${(idx * 0.45).toFixed(2)}s infinite` }}
              />
            ))}
          </g>
        )}

        {/* Stockroom Pour Stream */}
        {pourEvent && (
          <g key={`stream-${pourEvent.key}`}>
            <path
              d={`M 155 58 Q 160 104 164 ${Math.max(120, liquidTopY + 4)}`}
              fill="none"
              stroke={pourEvent.pourColor}
              strokeWidth="5.2"
              strokeLinecap="round"
              style={{
                transformOrigin: "155px 58px",
                animation: "pourStreamFall 1.15s ease-in-out forwards",
              }}
            />
            <path
              d={`M 155 58 Q 160 104 164 ${Math.max(120, liquidTopY + 4)}`}
              fill="none"
              stroke="rgba(255, 255, 255, 0.45)"
              strokeWidth="1.6"
              strokeLinecap="round"
              style={{
                transformOrigin: "155px 58px",
                animation: "pourStreamFall 1.15s ease-in-out forwards",
              }}
            />
            <ellipse
              cx="164"
              cy={Math.max(120, liquidTopY + 2)}
              rx="14"
              ry="3.5"
              fill="none"
              stroke={pourEvent.pourColor}
              strokeWidth="2"
              style={{
                transformOrigin: `164px ${Math.max(120, liquidTopY + 2)}px`,
                animation: "pourSplashRipple 0.75s ease-out 0.32s forwards",
                opacity: 0,
              }}
            />
          </g>
        )}

        {/* Borosilicate HCl Dropper & Wall Drip */}
        {showSlowHclWallPour && (
          <g>
            <defs>
              <radialGradient id="hqDropperBulb" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#f87171" />
                <stop offset="55%" stopColor="#dc2626" />
                <stop offset="100%" stopColor="#7f1d1d" />
              </radialGradient>
              <linearGradient id="hqDropperGlass" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="rgba(186,230,253,0.42)" />
                <stop offset="45%" stopColor="rgba(255,255,255,0.12)" />
                <stop offset="100%" stopColor="rgba(186,230,253,0.36)" />
              </linearGradient>
              <linearGradient id="hqHclAcid" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="100%" stopColor="#eab308" />
              </linearGradient>
            </defs>

            <g transform="translate(257, 87) rotate(32)">
              <g style={{ transformOrigin: "0px -74px", animation: "dropperBulbSqueeze 1.1s ease-in-out infinite" }}>
                <path
                  d="M -9 -68 C -13 -82, -9 -98, 0 -98 C 9 -98, 13 -82, 9 -68 Z"
                  fill="url(#hqDropperBulb)"
                  stroke="#fca5a5"
                  strokeWidth="0.9"
                />
                <ellipse cx="-3.5" cy="-84" rx="2.3" ry="6.5" fill="rgba(255,255,255,0.24)" transform="rotate(-12 -3.5 -84)" />
              </g>
              <rect x="-8.5" y="-70" width="17" height="5.5" rx="2" fill="#991b1b" stroke="#fca5a5" strokeWidth="0.7" />
              <rect x="-7" y="-65" width="14" height="3.5" rx="1" fill="#475569" />

              <path
                d="M -6 -61.5 L -6 -22 L -2.2 -5 L -1.3 0 L 1.3 0 L 2.2 -5 L 6 -22 L 6 -61.5 Z"
                fill="url(#hqDropperGlass)"
                stroke="rgba(224,242,254,0.75)"
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
              <path
                d={`M -4.7 ${-56 + progress * 34} L -4.7 -22 L -1.6 -5 L -0.9 -0.5 L 0.9 -0.5 L 1.6 -5 L 4.7 -22 L 4.7 ${-56 + progress * 34} Z`}
                fill="url(#hqHclAcid)"
                opacity="0.82"
              />
              <line x1="-3.4" y1="-58" x2="-3.4" y2="-23" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" strokeLinecap="round" />
              {[-52, -44, -36, -28].map((ty) => (
                <line key={ty} x1="1.5" y1={ty} x2="5" y2={ty} stroke="rgba(226,232,240,0.6)" strokeWidth="0.8" />
              ))}
            </g>

            <path
              d={`M 257 88 Q 260 112 260 ${Math.max(130, liquidTopY + 4)}`}
              fill="none"
              stroke="rgba(253, 224, 71, 0.35)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />

            {[0, 0.37, 0.74].map((delaySec, idx) => (
              <g key={idx} transform="translate(259, 88)">
                <g
                  style={{
                    opacity: 0,
                    transformOrigin: "0px 0px",
                    animation: `hclWallDrip 1.1s cubic-bezier(0.45, 0.05, 0.55, 0.95) ${delaySec}s infinite`,
                  }}
                >
                  <path
                    d="M 0 0 C 0 0, -3.5 5.8, -3.5 8.2 A 3.5 3.5 0 0 0 3.5 8.2 C 3.5 5.8, 0 0, 0 0 Z"
                    fill="#fde047"
                    stroke="#fef9c3"
                    strokeWidth="0.7"
                  />
                  <circle cx="-1.1" cy="7.6" r="0.95" fill="rgba(255,255,255,0.78)" />
                </g>
              </g>
            ))}

            <rect x="278" y="42" width="84" height="20" rx="7" fill="rgba(127, 29, 29, 0.88)" stroke="rgba(253, 224, 71, 0.55)" strokeWidth="1" />
            <text x="320" y="55" textAnchor="middle" fill="#fef08a" fontSize="7.6" fontWeight="800">
              Conc. HCl Wall Drip
            </text>
          </g>
        )}

        {/* 100 mL Borosilicate Glass Beaker */}
        <path
          d="M 98 84 Q 106 86 108 94 L 108 252 Q 108 270 128 270 L 244 270 Q 264 270 264 252 L 264 94 Q 266 86 272 84"
          fill="url(#hqGlassBody)"
          stroke={isDragOver ? "#38bdf8" : completed ? "rgba(244, 114, 182, 0.72)" : "rgba(186, 230, 253, 0.58)"}
          strokeWidth={isDragOver ? "2.4" : "2"}
          strokeLinejoin="round"
        />

        {/* Clipped Liquid, Vortex & Rising Bakelite */}
        <g clipPath="url(#hqBeakerInner)">
          {liquidHeight > 0 && (
            <rect
              x="108"
              y={liquidTopY}
              width="156"
              height={liquidHeight}
              fill={liquidFill}
              style={{
                transition: "y 0.75s cubic-bezier(0.22, 1, 0.36, 1), height 0.75s cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />
          )}

          {liquidHeight > 0 && (
            <>
              <ellipse
                cx="186"
                cy={liquidTopY}
                rx="76"
                ry={stirring ? "7" : "5"}
                fill={progress > 0.3 ? "rgba(251, 207, 232, 0.62)" : "rgba(224, 242, 254, 0.42)"}
                style={{ transition: "cy 0.75s cubic-bezier(0.22, 1, 0.36, 1)" }}
              />
              {stirring && (
                <ellipse
                  cx="186"
                  cy={liquidTopY + 1}
                  rx="36"
                  ry="4"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.65)"
                  strokeWidth="1.4"
                  style={{ transformOrigin: `186px ${liquidTopY + 1}px`, animation: "vortexPulse 0.9s ease-out infinite" }}
                />
              )}
            </>
          )}

          {stirring &&
            progress > 0.1 &&
            progress < 0.88 &&
            [132, 156, 184, 212, 238].map((bx, i) => (
              <circle
                key={bx}
                cx={bx}
                cy={246 - (i % 3) * 14}
                r={2.8 + (i % 2)}
                fill="rgba(255, 255, 255, 0.72)"
                style={{ animation: `bubblePop 1.05s ease-in ${(i * 0.19).toFixed(2)}s infinite` }}
              />
            ))}

          {resinHeight > 2 && (
            <g>
              <path
                d={`M 110 268 L 110 ${266 - resinHeight * 0.74}
                    Q 134 ${266 - resinHeight * 1.08} 162 ${266 - resinHeight * 0.92}
                    Q 188 ${266 - resinHeight * 1.15} 216 ${266 - resinHeight * 0.95}
                    Q 242 ${266 - resinHeight * 1.06} 262 ${266 - resinHeight * 0.76}
                    L 262 268 Z`}
                fill="url(#exp10PinkResinFill)"
                stroke="#fbcfe8"
                strokeWidth="1.4"
              />
              <ellipse cx="156" cy={266 - resinHeight * 0.56} rx="18" ry="8" fill="rgba(255, 255, 255, 0.24)" transform="rotate(-10 156 220)" />
              <ellipse cx="218" cy={266 - resinHeight * 0.44} rx="14" ry="6.5" fill="rgba(131, 24, 67, 0.32)" />
            </g>
          )}
        </g>

        {/* Continuous Glass Stirrer Shaft */}
        <g style={{ opacity: stirring ? 1 : 0.35, transition: "opacity 0.35s ease" }}>
          <line x1="186" y1="61" x2="186" y2="244" stroke="rgba(224, 242, 254, 0.88)" strokeWidth="5.2" strokeLinecap="round" />
          <line x1="184.5" y1="61" x2="184.5" y2="244" stroke="rgba(255, 255, 255, 0.65)" strokeWidth="1.5" strokeLinecap="round" />
          <g
            style={{
              transformOrigin: "186px 241px",
              animation: stirring ? "paddleSpin 0.55s linear infinite" : "none",
            }}
          >
            <rect x="152" y="236" width="68" height="11" rx="5.5" fill="rgba(224, 242, 254, 0.75)" stroke="#bae6fd" strokeWidth="1.2" />
            <circle cx="186" cy="241.5" r="3" fill="#e0f2fe" />
          </g>
        </g>

        {/* Glass Specular Reflections & Graduations */}
        <path d="M 116 98 L 125 98 L 125 252 Q 118 250 116 244 Z" fill="rgba(255, 255, 255, 0.11)" />
        <path d="M 251 102 L 256 102 L 256 246 L 251 246 Z" fill="rgba(186, 230, 253, 0.09)" />
        <path d="M 118 264 Q 186 271 254 264" fill="none" stroke="rgba(224, 242, 254, 0.48)" strokeWidth="2.4" strokeLinecap="round" />
        <ellipse cx="186" cy="86" rx="81" ry="6" fill="none" stroke="rgba(224, 242, 254, 0.52)" strokeWidth="1.5" />

        {[114, 146, 178, 210, 242].map((y, idx) => (
          <g key={y}>
            <line x1="112" y1={y} x2="124" y2={y} stroke="rgba(226, 232, 240, 0.52)" strokeWidth="1.1" />
            <text x="128" y={y + 3} fill="rgba(226, 232, 240, 0.52)" fontSize="7.5" fontWeight="700" fontFamily="monospace">
              {100 - idx * 20}
            </text>
          </g>
        ))}

        {/* Twine-Tied Thermal Insulation Paper Wrap */}
        <g
          style={{
            opacity: beakerWrapped ? 1 : 0,
            transform: beakerWrapped ? "translateY(0px) scaleY(1)" : "translateY(22px) scaleY(0.85)",
            transformOrigin: "186px 258px",
            transition: "all 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
            pointerEvents: "none",
          }}
        >
          <rect x="103" y="136" width="166" height="128" rx="10" fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth="4" />
          <path d="M 103 134 L 138 134 L 138 262 L 114 262 Q 103 260 103 248 Z" fill="url(#hqKraftPaper)" stroke="#d6b38b" strokeWidth="1.1" />
          <path d="M 103 134 L 138 134 L 138 262 L 114 262 Q 103 260 103 248 Z" fill="url(#paperGrainPattern)" />
          <path d="M 234 134 L 269 134 L 269 248 Q 269 260 258 262 L 234 262 Z" fill="url(#hqKraftPaper)" stroke="#d6b38b" strokeWidth="1.1" />
          <path d="M 234 134 L 269 134 L 269 248 Q 269 260 258 262 L 234 262 Z" fill="url(#paperGrainPattern)" />
          <rect x="102" y="130" width="168" height="14" rx="4" fill="url(#hqKraftPaper)" stroke="#e6c8a2" strokeWidth="1" />
          <rect x="108" y="251" width="156" height="13" rx="4" fill="url(#hqKraftPaper)" stroke="#d6b38b" strokeWidth="1" />
          <line x1="101" y1="137" x2="271" y2="137" stroke="#fef3c7" strokeWidth="2" strokeDasharray="5 2" opacity="0.88" />
          <line x1="107" y1="257" x2="265" y2="257" stroke="#fef3c7" strokeWidth="2" strokeDasharray="5 2" opacity="0.82" />
          <circle cx="116" cy="137" r="3.4" fill="#fde68a" stroke="#78350f" strokeWidth="0.9" />
          <path d="M 116 140 Q 111 148 109 153 M 116 140 Q 120 148 123 152" fill="none" stroke="#fef3c7" strokeWidth="1.5" strokeLinecap="round" />
          <rect x="148" y="132" width="76" height="10" rx="3" fill="rgba(67, 20, 7, 0.72)" />
          <text x="186" y="139.5" textAnchor="middle" fill="#fef3c7" fontSize="6.4" fontWeight="800" letterSpacing="0.08em">
            THERMAL WRAP
          </text>
        </g>

        {/* Bottom Apparatus Caption */}
        <text x="186" y="303" textAnchor="middle" fill={completed ? "#f472b6" : "#94a3b8"} fontSize="10" fontWeight="800">
          {completed
            ? "100 mL Beaker — Solid Pink Bakelite Formed"
            : totalVolMl === 0
            ? "100 mL Borosilicate Beaker (Drag or Click Stockroom Reagents)"
            : `100 mL Borosilicate Beaker • ${totalVolMl.toFixed(1)} mL Reaction Mixture`}
        </text>
      </svg>
    </div>
  );
}

/* ==================== MAIN EXP-10 BENCH COMPONENT ==================== */

export default function BakeliteSynthesisBench({
  exp10State,
  onChangeExp10State,
  chemicals = [],
  draggedChem = null,
  onDispenseChem,
  onOpenViva,
  onReset,
}) {
  const [zoomMounted, setZoomMounted] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [warningMsg, setWarningMsg] = useState(null);
  const [dismissedBannerId, setDismissedBannerId] = useState(null);
  const [boardScale, setBoardScale] = useState(1);
  const [displayedVolMl, setDisplayedVolMl] = useState(exp10State.totalVolMl);

  useEffect(() => {
    if (exp10State.totalVolMl === 0 || !exp10State.pourEvent) {
      setDisplayedVolMl(exp10State.totalVolMl);
      return;
    }
    const t = setTimeout(() => {
      setDisplayedVolMl(exp10State.totalVolMl);
    }, 380);
    return () => clearTimeout(t);
  }, [exp10State.totalVolMl, exp10State.pourEvent?.key]);

  const stageWrapRef = useRef(null);
  const tickRef = useRef(null);
  const zoomTimerRef = useRef(null);

  const progress = Math.min(1, exp10State.elapsedSimSec / SIM_DURATION_SEC);
  const results = computeExp10Results(exp10State);
  const showInspector = Boolean(exp10State.completed);

  useEffect(() => {
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
      if (zoomTimerRef.current) clearTimeout(zoomTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (exp10State?.notice?.text) {
      flashWarning(exp10State.notice.text);
    }
  }, [exp10State?.notice?.id]);

  useEffect(() => {
    if (!exp10State.pourEvent) return;
    const t = setTimeout(() => {
      onChangeExp10State((prev) => ({ ...prev, pourEvent: null }));
    }, 1150);
    return () => clearTimeout(t);
  }, [exp10State.pourEvent?.key, onChangeExp10State]);

  useEffect(() => {
    const el = stageWrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      const s = Math.min(1.04, (rect.width - 12) / 760, (rect.height - 12) / 396);
      setBoardScale(Math.max(0.55, Number(s.toFixed(3))));
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const flashWarning = (msg) => {
    setWarningMsg(msg);
    setTimeout(() => {
      setWarningMsg((cur) => (cur === msg ? null : cur));
    }, 3200);
  };

  const handleOpenZoom = () => {
    if (zoomTimerRef.current) clearTimeout(zoomTimerRef.current);
    setZoomMounted(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setZoomOpen(true));
    });
  };

  const handleCloseZoom = () => {
    setZoomOpen(false);
    if (zoomTimerRef.current) clearTimeout(zoomTimerRef.current);
    zoomTimerRef.current = setTimeout(() => setZoomMounted(false), 320);
  };

  useEffect(() => {
    if (!exp10State.stirring || exp10State.completed) {
      if (tickRef.current) {
        clearInterval(tickRef.current);
        tickRef.current = null;
      }
      return;
    }

    const TICK_MS = 100;
    const simStep = (SIM_DURATION_SEC / REAL_DURATION_MS) * TICK_MS;

    tickRef.current = setInterval(() => {
      onChangeExp10State((prev) => {
        if (!prev.stirring || prev.completed) return prev;
        const nextSec = Math.min(SIM_DURATION_SEC, prev.elapsedSimSec + simStep);
        const p = nextSec / SIM_DURATION_SEC;

        const exoBoost = 59.0 * Math.sin(Math.min(1, p * 1.15) * Math.PI * 0.78);
        const nextTemp = Number((25.0 + exoBoost).toFixed(1));
        const peakTempC = Math.max(prev.peakTempC, nextTemp);
        const done = nextSec >= SIM_DURATION_SEC;

        return {
          ...prev,
          elapsedSimSec: nextSec,
          temperatureC: nextTemp,
          peakTempC,
          completed: done,
          stirring: done ? false : prev.stirring,
        };
      });
    }, TICK_MS);

    return () => {
      if (tickRef.current) {
        clearInterval(tickRef.current);
        tickRef.current = null;
      }
    };
  }, [exp10State.stirring, exp10State.completed, onChangeExp10State]);

  const handleWrapBeaker = () => {
    if (exp10State.beakerWrapped) return;
    onChangeExp10State((prev) => ({ ...prev, beakerWrapped: true, notice: null }));
  };

  const handleZoneDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDragOver(false);
    }
  };

  const handleDropOnBeaker = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const chemId = e.dataTransfer.getData("chemical_id") || draggedChem?.id;
    const chem = chemicals.find((c) => c.id === chemId) || draggedChem;
    if (!chem) return;
    if (onDispenseChem) {
      onDispenseChem(chem);
    } else {
      onChangeExp10State((prev) => applyExp10Reagent(prev, chem));
    }
  };

  const handleLogResult = () => {
    if (!exp10State.completed) {
      flashWarning("Complete the reaction until the solid pink Bakelite resin forms.");
      return;
    }
    onChangeExp10State((prev) => ({
      ...prev,
      loggedResult: true,
      testedProps: { hard: true, infusible: true, insulator: true, waterproof: true },
    }));
  };

  const handleFullReset = () => {
    if (tickRef.current) clearInterval(tickRef.current);
    setDismissedBannerId(null);
    if (onReset) {
      onReset();
    } else {
      onChangeExp10State(createInitialExp10State());
    }
  };

  // Guided step hint
  let guideText = "";
  if (!exp10State.beakerWrapped) {
    guideText = 'Step 1: Click "Wrap Beaker with Thermal Paper" for exothermic thermal insulation.';
  } else if (!exp10State.added.phenol) {
    guideText = "Step 2: Add 5.0 mL Phenol from the Lab Stockroom (click dose or drag bottle to beaker).";
  } else if (!exp10State.added.acetic) {
    guideText = "Step 3: Add 5.0 mL Glacial Acetic Acid from the Lab Stockroom.";
  } else if (!exp10State.added.formaldehyde) {
    guideText = "Step 4: Add 2.5 mL of 40% Formaldehyde from the Lab Stockroom.";
  } else if (!exp10State.added.hcl) {
    guideText = "Step 5: Add 2.0 mL Conc. HCl from Stockroom — triggers slow wall-pour & 10 s stirring.";
  } else if (exp10State.stirring) {
    guideText = "Slow Conc. HCl wall-addition + continuous stirring — expand Polymer Zoom to watch cross-linking!";
  } else if (!exp10State.loggedResult) {
    guideText = 'Step 6: Pink Bakelite formed! Inspect properties & click "Log Pink Resin Result".';
  } else {
    guideText = "Practical complete — Pink Phenol-Formaldehyde Resin (Bakelite) verified!";
  }

  const awaitingReagent = exp10State.beakerWrapped && !exp10State.added.hcl && !exp10State.stirring;
  const simSecInt = Math.round(exp10State.elapsedSimSec);
  const mm = String(Math.floor(simSecInt / 60)).padStart(2, "0");
  const ss = String(simSecInt % 60).padStart(2, "0");

  const completionPopup = exp10State.loggedResult
    ? {
        id: "exp10-done",
        title: "Pink Bakelite Resin Synthesized",
        subtitle: `Peak exotherm ${exp10State.peakTempC.toFixed(1)}°C • Cross-linked thermosetting resin verified.`,
        ctaLabel: "Move to Lab Report",
        onCta: () => onOpenViva?.(),
      }
    : null;

  const activePopupId = completionPopup?.id || null;
  useEffect(() => {
    if (!activePopupId) setDismissedBannerId(null);
  }, [activePopupId]);

  const showCompletionPopup = Boolean(completionPopup);
  const canLogNow = exp10State.completed && !exp10State.loggedResult;

  return (
    <main
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "68px calc(clamp(248px, 21.5vw, 298px) + 18px) 62px calc(clamp(220px, 19.5vw, 268px) + 18px)",
        overflow: "hidden",
        gap: "8px",
        userSelect: "none",
      }}
    >
      <style>{`
        @keyframes stockBottlePour {
          0%   { opacity: 0; transform: translate(-145px, -18px) rotate(0deg) scale(0.92); }
          22%  { opacity: 1; transform: translate(0px, 0px) rotate(108deg) scale(1); }
          74%  { opacity: 1; transform: translate(0px, 0px) rotate(115deg) scale(1); }
          92%  { opacity: 0.9; transform: translate(-48px, -14px) rotate(22deg) scale(0.96); }
          100% { opacity: 0; transform: translate(-135px, -18px) rotate(0deg) scale(0.9); }
        }
        @keyframes pourStreamFall {
          0%, 18%  { opacity: 0; transform: scaleY(0.05); }
          28%      { opacity: 0.95; transform: scaleY(1); }
          74%      { opacity: 0.95; transform: scaleY(1); }
          84%, 100%{ opacity: 0; transform: scaleY(0.1); }
        }
        @keyframes pourSplashRipple {
          0%   { opacity: 0.9; transform: scale(0.35); }
          100% { opacity: 0; transform: scale(2.4); }
        }
        @keyframes dropperBulbSqueeze {
          0%, 100% { transform: scaleX(1) scaleY(1); }
          35%      { transform: scaleX(0.84) scaleY(1.06); }
          65%      { transform: scaleX(1.03) scaleY(0.98); }
        }
        @keyframes hclWallDrip {
          0%   { opacity: 0; transform: translateY(-2px) scale(0.45); }
          15%  { opacity: 0.95; transform: translateY(4px) scale(1); }
          85%  { opacity: 0.92; transform: translateY(112px) scale(0.95); }
          100% { opacity: 0; transform: translateY(134px) scale(0.6); }
        }
        @keyframes paddleSpin {
          0%   { transform: scaleX(1); }
          25%  { transform: scaleX(0.18); }
          50%  { transform: scaleX(-1); }
          75%  { transform: scaleX(0.18); }
          100% { transform: scaleX(1); }
        }
        @keyframes vortexPulse {
          0%   { transform: scale(0.45); opacity: 0.9; }
          100% { transform: scale(1.85); opacity: 0; }
        }
        @keyframes hchoFloat {
          0%, 100% { transform: translateY(0px); }
          50%      { transform: translateY(-5px); }
        }
        @keyframes h2oRise {
          0%   { transform: translateY(10px); opacity: 0; }
          20%  { opacity: 0.95; }
          80%  { opacity: 0.9; }
          100% { transform: translateY(-76px); opacity: 0; }
        }
        @keyframes vaporRise {
          0%   { transform: translateY(4px); opacity: 0.2; }
          50%  { transform: translateY(-6px); opacity: 0.85; }
          100% { transform: translateY(-14px); opacity: 0; }
        }
        @keyframes bubblePop {
          0%   { transform: translateY(0px) scale(0.7); opacity: 0.85; }
          100% { transform: translateY(-48px) scale(1.25); opacity: 0; }
        }
        @keyframes valencePopupIn {
          0%   { opacity: 0; transform: translate(-50%, 8px) scale(0.97); }
          100% { opacity: 1; transform: translate(-50%, 0px) scale(1); }
        }
      `}</style>

      {/* Warning Toast */}
      {warningMsg && (
        <div
          className="apple-glass-pill"
          style={{
            position: "fixed",
            top: "68px",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 85,
            padding: "7px 14px",
            display: "flex",
            alignItems: "center",
            gap: "7px",
            background: "rgba(120, 53, 15, 0.94)",
            border: "1px solid rgba(251, 191, 36, 0.55)",
            color: "#fde68a",
            fontSize: "11px",
            fontWeight: 700,
          }}
        >
          <AlertTriangle size={14} />
          <span>{warningMsg}</span>
        </div>
      )}

      {/* TOP HUD ROW */}
      <div
        style={{
          width: "100%",
          maxWidth: "820px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          flexShrink: 0,
        }}
      >
        <div
          className="apple-glass"
          style={{
            padding: "10px 15px",
            borderRadius: "16px",
            border: `1px solid ${exp10State.stirring ? "rgba(244, 114, 182, 0.55)" : "var(--glass-border)"}`,
            background: "rgba(9, 16, 30, 0.86)",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            flexShrink: 0,
            boxShadow: "0 10px 24px rgba(0, 0, 0, 0.38)",
          }}
        >
          <svg width="50" height="50" viewBox="0 0 60 60">
            <circle cx="30" cy="30" r="25" fill="rgba(2,6,23,0.75)" stroke="rgba(148,163,184,0.18)" strokeWidth="3.5" />
            <circle
              cx="30"
              cy="30"
              r="25"
              fill="none"
              stroke={exp10State.completed ? "#f472b6" : "#38bdf8"}
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 25}
              strokeDashoffset={2 * Math.PI * 25 * (1 - progress)}
              transform="rotate(-90 30 30)"
            />
            <line
              x1="30"
              y1="30"
              x2={30 + 16 * Math.sin(progress * Math.PI * 2)}
              y2={30 - 16 * Math.cos(progress * Math.PI * 2)}
              stroke="#f8fafc"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="30" cy="30" r="2.6" fill="#f472b6" />
          </svg>
          <div className="tabular-nums" style={{ lineHeight: 1.1 }}>
            <div style={{ fontSize: "8.5px", fontWeight: 800, letterSpacing: "0.1em", color: "var(--text-muted)" }}>
              REACTION (5 MIN)
            </div>
            <div style={{ fontSize: "23px", fontWeight: 800, color: exp10State.completed ? "#f472b6" : "#f8fafc", marginTop: "2px" }}>
              {mm}:{ss}
            </div>
            <div style={{ fontSize: "10px", color: exp10State.temperatureC > 45 ? "#fb923c" : "var(--accent)", fontWeight: 700, marginTop: "2px" }}>
              Temp: {exp10State.temperatureC.toFixed(1)}°C
            </div>
          </div>
        </div>

        <div
          className="apple-glass-pill"
          style={{
            flex: 1,
            minWidth: 0,
            padding: "8px 13px",
            borderRadius: "14px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            fontSize: "11px",
            lineHeight: 1.35,
          }}
        >
          <Zap size={14} color="#f472b6" style={{ flexShrink: 0 }} />
          <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>{guideText}</span>
        </div>

        <div
          onClick={handleOpenZoom}
          className="apple-glass"
          title="Click to expand Molecular Bakelite Cross-Linking View"
          style={{
            width: "198px",
            padding: "7px 9px",
            borderRadius: "14px",
            border: `1px solid ${exp10State.stirring || exp10State.completed ? "rgba(244, 114, 182, 0.52)" : "var(--glass-border)"}`,
            background: "rgba(9, 16, 30, 0.88)",
            cursor: "pointer",
            flexShrink: 0,
            boxShadow: "0 10px 24px rgba(0, 0, 0, 0.38)",
            transition: "transform 0.2s ease, opacity 0.2s ease",
            opacity: zoomOpen ? 0.35 : 1,
            transform: zoomOpen ? "scale(0.95)" : "scale(1)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "5px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
              <Atom size={12} color="#f472b6" />
              <span style={{ fontSize: "9.5px", fontWeight: 800, color: "#f472b6" }}>Polymer Zoom</span>
            </div>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "3px",
                fontSize: "8.5px",
                fontWeight: 700,
                color: "var(--text-secondary)",
                background: "var(--pill-bg)",
                padding: "2px 5px",
                borderRadius: "5px",
              }}
            >
              <Maximize2 size={9} />
              <span>Expand</span>
            </span>
          </div>
          <div style={{ height: "58px", overflow: "hidden", borderRadius: "8px" }}>
            <MolecularPolymerSVG
              added={exp10State.added}
              stirring={exp10State.stirring}
              progress={progress}
              tempC={exp10State.temperatureC}
              compact
            />
          </div>
        </div>
      </div>

      {/* OPEN BENCHTOP STAGE: Centered Beaker Slides Left + Product Inspector Pops In on Resin Formation */}
      <div
        ref={stageWrapRef}
        style={{
          flex: 1,
          minHeight: 0,
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "visible",
        }}
      >
        <div
          style={{
            position: "relative",
            width: "760px",
            height: "396px",
            transform: `scale(${boardScale})`,
            transformOrigin: "center center",
            flexShrink: 0,
          }}
        >
          {/* BEAKER SETUP (Starts centered at x=165px, slides cleanly to x=0px once Bakelite forms) */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!isDragOver) setIsDragOver(true);
            }}
            onDragLeave={handleZoneDragLeave}
            onDrop={handleDropOnBeaker}
            style={{
              position: "absolute",
              left: 0,
              top: "50%",
              width: "430px",
              transform: showInspector
                ? "translate(0px, -50%)"
                : "translate(165px, -50%)",
              transition: "transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              zIndex: 2,
            }}
          >
            <StudioReactionApparatus
              beakerWrapped={exp10State.beakerWrapped}
              totalVolMl={displayedVolMl}
              pourEvent={exp10State.pourEvent}
              stirring={exp10State.stirring}
              progress={progress}
              tempC={exp10State.temperatureC}
              completed={exp10State.completed}
              isDragOver={isDragOver}
              awaitingReagent={awaitingReagent}
            />

            {/* Locked Action / Status Pill Slot */}
            <div style={{ height: "36px", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {!exp10State.beakerWrapped ? (
                <button
                  onClick={handleWrapBeaker}
                  style={{
                    border: "1px solid rgba(56, 189, 248, 0.65)",
                    cursor: "pointer",
                    padding: "7px 16px",
                    borderRadius: "999px",
                    fontSize: "11px",
                    fontWeight: 800,
                    background: "var(--accent)",
                    color: "#0f172a",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    boxShadow: "0 0 20px rgba(56, 189, 248, 0.45)",
                  }}
                >
                  <Shield size={13} />
                  <span>Wrap Beaker with Thermal Paper</span>
                </button>
              ) : exp10State.stirring ? (
                <div
                  className="tabular-nums"
                  style={{
                    padding: "5px 14px",
                    borderRadius: "999px",
                    fontSize: "10.5px",
                    fontWeight: 800,
                    background: "rgba(244, 114, 182, 0.16)",
                    border: "1px solid rgba(244, 114, 182, 0.45)",
                    color: "#fbcfe8",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Flame size={12} color="#fb923c" />
                  <span>Slow HCl Wall-Addition + Stirring ({results?.crossLinkPct}%)</span>
                </div>
              ) : !exp10State.completed ? (
                <div style={{ fontSize: "10.5px", color: "var(--text-muted)", fontWeight: 600, textAlign: "center" }}>
                  {exp10State.added.formaldehyde
                    ? "Add Conc. HCl (+2 mL) from Stockroom to begin slow addition & stirring"
                    : "Click or drag reagents from the Lab Stockroom on the left"}
                </div>
              ) : (
                <div
                  style={{
                    padding: "5px 13px",
                    borderRadius: "999px",
                    fontSize: "10.5px",
                    fontWeight: 800,
                    background: "rgba(34, 197, 94, 0.14)",
                    border: "1px solid rgba(34, 197, 94, 0.4)",
                    color: "#4ade80",
                  }}
                >
                  Condensation Complete • Pink Bakelite Solidified
                </div>
              )}
            </div>
          </div>

          {/* PRODUCT INSPECTOR (Pops in smoothly on the right only after resin formation) */}
          <div
            className="apple-glass"
            style={{
              position: "absolute",
              right: 0,
              top: "50%",
              width: "306px",
              borderRadius: "18px",
              background: "rgba(7, 13, 26, 0.88)",
              border: "1px solid rgba(244, 114, 182, 0.52)",
              boxShadow: "0 18px 42px rgba(0, 0, 0, 0.46), 0 0 22px rgba(244, 114, 182, 0.16)",
              padding: "13px 14px",
              display: "flex",
              flexDirection: "column",
              gap: "9px",
              userSelect: "none",
              opacity: showInspector ? 1 : 0,
              pointerEvents: showInspector ? "auto" : "none",
              transform: showInspector
                ? "translate(0px, -50%) scale(1)"
                : "translate(28px, -50%) scale(0.9)",
              transition: showInspector
                ? "transform 0.55s cubic-bezier(0.16, 1, 0.3, 1) 0.16s, opacity 0.42s ease 0.16s"
                : "transform 0.3s ease, opacity 0.25s ease",
              zIndex: 3,
            }}
          >
            {/* Header + Phase Badge */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
              <div>
                <div
                  style={{
                    fontSize: "10.5px",
                    fontWeight: 800,
                    color: "#f472b6",
                    letterSpacing: "0.06em",
                  }}
                >
                  PRODUCT INSPECTOR
                </div>
                <div style={{ fontSize: "9.5px", color: "var(--text-muted)" }}>
                  Phenol-Formaldehyde Resin (Bakelite)
                </div>
              </div>
              <span
                style={{
                  fontSize: "8.8px",
                  fontWeight: 800,
                  padding: "3px 8px",
                  borderRadius: "999px",
                  background: "rgba(244,114,182,0.16)",
                  border: "1px solid rgba(244,114,182,0.45)",
                  color: "#fbcfe8",
                  whiteSpace: "nowrap",
                }}
              >
                {results?.phase}
              </span>
            </div>

            {/* Watch Glass Specimen Stage */}
            <div
              style={{
                position: "relative",
                borderRadius: "12px",
                background: "radial-gradient(circle at 50% 45%, rgba(30,41,59,0.52), rgba(2,6,23,0.9))",
                border: "1px solid var(--glass-border)",
                padding: "12px 8px 6px",
                display: "grid",
                placeItems: "center",
              }}
            >
              <svg width="240" height="82" viewBox="0 0 240 86">
                <defs>
                  <radialGradient id="hqBakeliteMass" cx="36%" cy="32%" r="72%">
                    <stop offset="0%" stopColor="#fce7f3" />
                    <stop offset="28%" stopColor="#f472b6" />
                    <stop offset="72%" stopColor="#db2777" />
                    <stop offset="100%" stopColor="#831843" />
                  </radialGradient>
                </defs>

                <ellipse cx="120" cy="64" rx="84" ry="15" fill="rgba(186,230,253,0.08)" stroke="rgba(186,230,253,0.48)" strokeWidth="1.3" />
                <path d="M 42 66 Q 120 86 198 66" fill="none" stroke="rgba(186,230,253,0.34)" strokeWidth="1.2" />

                <g style={{ filter: "drop-shadow(0 8px 14px rgba(236, 72, 153, 0.42))" }}>
                  <path
                    d="M 70 60 Q 74 28 106 20 Q 134 14 156 31 Q 172 44 166 60 Q 134 73 88 70 Z"
                    fill="url(#hqBakeliteMass)"
                    stroke="#fbcfe8"
                    strokeWidth="1.2"
                  />
                  <ellipse cx="106" cy="34" rx="18" ry="7.5" fill="rgba(255,255,255,0.28)" transform="rotate(-14 106 34)" />
                  <ellipse cx="142" cy="48" rx="9" ry="4" fill="rgba(131,24,67,0.34)" />
                  <circle cx="96" cy="52" r="2.6" fill="rgba(131,24,67,0.32)" />
                  <circle cx="128" cy="40" r="2.1" fill="rgba(255,255,255,0.22)" />
                </g>
              </svg>
            </div>

            {/* Scientific Characterization Grid (2x2) */}
            <div className="tabular-nums" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
              {[
                { label: "POLYMER CLASS", val: "Thermosetting", accent: "#f472b6" },
                { label: "MECHANISM", val: "Condensation (−H₂O)", accent: "#38bdf8" },
                { label: "PEAK EXOTHERM", val: exp10State.peakTempC > 25 ? `${exp10State.peakTempC.toFixed(1)}°C` : "—", accent: "#fb923c" },
                { label: "EST. YIELD", val: `~${results?.estimatedYieldG?.toFixed(2) ?? "—"} g`, accent: "#4ade80" },
              ].map((item) => (
                <div
                  key={item.label}
                  style={{
                    background: "rgba(15, 23, 42, 0.72)",
                    border: "1px solid var(--glass-border)",
                    borderRadius: "9px",
                    padding: "5px 7px",
                  }}
                >
                  <div style={{ fontSize: "7.5px", fontWeight: 800, color: "var(--text-muted)", letterSpacing: "0.04em" }}>
                    {item.label}
                  </div>
                  <div
                    style={{
                      fontSize: "10px",
                      fontWeight: 800,
                      color: item.accent,
                      marginTop: "1px",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {item.val}
                  </div>
                </div>
              ))}
            </div>

            {/* Observed Properties */}
            <div>
              <div
                style={{
                  fontSize: "8.5px",
                  fontWeight: 800,
                  color: "var(--text-muted)",
                  marginBottom: "5px",
                  letterSpacing: "0.05em",
                }}
              >
                OBSERVED PROPERTIES
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "5px" }}>
                {[
                  "Hard & Scratch-Resistant",
                  "Infusible (Thermoset)",
                  "Electrical & Heat Insulator",
                  "Water & Fungus Resistant",
                ].map((label) => (
                  <div
                    key={label}
                    style={{
                      border: "1px solid rgba(34,197,94,0.38)",
                      background: "rgba(34,197,94,0.1)",
                      color: "#86efac",
                      borderRadius: "8px",
                      padding: "5px 7px",
                      fontSize: "8.8px",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      gap: "5px",
                      lineHeight: 1.2,
                    }}
                  >
                    <Check size={10} color="#4ade80" style={{ flexShrink: 0 }} />
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Compact Applications Footer */}
            <div
              style={{
                padding: "6px 8px",
                borderRadius: "8px",
                background: "rgba(244, 114, 182, 0.08)",
                border: "1px solid rgba(244, 114, 182, 0.22)",
                fontSize: "8.8px",
                color: "var(--text-secondary)",
                lineHeight: 1.35,
              }}
            >
              <strong style={{ color: "#fbcfe8" }}>Uses:</strong> Electrical switches, outdoor plywood adhesive &amp; heat-resistant handles.
            </div>
          </div>
        </div>
      </div>

      {/* MAXIMIZED MOLECULAR POLYMERIZATION MODAL */}
      {zoomMounted && (
        <div
          onClick={handleCloseZoom}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 80,
            background: zoomOpen ? "rgba(2, 6, 23, 0.72)" : "rgba(2, 6, 23, 0)",
            backdropFilter: zoomOpen ? "blur(10px)" : "blur(0px)",
            WebkitBackdropFilter: zoomOpen ? "blur(10px)" : "blur(0px)",
            display: "grid",
            placeItems: "center",
            padding: "24px",
            transition: "background 0.28s ease, backdrop-filter 0.28s ease, -webkit-backdrop-filter 0.28s ease",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="apple-glass"
            style={{
              width: "min(680px, 86vw)",
              borderRadius: "22px",
              padding: "16px 18px",
              background: "rgba(9, 16, 30, 0.95)",
              border: "1px solid rgba(244, 114, 182, 0.45)",
              boxShadow: "0 32px 80px rgba(0, 0, 0, 0.75)",
              opacity: zoomOpen ? 1 : 0,
              transform: zoomOpen
                ? "translate(0px, 0px) scale(1)"
                : "translate(170px, -180px) scale(0.34)",
              transition: "transform 0.32s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.24s ease",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <div
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "9px",
                    background: "rgba(244, 114, 182, 0.14)",
                    border: "1px solid rgba(244, 114, 182, 0.38)",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <Atom size={15} color="#f472b6" />
                </div>
                <div>
                  <div style={{ fontSize: "13px", fontWeight: 800, color: "var(--text-primary)" }}>
                    Condensation Polymerization — Bakelite Cross-Linking
                  </div>
                  <div style={{ fontSize: "10.5px", color: "var(--text-muted)" }}>
                    Phenol + Formaldehyde form 3D −CH₂− methylene bridges with H₂O elimination
                  </div>
                </div>
              </div>
              <button
                onClick={handleCloseZoom}
                style={{
                  border: "1px solid var(--glass-border)",
                  background: "var(--pill-bg)",
                  color: "var(--text-primary)",
                  padding: "5px 10px",
                  borderRadius: "9px",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                }}
              >
                <Minimize2 size={12} />
                <span>Minimize</span>
              </button>
            </div>

            <MolecularPolymerSVG
              added={exp10State.added}
              stirring={exp10State.stirring}
              progress={progress}
              tempC={exp10State.temperatureC}
            />

            <div className="tabular-nums" style={{ marginTop: "10px", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "8px" }}>
              {[
                { label: "CROSS-LINKING", val: `${results?.crossLinkPct ?? 0}%`, color: "#f472b6" },
                { label: "BYPRODUCT", val: progress > 0.1 ? "H₂O Eliminated" : "None yet", color: "#38bdf8" },
                { label: "REACTION TEMP", val: `${exp10State.temperatureC.toFixed(1)}°C`, color: "#fb923c" },
                { label: "POLYMER CLASS", val: "Thermosetting", color: "#4ade80" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  style={{
                    background: "rgba(2, 6, 23, 0.6)",
                    border: "1px solid var(--glass-border)",
                    borderRadius: "10px",
                    padding: "7px 9px",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: "8.5px", fontWeight: 700, color: "var(--text-muted)" }}>{stat.label}</div>
                  <div style={{ fontSize: "11.5px", fontWeight: 800, color: stat.color, marginTop: "2px" }}>
                    {stat.val}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Floating Completion Notification Above Bottom Dock */}
      {showCompletionPopup && (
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
            maxWidth: "min(520px, 48vw)",
            background: "rgba(15, 23, 42, 0.92)",
            backdropFilter: "blur(18px)",
            WebkitBackdropFilter: "blur(18px)",
            border: "1px solid rgba(56, 189, 248, 0.42)",
            boxShadow: "0 12px 30px rgba(2, 6, 23, 0.55)",
            animation: "valencePopupIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards",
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

          <div style={{ minWidth: 0, lineHeight: 1.25 }}>
            <div className="tabular-nums" style={{ fontSize: "11px", fontWeight: 800, color: "var(--text-primary)", whiteSpace: "nowrap" }}>
              {completionPopup.title}
            </div>
            <div style={{ fontSize: "10px", color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {completionPopup.subtitle}
            </div>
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

      {/* Minimal Bottom Dock */}
      <div className="apple-glass-pill valence-bottom-dock">
        <button
          onClick={handleLogResult}
          style={{
            border: canLogNow ? "1px solid rgba(56, 189, 248, 0.65)" : "1px solid var(--glass-border)",
            cursor: "pointer",
            padding: "5px 12px",
            borderRadius: "999px",
            fontSize: "11px",
            fontWeight: 800,
            background: canLogNow ? "var(--accent)" : "var(--pill-bg)",
            color: canLogNow ? "#0f172a" : "var(--text-secondary)",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            whiteSpace: "nowrap",
            boxShadow: canLogNow ? "0 0 18px rgba(56, 189, 248, 0.45)" : "none",
            transition: "box-shadow 0.25s ease, background-color 0.2s ease",
          }}
        >
          <BookmarkCheck size={13} />
          <span>{exp10State.loggedResult ? "Resin Result Logged ✓" : "Log Pink Resin Result"}</span>
        </button>

        <button
          onClick={handleFullReset}
          title="Reset EXP-10 synthesis"
          style={{
            border: "1px solid rgba(239, 68, 68, 0.42)",
            cursor: "pointer",
            padding: "5px 10px",
            borderRadius: "999px",
            fontSize: "11px",
            fontWeight: 700,
            background: "rgba(239, 68, 68, 0.14)",
            color: "#f87171",
            display: "flex",
            alignItems: "center",
            gap: "4px",
            whiteSpace: "nowrap",
          }}
        >
          <RotateCcw size={12} />
          <span>Reset</span>
        </button>
      </div>
    </main>
  );
}