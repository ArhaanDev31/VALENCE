import React, { useState, useEffect, useRef } from "react";
import {
  RotateCcw,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  BookmarkCheck,
  Maximize2,
  Minimize2,
  Zap,
  Scissors,
  Layers,
  Paintbrush,
  Flame,
  Atom,
  Blend,
  Disc,
} from "lucide-react";
import ReagentBottle from "./ReagentBottle.jsx";

const SIM_MIX_SEC = 150; // 2.5 min gentle resin-hardener mixing (manual: 2–3 min)
const REAL_MIX_MS = 4500;
const SIM_CURE_MIN = 90; // 1.5 hrs oven curing at 60°C (manual: 1–2 hrs)
const REAL_CURE_MS = 6000;

const CHEM_ID_MAP = {
  epoxy_resin: {
    key: "resin",
    name: "Epoxy Resin",
    massG: 50.0,
    pourColor: "rgba(251, 191, 36, 0.72)",
  },
  epoxy_hardener: {
    key: "hardener",
    name: "Epoxy Hardener",
    massG: 5.0,
    pourColor: "rgba(226, 232, 240, 0.76)",
  },
  mold_release_wax: {
    key: "wax",
    name: "Mold Release Wax",
    massG: 0,
    pourColor: "rgba(186, 230, 253, 0.65)",
  },
};

export function createInitialExp11BState() {
  return {
    stage: "prep", // "prep" | "layup"
    fiberType: "banana", // "banana" | "coir"
    fiberPrepared: false,
    fiberPrepAnim: false,
    added: {
      resin: false,
      hardener: false,
      wax: false,
    },
    cupMassG: 0,
    mixing: false,
    mixElapsedSec: 0,
    resinMixed: false,
    // Stage 2: Hand Lay-Up & Oven Curing
    baseLayerApplied: false,
    fibersLaid: false,
    topLayerApplied: false,
    rolled: false,
    rollingAnim: false,
    curing: false,
    cureElapsedMin: 0,
    ovenTempC: 25.0,
    cured: false,
    demolded: false,
    loggedResult: false,
    pourEvent: null,
    notice: null,
  };
}

export function applyExp11BReagent(prev, chem) {
  const info = CHEM_ID_MAP[chem?.id];
  if (!info) return prev;

  if (info.key === "wax") {
    if (prev.stage !== "layup") {
      return {
        ...prev,
        notice: {
          id: Date.now(),
          text: "Finish fiber prep & 10:1 resin mixing first, then apply Mold Release Wax in Stage 2.",
        },
      };
    }
    if (prev.added.wax) {
      return {
        ...prev,
        notice: { id: Date.now(), text: "Mold Release Wax coat has already been applied to the mold." },
      };
    }
    return {
      ...prev,
      notice: null,
      added: { ...prev.added, wax: true },
      pourEvent: { key: Date.now(), chem, pourColor: info.pourColor },
    };
  }

  if (prev.stage !== "prep") {
    return {
      ...prev,
      notice: { id: Date.now(), text: "Epoxy resin matrix is already mixed. Continue hand lay-up in Stage 2." },
    };
  }
  if (!prev.fiberPrepared) {
    return {
      ...prev,
      notice: { id: Date.now(), text: "Cut, wash & dry the natural fibers (Step 1) before measuring resin." },
    };
  }
  if (prev.added[info.key]) {
    return {
      ...prev,
      notice: { id: Date.now(), text: `${info.name} (${info.massG.toFixed(1)} g) has already been added.` },
    };
  }
  if (info.key === "hardener" && !prev.added.resin) {
    return {
      ...prev,
      notice: { id: Date.now(), text: "Measure and pour 50.0 g Epoxy Resin into the mixing cup first." },
    };
  }

  return {
    ...prev,
    notice: null,
    added: { ...prev.added, [info.key]: true },
    cupMassG: Number((prev.cupMassG + info.massG).toFixed(1)),
    pourEvent: { key: Date.now(), chem, pourColor: info.pourColor },
  };
}

export function computeExp11BResults(exp11bState) {
  if (!exp11bState) return null;
  const cureProgress = Math.min(1, (exp11bState.cureElapsedMin || 0) / SIM_CURE_MIN);
  const mixProgress = Math.min(1, (exp11bState.mixElapsedSec || 0) / SIM_MIX_SEC);
  const fiberLabel = exp11bState.fiberType === "banana" ? "Banana Fiber" : "Coconut Coir";

  const phase = exp11bState.demolded
    ? "Cured Composite"
    : exp11bState.cured
    ? "Ready to Demold"
    : exp11bState.curing
    ? "Oven Curing (60°C)"
    : exp11bState.rolled
    ? "Bubble-Free Lay-Up"
    : exp11bState.topLayerApplied
    ? "Wet Laminate"
    : exp11bState.fibersLaid
    ? "Fibers Placed"
    : exp11bState.baseLayerApplied
    ? "Base Resin Coat"
    : exp11bState.added.wax
    ? "Mold Waxed"
    : exp11bState.resinMixed
    ? "10:1 Matrix Ready"
    : exp11bState.mixing
    ? "Mixing Resin"
    : exp11bState.fiberPrepared
    ? "Fibers Dried (60°C)"
    : "Setup";

  return {
    fiberLabel,
    mixProgress,
    cureProgress,
    crossLinkPct: Math.round(cureProgress * 100),
    thicknessMm: exp11bState.fiberType === "banana" ? "3.2 mm" : "3.6 mm",
    appearance:
      exp11bState.fiberType === "banana"
        ? "Amber translucent sheet with golden fibers"
        : "Warm amber sheet with brown coir fibers",
    surfaceFinish: "Smooth, glossy & bubble-free",
    flexibility: "Rigid, stiff & lightweight",
    phase,
    completed: Boolean(exp11bState.demolded),
    loggedResult: Boolean(exp11bState.loggedResult),
  };
}

/* ==================== SMOOTH STATIC-BOUND GLOW HELPER ==================== */

function makeGlowFilter(baseShadow, glowColor) {
  return `drop-shadow(${baseShadow}) drop-shadow(0 0 18px ${glowColor})`;
}

/* ==================== EXPANDABLE COMPOSITE MICROSTRUCTURE & CROSS-LINK ZOOM ==================== */

function CompositeMicroSVG({ fiberType, resinMixed, fibersLaid, cureProgress, compact = false }) {
  const isBanana = fiberType === "banana";
  const fiberName = isBanana ? "Banana Fibers" : "Coconut Coir";
  const fiberColor = isBanana ? "#facc15" : "#b45309";
  const fiberLight = isBanana ? "#fef3c7" : "#f59e0b";
  const isCured = cureProgress >= 0.99;
  const isCuring = cureProgress > 0 && !isCured;

  if (compact) {
    return (
      <svg
        width="100%"
        height="58"
        viewBox="0 0 180 58"
        style={{
          display: "block",
          borderRadius: "8px",
          background: "#060c18",
          border: "1px solid rgba(251, 191, 36, 0.22)",
        }}
      >
        <rect
          x="18"
          y="10"
          width="144"
          height="36"
          rx="7"
          fill={resinMixed ? "rgba(217, 119, 6, 0.34)" : "rgba(30, 41, 59, 0.45)"}
          stroke={isCured ? "#fbbf24" : "rgba(148, 163, 184, 0.3)"}
          strokeWidth="1.2"
        />
        {[19, 28, 37].map((y) => (
          <line
            key={y}
            x1="24"
            y1={y}
            x2="156"
            y2={y}
            stroke={fiberColor}
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity={fibersLaid ? 1 : 0.25}
          />
        ))}
        <rect x="0" y="55" width="180" height="3" fill="rgba(15, 23, 42, 0.75)" />
        <rect
          x="0"
          y="55"
          width={Math.round(cureProgress * 180)}
          height="3"
          fill={isCured ? "#4ade80" : "#fbbf24"}
          style={{ transition: "width 0.2s linear" }}
        />
      </svg>
    );
  }

  const statusTitle = isCured
    ? "Solid Composite: Fibers + Hardened Epoxy Locked Together"
    : isCuring
    ? `Hardening at 60°C (${Math.round(cureProgress * 100)}%) — Epoxy Bonding to Fibers`
    : fibersLaid
    ? "Wet Lay-Up: Fibers Soaked in Liquid Epoxy"
    : "Two Separate Parts Before Hand Lay-Up";

  return (
    <svg
      width="100%"
      viewBox="0 0 560 250"
      style={{
        display: "block",
        borderRadius: "14px",
        background: "radial-gradient(circle at 50% 48%, #0f1b2e 0%, #050b16 85%)",
        border: "1px solid rgba(251, 191, 36, 0.26)",
      }}
    >
      <defs>
        <linearGradient id="cutawayEpoxyFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(251, 191, 36, 0.36)" />
          <stop offset="100%" stopColor="rgba(180, 83, 9, 0.52)" />
        </linearGradient>
        <linearGradient id="cutawayFiberGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fiberLight} />
          <stop offset="45%" stopColor={fiberColor} />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
      </defs>

      <text x="280" y="26" textAnchor="middle" fill={isCured ? "#4ade80" : "#fde68a"} fontSize="12" fontWeight="800">
        {statusTitle}
      </text>

      {!fibersLaid ? (
        <g>
          <rect
            x="48"
            y="62"
            width="196"
            height="122"
            rx="14"
            fill="rgba(15, 23, 42, 0.72)"
            stroke="rgba(251, 191, 36, 0.35)"
            strokeWidth="1.3"
          />
          {[100, 118, 136].map((y) => (
            <rect key={y} x="72" y={y} width="148" height="8" rx="4" fill="url(#cutawayFiberGrad)" />
          ))}
          <text x="146" y="84" textAnchor="middle" fill="#fde68a" fontSize="11.5" fontWeight="800">
            1. {fiberName}
          </text>
          <text x="146" y="168" textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="600">
            Strong strands, but loose alone
          </text>

          <text x="280" y="130" textAnchor="middle" fill="#64748b" fontSize="26" fontWeight="800">
            +
          </text>

          <rect
            x="316"
            y="62"
            width="196"
            height="122"
            rx="14"
            fill={resinMixed ? "rgba(217, 119, 6, 0.2)" : "rgba(15, 23, 42, 0.72)"}
            stroke={resinMixed ? "#fbbf24" : "rgba(148, 163, 184, 0.3)"}
            strokeWidth="1.3"
          />
          <rect
            x="352"
            y="98"
            width="124"
            height="46"
            rx="10"
            fill={resinMixed ? "url(#cutawayEpoxyFill)" : "rgba(51, 65, 85, 0.45)"}
            stroke={resinMixed ? "#fde68a" : "#475569"}
            strokeWidth="1.2"
          />
          <text x="414" y="84" textAnchor="middle" fill="#38bdf8" fontSize="11.5" fontWeight="800">
            2. Epoxy Matrix (10:1)
          </text>
          <text x="414" y="168" textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="600">
            {resinMixed ? "Mixed & ready to bind fibers" : "Liquid glue that hardens at 60°C"}
          </text>

          <text x="280" y="218" textAnchor="middle" fill="#94a3b8" fontSize="10.5" fontWeight="600">
            Combine them in the mold to create a lightweight, rigid sheet.
          </text>
        </g>
      ) : (
        <g>
          <g opacity={isCured ? 1 : 0.25} style={{ transition: "opacity 0.5s ease" }}>
            <path d="M 86 126 L 34 126 M 44 118 L 34 126 L 44 134" fill="none" stroke="#38bdf8" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <text x="58" y="110" textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontWeight="800">PULL</text>
            <path d="M 474 126 L 526 126 M 516 118 L 526 126 L 516 134" fill="none" stroke="#38bdf8" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <text x="502" y="110" textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontWeight="800">PULL</text>
          </g>

          <rect
            x="104"
            y="78"
            width="352"
            height="96"
            rx="14"
            fill="url(#cutawayEpoxyFill)"
            stroke={isCured ? "#fbbf24" : "rgba(251, 191, 36, 0.55)"}
            strokeWidth={isCured ? "2" : "1.4"}
            strokeDasharray={isCured ? "none" : "5 4"}
          />

          {[100, 126, 152].map((fy) => (
            <g key={fy}>
              <rect
                x="118"
                y={fy - 6}
                width="324"
                height="12"
                rx="6"
                fill="url(#cutawayFiberGrad)"
                stroke="rgba(254, 243, 199, 0.65)"
                strokeWidth="0.9"
              />
              {cureProgress > 0.2 &&
                [172, 244, 316, 388].map((bx) => (
                  <circle key={bx} cx={bx} cy={fy} r="2.4" fill="#4ade80" opacity={Math.min(0.95, cureProgress)} />
                ))}
            </g>
          ))}

          <line x1="214" y1="54" x2="214" y2="85" stroke="#fbbf24" strokeWidth="1.4" />
          <circle cx="214" cy="85" r="3.2" fill="#fbbf24" />
          <text x="214" y="49" textAnchor="middle" fill="#fde68a" fontSize="10.5" fontWeight="800">
            Epoxy Matrix (Glues &amp; Protects)
          </text>

          <line x1="186" y1="158" x2="186" y2="198" stroke="#facc15" strokeWidth="1.4" />
          <circle cx="186" cy="158" r="3.2" fill="#facc15" />
          <text x="186" y="213" textAnchor="middle" fill="#fef08a" fontSize="10.5" fontWeight="800">
            {fiberName}
          </text>
          <text x="186" y="227" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="600">
            Carries the strength &amp; stiffness
          </text>

          <g opacity={cureProgress > 0.2 ? 1 : 0.35}>
            <line x1="388" y1="155" x2="388" y2="198" stroke="#4ade80" strokeWidth="1.4" />
            <circle cx="388" cy="155" r="3.2" fill="#4ade80" />
            <text x="388" y="213" textAnchor="middle" fill="#86efac" fontSize="10.5" fontWeight="800">
              Hardened Epoxy Bonds
            </text>
            <text x="388" y="227" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="600">
              Locks fibers so they don&apos;t slip
            </text>
          </g>
        </g>
      )}
    </svg>
  );
}

/* ==================== STAGE 1: FIBER PREP + DIGITAL BALANCE & 10:1 RESIN MIXER ==================== */

function FiberAndResinPrepApparatus({
  fiberType,
  fiberPrepared,
  fiberPrepAnim,
  cupMassG,
  pourEvent,
  mixing,
  mixProgress,
  resinMixed,
  isDragOver,
  awaitingReagent,
}) {
  const isBanana = fiberType === "banana";
  const fiberColor = isBanana ? "#facc15" : "#b45309";
  const fiberLight = isBanana ? "#fef3c7" : "#f59e0b";
  const liquidHeight = cupMassG > 0 ? Math.min(92, 16 + (cupMassG / 55) * 74) : 0;
  const liquidTopY = 236 - liquidHeight;

  const glowColor = isDragOver
    ? "rgba(251, 191, 36, 0.78)"
    : resinMixed
    ? "rgba(74, 222, 128, 0.44)"
    : mixing
    ? "rgba(251, 191, 36, 0.42)"
    : awaitingReagent
    ? "rgba(56, 189, 248, 0.35)"
    : "rgba(0, 0, 0, 0)";

  return (
    <div
      style={{
        position: "relative",
        width: "414px",
        height: "316px",
        filter: makeGlowFilter("0 18px 26px rgba(0, 0, 0, 0.48)", glowColor),
        transition: "filter 0.28s ease",
      }}
    >
      {pourEvent?.chem && (
        <div
          key={pourEvent.key}
          style={{
            position: "absolute",
            left: "264px",
            top: "52px",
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

      <svg width="414" height="316" viewBox="0 0 414 316" style={{ overflow: "visible" }}>
        <defs>
          <clipPath id="exp11bCupClip">
            <path d="M 244 128 L 250 226 Q 251 236 263 236 L 333 236 Q 345 236 346 226 L 352 128 Z" />
          </clipPath>
          <linearGradient id="compGlass" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(186,230,253,0.26)" />
            <stop offset="18%" stopColor="rgba(224,242,254,0.06)" />
            <stop offset="82%" stopColor="rgba(15,23,42,0.08)" />
            <stop offset="100%" stopColor="rgba(186,230,253,0.28)" />
          </linearGradient>
          <linearGradient id="compMetalBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="22%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#090f1d" />
          </linearGradient>
          <linearGradient id="epoxyAmberGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(253, 224, 71, 0.65)" />
            <stop offset="55%" stopColor="rgba(245, 158, 11, 0.78)" />
            <stop offset="100%" stopColor="rgba(180, 83, 9, 0.88)" />
          </linearGradient>
          <linearGradient id="woodRodGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#92400e" />
            <stop offset="45%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>
        </defs>

        <ellipse cx="207" cy="292" rx="194" ry="5.5" fill="rgba(0,0,0,0.42)" />
        <rect x="12" y="278" width="390" height="12" rx="5" fill="#1e293b" stroke="#475569" strokeWidth="1.1" />

        {/* LEFT: NATURAL FIBER PREP TRAY */}
        <g transform="translate(18, 106)">
          <path
            d="M 8 152 L 18 170 L 154 170 L 164 152 Z"
            fill="url(#compMetalBody)"
            stroke="#64748b"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <ellipse cx="86" cy="152" rx="78" ry="12" fill="rgba(30, 41, 59, 0.9)" stroke="#94a3b8" strokeWidth="1.2" />

          {fiberPrepared ? (
            <g>
              {[142, 147, 152, 157].map((y, i) => (
                <g key={y}>
                  <line
                    x1={32 + (i % 2) * 4}
                    y1={y}
                    x2={140 - (i % 2) * 4}
                    y2={y}
                    stroke={fiberColor}
                    strokeWidth="3.6"
                    strokeLinecap="round"
                  />
                  <line
                    x1={34 + (i % 2) * 4}
                    y1={y - 0.8}
                    x2={138 - (i % 2) * 4}
                    y2={y - 0.8}
                    stroke={fiberLight}
                    strokeWidth="1"
                    opacity="0.7"
                  />
                </g>
              ))}
            </g>
          ) : (
            <g>
              {[
                "M 24 156 Q 64 134 94 154 T 148 144",
                "M 28 148 Q 58 164 98 140 T 144 158",
                "M 34 158 Q 76 140 112 156 T 142 146",
                "M 26 144 Q 68 158 104 146 T 146 154",
              ].map((d, i) => (
                <path key={i} d={d} fill="none" stroke={fiberColor} strokeWidth="3.2" strokeLinecap="round" opacity="0.88" />
              ))}
              {fiberPrepAnim && (
                <g>
                  {[58, 86, 114].map((vx, i) => (
                    <path
                      key={vx}
                      d={`M ${vx} 134 Q ${vx - 4} 118 ${vx + 4} 102`}
                      fill="none"
                      stroke="#fed7aa"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      style={{ animation: `vaporRise 1.2s ease-in-out ${i * 0.25}s infinite` }}
                    />
                  ))}
                  <rect x="42" y="84" width="88" height="20" rx="7" fill="rgba(120, 53, 15, 0.92)" stroke="#fb923c" strokeWidth="1" />
                  <text x="86" y="97" textAnchor="middle" fill="#fde68a" fontSize="7.4" fontWeight="800">
                    Drying (60°C)
                  </text>
                </g>
              )}
            </g>
          )}

          <text x="86" y="196" textAnchor="middle" fill={fiberPrepared ? "#fde68a" : "#94a3b8"} fontSize="9.2" fontWeight="800">
            {isBanana ? "Banana Fibers" : "Coconut Coir"}
          </text>
        </g>

        {/* RIGHT: DIGITAL ANALYTICAL BALANCE + GRADUATED EPOXY MIXING CUP */}
        <g>
          {pourEvent && (
            <g key={`stream-${pourEvent.key}`}>
              <path
                d={`M 264 54 Q 272 104 282 ${Math.max(146, liquidTopY + 4)}`}
                fill="none"
                stroke={pourEvent.pourColor}
                strokeWidth="5.2"
                strokeLinecap="round"
                style={{ transformOrigin: "264px 54px", animation: "pourStreamFall 1.15s ease-in-out forwards" }}
              />
              <path
                d={`M 264 54 Q 272 104 282 ${Math.max(146, liquidTopY + 4)}`}
                fill="none"
                stroke="rgba(255, 255, 255, 0.5)"
                strokeWidth="1.6"
                strokeLinecap="round"
                style={{ transformOrigin: "264px 54px", animation: "pourStreamFall 1.15s ease-in-out forwards" }}
              />
            </g>
          )}

          <rect x="242" y="236" width="112" height="6" rx="2.5" fill="#94a3b8" stroke="#cbd5e1" strokeWidth="0.9" />
          <rect x="286" y="242" width="24" height="5" fill="#475569" />

          <path
            d="M 220 247 L 376 247 L 384 276 L 212 276 Z"
            fill="url(#compMetalBody)"
            stroke="#475569"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <rect x="232" y="253" width="94" height="18" rx="4" fill="#020617" stroke="#1e293b" strokeWidth="0.9" />
          <text x="238" y="264.5" fill="#64748b" fontSize="6" fontWeight="800">MASS</text>
          <text x="320" y="266" textAnchor="end" fill={cupMassG > 0 ? "#4ade80" : "#38bdf8"} fontSize="11.5" fontWeight="800" fontFamily="monospace">
            {cupMassG.toFixed(1)} g
          </text>
          <rect x="334" y="255" width="32" height="14" rx="4" fill="#0f172a" stroke="#334155" strokeWidth="0.8" />
          <text x="350" y="264.5" textAnchor="middle" fill="#94a3b8" fontSize="6.2" fontWeight="800">10:1</text>

          <g clipPath="url(#exp11bCupClip)">
            {liquidHeight > 0 && (
              <>
                <rect
                  x="240"
                  y={liquidTopY}
                  width="116"
                  height={liquidHeight + 4}
                  fill="url(#epoxyAmberGrad)"
                  style={{ transition: "y 0.7s ease, height 0.7s ease" }}
                />
                <ellipse
                  cx="298"
                  cy={liquidTopY}
                  rx="50"
                  ry={mixing ? "6" : "4.2"}
                  fill="rgba(254, 243, 199, 0.52)"
                  style={{ transition: "cy 0.7s ease" }}
                />
                {mixing && (
                  <ellipse
                    cx="298"
                    cy={liquidTopY + 1}
                    rx="24"
                    ry="3"
                    fill="none"
                    stroke="#fef9c3"
                    strokeWidth="1.3"
                    style={{ transformOrigin: `298px ${liquidTopY + 1}px`, animation: "vortexPulse 0.75s ease-out infinite" }}
                  />
                )}
              </>
            )}
          </g>

          {(mixing || resinMixed) && (
            <g
              style={{
                transformOrigin: "298px 218px",
                animation: mixing ? "woodenStirOrbit 0.85s ease-in-out infinite" : "none",
              }}
            >
              <rect
                x="294"
                y="74"
                width="8"
                height="152"
                rx="3.5"
                fill="url(#woodRodGrad)"
                stroke="#fde68a"
                strokeWidth="0.7"
                transform="rotate(9 298 150)"
              />
            </g>
          )}

          <path
            d="M 239 124 Q 243 125 244 130 L 250 226 Q 251 236 263 236 L 333 236 Q 345 236 346 226 L 352 130 Q 353 125 357 124"
            fill="url(#compGlass)"
            stroke={isDragOver ? "#fbbf24" : resinMixed ? "rgba(74, 222, 128, 0.78)" : "rgba(186,230,253,0.68)"}
            strokeWidth={isDragOver ? "2.4" : "1.8"}
            strokeLinejoin="round"
          />
          <ellipse cx="298" cy="124" rx="57" ry="4.5" fill="none" stroke="rgba(224,242,254,0.68)" strokeWidth="1.4" />
          <path d="M 251 136 L 256 136 L 260 226 L 254 226 Z" fill="rgba(255,255,255,0.12)" />

          {[152, 178, 204].map((gy, idx) => (
            <g key={gy}>
              <line x1="252" y1={gy} x2="262" y2={gy} stroke="rgba(226,232,240,0.55)" strokeWidth="1" />
              <text x="266" y={gy + 2.8} fill="rgba(226,232,240,0.52)" fontSize="6.8" fontWeight="700" fontFamily="monospace">
                {60 - idx * 20}g
              </text>
            </g>
          ))}

          {mixing && (
            <g>
              <rect x="256" y="42" width="84" height="20" rx="7" fill="rgba(120, 53, 15, 0.92)" stroke="#fbbf24" strokeWidth="1" />
              <text x="298" y="55" textAnchor="middle" fill="#fef3c7" fontSize="7.4" fontWeight="800">
                Mixing ({Math.round(mixProgress * 100)}%)
              </text>
            </g>
          )}

          <text x="298" y="302" textAnchor="middle" fill={resinMixed ? "#4ade80" : "#94a3b8"} fontSize="9.2" fontWeight="800">
            {resinMixed ? "Epoxy Matrix Ready ✓" : "Resin Mixing Cup"}
          </text>
        </g>
      </svg>
    </div>
  );
}

/* ==================== STAGE 2: HAND LAY-UP SILICONE MOLD & PID HOT AIR OVEN ==================== */

function HandLayUpAndOvenApparatus({
  fiberType,
  waxed,
  baseLayerApplied,
  fibersLaid,
  topLayerApplied,
  rolled,
  rollingAnim,
  curing,
  ovenTempC,
  cured,
  demolded,
  pourEvent,
  isDragOver,
}) {
  const isBanana = fiberType === "banana";
  const fiberColor = isBanana ? "#facc15" : "#b45309";
  const fiberLight = isBanana ? "#fef3c7" : "#f59e0b";
  const inOven = curing || (cured && !demolded);

  const glowColor = isDragOver
    ? "rgba(56, 189, 248, 0.78)"
    : demolded
    ? "rgba(251, 191, 36, 0.45)"
    : curing
    ? "rgba(251, 146, 60, 0.48)"
    : cured
    ? "rgba(74, 222, 128, 0.42)"
    : "rgba(0, 0, 0, 0)";

  return (
    <div
      style={{
        position: "relative",
        width: "418px",
        height: "316px",
        filter: makeGlowFilter("0 18px 26px rgba(0, 0, 0, 0.48)", glowColor),
        transition: "filter 0.28s ease",
      }}
    >
      {pourEvent?.chem && (
        <div
          key={pourEvent.key}
          style={{
            position: "absolute",
            left: "92px",
            top: "88px",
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

      <svg width="418" height="316" viewBox="0 0 418 316" style={{ overflow: "visible" }}>
        <defs>
          <linearGradient id="moldSiliconeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id="ovenSteelBody11B" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="18%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#090f1d" />
          </linearGradient>
          <radialGradient id="ovenHeatGlow11B" cx="50%" cy="62%" r="68%">
            <stop offset="0%" stopColor="rgba(251, 146, 60, 0.36)" />
            <stop offset="65%" stopColor="rgba(234, 88, 12, 0.16)" />
            <stop offset="100%" stopColor="rgba(2, 6, 23, 0.92)" />
          </radialGradient>
          <linearGradient id="rollerSteel" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#64748b" />
            <stop offset="50%" stopColor="#f1f5f9" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
        </defs>

        <ellipse cx="209" cy="288" rx="196" ry="5.5" fill="rgba(0,0,0,0.42)" />
        <rect x="12" y="274" width="394" height="12" rx="5" fill="#1e293b" stroke="#475569" strokeWidth="1.1" />

        {/* LEFT: OPEN SILICONE HAND LAY-UP MOLD + CONSOLIDATION ROLLER */}
        <g transform="translate(14, 0)">
          {pourEvent && (
            <path
              d="M 80 92 Q 86 140 92 214"
              fill="none"
              stroke={pourEvent.pourColor}
              strokeWidth="4.4"
              strokeLinecap="round"
              style={{ transformOrigin: "80px 92px", animation: "pourStreamFall 1.15s ease-in-out forwards" }}
            />
          )}

          <polygon
            points="6,262 24,202 164,202 182,262"
            fill="rgba(226, 232, 240, 0.08)"
            stroke="rgba(226, 232, 240, 0.25)"
            strokeWidth="1"
            strokeDasharray="4 3"
          />

          <polygon
            points="16,256 32,208 156,208 172,256"
            fill="url(#moldSiliconeGrad)"
            stroke={isDragOver ? "#38bdf8" : waxed ? "#38bdf8" : "#64748b"}
            strokeWidth={isDragOver ? "2.4" : "1.6"}
            strokeLinejoin="round"
          />
          <polygon points="16,256 172,256 172,267 16,267" fill="#0f172a" stroke="#475569" strokeWidth="1.2" />

          <polygon
            points="27,250 40,215 148,215 161,250"
            fill={waxed ? "rgba(56, 189, 248, 0.16)" : "rgba(2, 6, 23, 0.72)"}
            stroke={waxed ? "rgba(125, 211, 252, 0.55)" : "#334155"}
            strokeWidth="1"
          />

          {baseLayerApplied && !inOven && (
            <polygon
              points="29,248 41,217 147,217 159,248"
              fill="rgba(245, 158, 11, 0.42)"
              stroke="#fbbf24"
              strokeWidth="0.9"
            />
          )}

          {fibersLaid && !inOven && (
            <g>
              {[222, 229, 236, 243].map((y, i) => (
                <g key={y}>
                  <line
                    x1={44 - i * 3}
                    y1={y}
                    x2={144 + i * 3}
                    y2={y}
                    stroke={fiberColor}
                    strokeWidth="3.4"
                    strokeLinecap="round"
                  />
                  <line
                    x1={46 - i * 3}
                    y1={y - 0.8}
                    x2={142 + i * 3}
                    y2={y - 0.8}
                    stroke={fiberLight}
                    strokeWidth="0.9"
                    opacity="0.7"
                  />
                </g>
              ))}
            </g>
          )}

          {topLayerApplied && !inOven && (
            <g>
              <polygon
                points="28,248 40,216 148,216 160,248"
                fill={demolded ? "rgba(217, 119, 6, 0.58)" : "rgba(251, 191, 36, 0.36)"}
                stroke="#fde68a"
                strokeWidth="1.1"
              />
              {!rolled &&
                [
                  [58, 228],
                  [84, 238],
                  [110, 225],
                  [128, 241],
                  [72, 244],
                ].map(([bx, by], i) => (
                  <circle
                    key={i}
                    cx={bx}
                    cy={by}
                    r="2.4"
                    fill="rgba(255, 255, 255, 0.7)"
                    stroke="#fef3c7"
                    strokeWidth="0.6"
                  />
                ))}
            </g>
          )}

          {rollingAnim && (
            <g style={{ animation: "rollerSweep 1.8s ease-in-out infinite" }}>
              <rect x="48" y="210" width="12" height="44" rx="4" fill="url(#rollerSteel)" stroke="#cbd5e1" strokeWidth="1" />
              {[217, 224, 231, 238, 245].map((ry) => (
                <line key={ry} x1="48" y1={ry} x2="60" y2={ry} stroke="#475569" strokeWidth="1" />
              ))}
              <path d="M 54 210 L 54 196 L 76 176" fill="none" stroke="#94a3b8" strokeWidth="2.8" strokeLinecap="round" />
              <rect x="72" y="156" width="12" height="28" rx="4" fill="#0284c7" stroke="#7dd3fc" strokeWidth="1" transform="rotate(38 78 170)" />
            </g>
          )}

          {waxed && !baseLayerApplied && (
            <g>
              <rect x="52" y="176" width="84" height="19" rx="6" fill="rgba(8,47,73,0.9)" stroke="#38bdf8" strokeWidth="0.9" />
              <text x="94" y="188.5" textAnchor="middle" fill="#bae6fd" fontSize="7.4" fontWeight="800">
                Wax Coated ✓
              </text>
            </g>
          )}

          <text x="94" y="302" textAnchor="middle" fill={demolded ? "#4ade80" : "#94a3b8"} fontSize="9.2" fontWeight="800">
            {demolded ? "Composite Demolded ✓" : "Silicone Mold"}
          </text>
        </g>

        {/* RIGHT: PRECISION LABORATORY HOT AIR OVEN (60°C CURING) */}
        <g transform="translate(212, 60)">
          <rect x="14" y="212" width="18" height="4" rx="1.5" fill="#020617" />
          <rect x="154" y="212" width="18" height="4" rx="1.5" fill="#020617" />

          <rect
            x="0"
            y="0"
            width="186"
            height="212"
            rx="14"
            fill="url(#ovenSteelBody11B)"
            stroke={curing ? "rgba(251, 146, 60, 0.8)" : "#475569"}
            strokeWidth="1.6"
          />
          <line x1="12" y1="2" x2="174" y2="2" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" />

          <rect x="11" y="11" width="164" height="44" rx="8" fill="#020617" stroke="#1e293b" strokeWidth="1" />
          <text x="19" y="22" fill="#64748b" fontSize="6.2" fontWeight="800" letterSpacing="0.08em">
            CURING OVEN • PID
          </text>
          <text x="19" y="34" fill="#94a3b8" fontSize="6" fontWeight="800">PV</text>
          <text
            x="33"
            y="37"
            fill={curing || cured ? "#fb923c" : "#38bdf8"}
            fontSize="12.5"
            fontWeight="800"
            fontFamily="monospace"
          >
            {ovenTempC.toFixed(1)}°C
          </text>
          <text x="19" y="48" fill="#64748b" fontSize="6" fontWeight="700">SV  60.0°C</text>

          <circle cx="122" cy="28" r="2.8" fill={curing ? "#fb923c" : "#334155"} />
          <text x="128" y="30" fill={curing ? "#fed7aa" : "#64748b"} fontSize="5.8" fontWeight="800">HEAT</text>
          <circle cx="122" cy="41" r="2.8" fill={curing || cured ? "#22c55e" : "#334155"} />
          <text x="128" y="43" fill={curing || cured ? "#86efac" : "#64748b"} fontSize="5.8" fontWeight="800">FAN</text>
          {[154, 159, 164].map((lx) => (
            <line key={lx} x1={lx} y1="22" x2={lx} y2="46" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
          ))}

          <rect x="12" y="63" width="162" height="136" rx="10" fill="#0f172a" stroke="#475569" strokeWidth="1.2" />
          <rect x="9" y="78" width="4" height="16" rx="1.5" fill="#94a3b8" />
          <rect x="9" y="166" width="4" height="16" rx="1.5" fill="#94a3b8" />
          <rect x="163" y="108" width="5" height="44" rx="2.5" fill="url(#rollerSteel)" />

          <rect
            x="21"
            y="73"
            width="135"
            height="116"
            rx="7"
            fill={curing ? "url(#ovenHeatGlow11B)" : "#050b16"}
            stroke="#334155"
            strokeWidth="1.2"
          />

          <rect x="29" y="152" width="119" height="5.5" rx="2" fill="#475569" />

          {curing && (
            <path
              d="M 38 178 Q 52 172 66 178 T 94 178 T 122 178 T 140 178"
              fill="none"
              stroke="#fb923c"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          )}

          {inOven ? (
            <g>
              <rect x="44" y="138" width="88" height="13" rx="3" fill="#1e293b" stroke="#64748b" strokeWidth="1" />
              <rect x="48" y="135" width="80" height="7" rx="2" fill="rgba(217, 119, 6, 0.82)" stroke="#fde68a" strokeWidth="0.9" />
              {curing &&
                [66, 88, 110].map((vx, i) => (
                  <path
                    key={vx}
                    d={`M ${vx} 126 Q ${vx - 4} 112 ${vx + 3} 98`}
                    fill="none"
                    stroke="#fed7aa"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    style={{ animation: `vaporRise 1.5s ease-in-out ${i * 0.35}s infinite` }}
                  />
                ))}
            </g>
          ) : (
            <text x="88" y="128" textAnchor="middle" fill="#64748b" fontSize="8.8" fontWeight="700">
              {demolded ? "Cured ✓" : "Standby"}
            </text>
          )}

          <text x="93" y="242" textAnchor="middle" fill={cured ? "#4ade80" : "#94a3b8"} fontSize="9.2" fontWeight="800">
            Hot Air Oven (60°C)
          </text>
        </g>
      </svg>
    </div>
  );
}

/* ==================== MAIN EXP-11B BENCH COMPONENT ==================== */

export default function CompositeSynthesisBench({
  exp11bState,
  onChangeExp11BState,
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
  const [boardScale, setBoardScale] = useState(1);
  const [displayedMassG, setDisplayedMassG] = useState(exp11bState.cupMassG);

  const stageWrapRef = useRef(null);
  const timerRef = useRef(null);
  const zoomTimerRef = useRef(null);
  const animRef = useRef(null);

  const results = computeExp11BResults(exp11bState);
  const isBanana = exp11bState.fiberType === "banana";
  const showInspector = Boolean(exp11bState.demolded);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (zoomTimerRef.current) clearTimeout(zoomTimerRef.current);
      if (animRef.current) clearTimeout(animRef.current);
    };
  }, []);

  useEffect(() => {
    if (exp11bState.cupMassG === 0 || !exp11bState.pourEvent) {
      setDisplayedMassG(exp11bState.cupMassG);
      return;
    }
    const t = setTimeout(() => setDisplayedMassG(exp11bState.cupMassG), 380);
    return () => clearTimeout(t);
  }, [exp11bState.cupMassG, exp11bState.pourEvent?.key]);

  useEffect(() => {
    if (exp11bState?.notice?.text) flashWarning(exp11bState.notice.text);
  }, [exp11bState?.notice?.id]);

  useEffect(() => {
    if (!exp11bState.pourEvent) return;
    const t = setTimeout(() => {
      onChangeExp11BState((prev) => ({ ...prev, pourEvent: null }));
    }, 1150);
    return () => clearTimeout(t);
  }, [exp11bState.pourEvent?.key, onChangeExp11BState]);

  useEffect(() => {
    const el = stageWrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      const s = Math.min(1.04, (rect.width - 12) / 768, (rect.height - 12) / 398);
      setBoardScale(Math.max(0.55, Number(s.toFixed(3))));
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const flashWarning = (msg) => {
    setWarningMsg(msg);
    setTimeout(() => setWarningMsg((cur) => (cur === msg ? null : cur)), 3200);
  };

  const handleOpenZoom = () => {
    if (zoomTimerRef.current) clearTimeout(zoomTimerRef.current);
    setZoomMounted(true);
    requestAnimationFrame(() => requestAnimationFrame(() => setZoomOpen(true)));
  };

  const handleCloseZoom = () => {
    setZoomOpen(false);
    if (zoomTimerRef.current) clearTimeout(zoomTimerRef.current);
    zoomTimerRef.current = setTimeout(() => setZoomMounted(false), 320);
  };

  useEffect(() => {
    if (!exp11bState.mixing || exp11bState.resinMixed) return;
    const TICK_MS = 100;
    const stepSec = (SIM_MIX_SEC / REAL_MIX_MS) * TICK_MS;
    timerRef.current = setInterval(() => {
      onChangeExp11BState((prev) => {
        if (!prev.mixing || prev.resinMixed) return prev;
        const nextSec = Math.min(SIM_MIX_SEC, prev.mixElapsedSec + stepSec);
        const done = nextSec >= SIM_MIX_SEC;
        return {
          ...prev,
          mixElapsedSec: nextSec,
          resinMixed: done,
          mixing: done ? false : prev.mixing,
        };
      });
    }, TICK_MS);
    return () => clearInterval(timerRef.current);
  }, [exp11bState.mixing, exp11bState.resinMixed, onChangeExp11BState]);

  useEffect(() => {
    if (!exp11bState.curing || exp11bState.cured) return;
    const TICK_MS = 100;
    const stepMin = (SIM_CURE_MIN / REAL_CURE_MS) * TICK_MS;
    timerRef.current = setInterval(() => {
      onChangeExp11BState((prev) => {
        if (!prev.curing || prev.cured) return prev;
        const nextMin = Math.min(SIM_CURE_MIN, prev.cureElapsedMin + stepMin);
        const p = nextMin / SIM_CURE_MIN;
        const nextTemp = Number((25.0 + 35.0 * Math.min(1, p * 2.4)).toFixed(1));
        const done = nextMin >= SIM_CURE_MIN;
        return {
          ...prev,
          cureElapsedMin: nextMin,
          ovenTempC: done ? 60.0 : nextTemp,
          cured: done,
          curing: done ? false : prev.curing,
        };
      });
    }, TICK_MS);
    return () => clearInterval(timerRef.current);
  }, [exp11bState.curing, exp11bState.cured, onChangeExp11BState]);

  const handleZoneDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDragOver(false);
    }
  };

  const handleDropOnBench = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const chemId = e.dataTransfer.getData("chemical_id") || draggedChem?.id;
    const chem = chemicals.find((c) => c.id === chemId) || draggedChem;
    if (!chem) return;
    if (onDispenseChem) {
      onDispenseChem(chem);
    } else {
      onChangeExp11BState((prev) => applyExp11BReagent(prev, chem));
    }
  };

  const handlePrepareFibers = () => {
    if (exp11bState.fiberPrepAnim || exp11bState.fiberPrepared) return;
    onChangeExp11BState((prev) => ({ ...prev, fiberPrepAnim: true }));
    animRef.current = setTimeout(() => {
      onChangeExp11BState((prev) => ({ ...prev, fiberPrepAnim: false, fiberPrepared: true }));
    }, 1500);
  };

  const handleStartMixing = () => {
    if (!exp11bState.added.resin || !exp11bState.added.hardener) {
      flashWarning("Add 50 g Epoxy Resin and 5 g Hardener (10:1) from the Stockroom first.");
      return;
    }
    onChangeExp11BState((prev) => ({ ...prev, mixing: true, notice: null }));
  };

  const handleRollBubbles = () => {
    if (exp11bState.rollingAnim || exp11bState.rolled) return;
    onChangeExp11BState((prev) => ({ ...prev, rollingAnim: true }));
    animRef.current = setTimeout(() => {
      onChangeExp11BState((prev) => ({ ...prev, rollingAnim: false, rolled: true }));
    }, 1800);
  };

  const handleLogResult = () => {
    if (!exp11bState.demolded) {
      flashWarning("Complete curing, demolding & trimming before logging the composite result.");
      return;
    }
    onChangeExp11BState((prev) => ({ ...prev, loggedResult: true }));
  };

  const handleFullReset = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (animRef.current) clearTimeout(animRef.current);
    if (onReset) onReset();
    else onChangeExp11BState(createInitialExp11BState());
  };

  let guideText = "";
  if (!exp11bState.fiberPrepared) {
    guideText = 'Step 1: Select fiber & click "Cut, Wash & Dry Fibers".';
  } else if (!exp11bState.added.resin) {
    guideText = "Step 2: Add Epoxy Resin from Stockroom.";
  } else if (!exp11bState.added.hardener) {
    guideText = "Step 3: Add Amine Hardener (10:1) from Stockroom.";
  } else if (!exp11bState.resinMixed) {
    guideText = exp11bState.mixing ? "Mixing resin & hardener..." : 'Step 4: Click "Mix 10:1 Epoxy & Hardener".';
  } else if (exp11bState.stage === "prep") {
    guideText = 'Step 5: Click "Proceed to Hand Lay-Up & Oven".';
  } else if (!exp11bState.added.wax) {
    guideText = "Step 6: Coat mold with Release Wax.";
  } else if (!exp11bState.baseLayerApplied) {
    guideText = 'Step 7: Click "Brush Base Epoxy Resin Layer".';
  } else if (!exp11bState.fibersLaid) {
    guideText = `Step 8: Arrange ${results.fiberLabel} on the mold.`;
  } else if (!exp11bState.topLayerApplied) {
    guideText = 'Step 9: Click "Apply Top Resin Coat".';
  } else if (!exp11bState.rolled) {
    guideText = 'Step 10: Roll out trapped air bubbles.';
  } else if (!exp11bState.cured) {
    guideText = exp11bState.curing ? "Curing in oven at 60°C..." : 'Step 11: Cure in Hot Air Oven (60°C).';
  } else if (!exp11bState.demolded) {
    guideText = 'Step 12: Demold & trim composite sheet.';
  } else if (!exp11bState.loggedResult) {
    guideText = 'Step 13: Click "Log Composite Result".';
  } else {
    guideText = `${results.fiberLabel} composite verified.`;
  }

  const awaitingReagent =
    exp11bState.stage === "prep" &&
    exp11bState.fiberPrepared &&
    (!exp11bState.added.resin || !exp11bState.added.hardener);

  const chronoProgress = exp11bState.stage === "prep" ? results.mixProgress : results.cureProgress;
  const chronoLabel = exp11bState.stage === "prep" ? "MIXING" : "CURING";
  const chronoTime =
    exp11bState.stage === "prep"
      ? `${String(Math.floor(exp11bState.mixElapsedSec / 60)).padStart(2, "0")}:${String(
          Math.round(exp11bState.mixElapsedSec % 60)
        ).padStart(2, "0")}`
      : `${String(Math.floor(exp11bState.cureElapsedMin / 60)).padStart(2, "0")}:${String(
          Math.round(exp11bState.cureElapsedMin % 60)
        ).padStart(2, "0")}`;

  const completionPopup = exp11bState.loggedResult
    ? {
        id: "exp11b-done",
        title: `${results.fiberLabel} Composite Ready`,
        ctaLabel: "Move to Lab Report",
        onCta: () => onOpenViva?.(),
      }
    : null;

  const showCompletionPopup = Boolean(completionPopup);
  const canLogNow = exp11bState.demolded && !exp11bState.loggedResult;

  return (
    <main
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding:
          "68px calc(clamp(248px, 21.5vw, 298px) + 18px) 62px calc(clamp(220px, 19.5vw, 268px) + 18px)",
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
        @keyframes woodenStirOrbit {
          0%, 100% { transform: translateX(-14px) rotate(-6deg); }
          50%      { transform: translateX(14px) rotate(6deg); }
        }
        @keyframes rollerSweep {
          0%, 100% { transform: translateX(0px); }
          50%      { transform: translateX(78px); }
        }
        @keyframes vortexPulse {
          0%   { transform: scale(0.45); opacity: 0.9; }
          100% { transform: scale(1.85); opacity: 0; }
        }
        @keyframes vaporRise {
          0%   { transform: translateY(4px); opacity: 0.2; }
          50%  { transform: translateY(-6px); opacity: 0.85; }
          100% { transform: translateY(-14px); opacity: 0; }
        }
        @keyframes valencePopupIn {
          0%   { opacity: 0; transform: translate(-50%, 8px) scale(0.97); }
          100% { opacity: 1; transform: translate(-50%, 0px) scale(1); }
        }
      `}</style>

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
            border: `1px solid ${
              exp11bState.mixing || exp11bState.curing
                ? "rgba(251, 191, 36, 0.55)"
                : "var(--glass-border)"
            }`,
            background: "rgba(9, 16, 30, 0.86)",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            flexShrink: 0,
            boxShadow: "0 10px 24px rgba(0, 0, 0, 0.38)",
          }}
        >
          <svg width="46" height="46" viewBox="0 0 60 60">
            <circle cx="30" cy="30" r="25" fill="rgba(2,6,23,0.75)" stroke="rgba(148,163,184,0.18)" strokeWidth="3.5" />
            <circle
              cx="30"
              cy="30"
              r="25"
              fill="none"
              stroke={exp11bState.cured ? "#4ade80" : "#fbbf24"}
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 25}
              strokeDashoffset={2 * Math.PI * 25 * (1 - chronoProgress)}
              transform="rotate(-90 30 30)"
            />
            <line
              x1="30"
              y1="30"
              x2={30 + 16 * Math.sin(chronoProgress * Math.PI * 2)}
              y2={30 - 16 * Math.cos(chronoProgress * Math.PI * 2)}
              stroke="#f8fafc"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="30" cy="30" r="2.6" fill="#fbbf24" />
          </svg>
          <div className="tabular-nums" style={{ lineHeight: 1.1 }}>
            <div style={{ fontSize: "8.5px", fontWeight: 800, letterSpacing: "0.1em", color: "var(--text-muted)" }}>
              {chronoLabel}
            </div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: exp11bState.cured ? "#4ade80" : "#f8fafc", marginTop: "2px" }}>
              {chronoTime}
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
          <Zap size={14} color="#fbbf24" style={{ flexShrink: 0 }} />
          <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>{guideText}</span>
        </div>

        <div
          onClick={handleOpenZoom}
          className="apple-glass"
          title="Click to expand Composite Zoom"
          style={{
            width: "198px",
            padding: "7px 9px",
            borderRadius: "14px",
            border: `1px solid ${
              exp11bState.curing || exp11bState.cured
                ? "rgba(251, 191, 36, 0.52)"
                : "var(--glass-border)"
            }`,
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
              <Atom size={12} color="#fbbf24" />
              <span style={{ fontSize: "9.5px", fontWeight: 800, color: "#fbbf24" }}>Composite Zoom</span>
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
          <CompositeMicroSVG
            fiberType={exp11bState.fiberType}
            resinMixed={exp11bState.resinMixed}
            fibersLaid={exp11bState.fibersLaid}
            cureProgress={results.cureProgress}
            compact
          />
        </div>
      </div>

      {/* OPEN BENCHTOP STAGE: Centered Apparatus Slides Left + Product Inspector Pops In Once Demolded */}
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
            width: "768px",
            height: "398px",
            transform: `scale(${boardScale})`,
            transformOrigin: "center center",
            flexShrink: 0,
          }}
        >
          {/* APPARATUS (Starts centered at x=165px, slides smoothly to x=0px once composite is demolded) */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!isDragOver) setIsDragOver(true);
            }}
            onDragLeave={handleZoneDragLeave}
            onDrop={handleDropOnBench}
            style={{
              position: "absolute",
              left: 0,
              top: "50%",
              width: "438px",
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
            {!exp11bState.fiberPrepared ? (
              <div
                style={{
                  display: "inline-flex",
                  background: "rgba(9, 16, 30, 0.85)",
                  border: "1px solid var(--glass-border)",
                  borderRadius: "999px",
                  padding: "3px",
                  gap: "4px",
                }}
              >
                {[
                  { id: "banana", label: "Banana Fiber" },
                  { id: "coir", label: "Coconut Coir" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => onChangeExp11BState((prev) => ({ ...prev, fiberType: opt.id }))}
                    style={{
                      border: "none",
                      cursor: "pointer",
                      padding: "4px 11px",
                      borderRadius: "999px",
                      fontSize: "10px",
                      fontWeight: 800,
                      background: exp11bState.fiberType === opt.id ? "#fbbf24" : "transparent",
                      color: exp11bState.fiberType === opt.id ? "#0f172a" : "var(--text-secondary)",
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            ) : exp11bState.resinMixed ? (
              <div
                style={{
                  display: "inline-flex",
                  background: "rgba(9, 16, 30, 0.85)",
                  border: "1px solid var(--glass-border)",
                  borderRadius: "999px",
                  padding: "3px",
                  gap: "4px",
                }}
              >
                {[
                  { id: "prep", label: "1. Fiber & Matrix Prep" },
                  { id: "layup", label: "2. Hand Lay-Up & Oven" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => onChangeExp11BState((prev) => ({ ...prev, stage: tab.id }))}
                    style={{
                      border: "none",
                      cursor: "pointer",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      fontSize: "10px",
                      fontWeight: 800,
                      background: exp11bState.stage === tab.id ? "#fbbf24" : "transparent",
                      color: exp11bState.stage === tab.id ? "#0f172a" : "var(--text-secondary)",
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            ) : null}

            {exp11bState.stage === "prep" ? (
              <FiberAndResinPrepApparatus
                fiberType={exp11bState.fiberType}
                fiberPrepared={exp11bState.fiberPrepared}
                fiberPrepAnim={exp11bState.fiberPrepAnim}
                cupMassG={displayedMassG}
                pourEvent={exp11bState.pourEvent}
                mixing={exp11bState.mixing}
                mixProgress={results.mixProgress}
                resinMixed={exp11bState.resinMixed}
                isDragOver={isDragOver}
                awaitingReagent={awaitingReagent}
              />
            ) : (
              <HandLayUpAndOvenApparatus
                fiberType={exp11bState.fiberType}
                waxed={exp11bState.added.wax}
                baseLayerApplied={exp11bState.baseLayerApplied}
                fibersLaid={exp11bState.fibersLaid}
                topLayerApplied={exp11bState.topLayerApplied}
                rolled={exp11bState.rolled}
                rollingAnim={exp11bState.rollingAnim}
                curing={exp11bState.curing}
                ovenTempC={exp11bState.ovenTempC}
                cured={exp11bState.cured}
                demolded={exp11bState.demolded}
                pourEvent={exp11bState.pourEvent}
                isDragOver={isDragOver}
              />
            )}

            {/* Locked Action / Status Pill Slot */}
            <div style={{ height: "36px", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {exp11bState.stage === "prep" ? (
                !exp11bState.fiberPrepared ? (
                  <button
                    onClick={handlePrepareFibers}
                    disabled={exp11bState.fiberPrepAnim}
                    style={{
                      border: "1px solid rgba(251, 191, 36, 0.65)",
                      cursor: exp11bState.fiberPrepAnim ? "wait" : "pointer",
                      padding: "7px 16px",
                      borderRadius: "999px",
                      fontSize: "11px",
                      fontWeight: 800,
                      background: "#fbbf24",
                      color: "#0f172a",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      boxShadow: "0 0 20px rgba(251, 191, 36, 0.45)",
                    }}
                  >
                    <Scissors size={13} />
                    <span>{exp11bState.fiberPrepAnim ? "Preparing..." : "Cut, Wash & Dry Fibers"}</span>
                  </button>
                ) : exp11bState.added.resin && exp11bState.added.hardener && !exp11bState.resinMixed ? (
                  <button
                    onClick={handleStartMixing}
                    disabled={exp11bState.mixing}
                    style={{
                      border: "1px solid rgba(56, 189, 248, 0.65)",
                      cursor: exp11bState.mixing ? "wait" : "pointer",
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
                    <Blend size={13} />
                    <span>{exp11bState.mixing ? "Mixing..." : "Mix 10:1 Epoxy & Hardener"}</span>
                  </button>
                ) : exp11bState.resinMixed ? (
                  <button
                    onClick={() => onChangeExp11BState((prev) => ({ ...prev, stage: "layup" }))}
                    style={{
                      border: "1px solid rgba(74, 222, 128, 0.65)",
                      cursor: "pointer",
                      padding: "7px 16px",
                      borderRadius: "999px",
                      fontSize: "11px",
                      fontWeight: 800,
                      background: "#4ade80",
                      color: "#022c22",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      boxShadow: "0 0 20px rgba(74, 222, 128, 0.45)",
                    }}
                  >
                    <span>Proceed to Hand Lay-Up &amp; Oven</span>
                    <ArrowRight size={13} />
                  </button>
                ) : (
                  <div style={{ fontSize: "10.5px", color: "var(--text-muted)", fontWeight: 600, textAlign: "center" }}>
                    {exp11bState.added.resin
                      ? "Add Amine Hardener (5 g) from Stockroom to complete 10:1 ratio"
                      : "Click or drag Epoxy Resin (50 g) from the Stockroom"}
                  </div>
                )
              ) : !exp11bState.added.wax ? (
                <button
                  onClick={() =>
                    onChangeExp11BState((prev) => ({ ...prev, added: { ...prev.added, wax: true }, notice: null }))
                  }
                  style={{
                    border: "1px solid rgba(56, 189, 248, 0.65)",
                    cursor: "pointer",
                    padding: "7px 16px",
                    borderRadius: "999px",
                    fontSize: "11px",
                    fontWeight: 800,
                    background: "#38bdf8",
                    color: "#0f172a",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    boxShadow: "0 0 20px rgba(56, 189, 248, 0.45)",
                  }}
                >
                  <Paintbrush size={13} />
                  <span>Coat Mold with Release Wax</span>
                </button>
              ) : !exp11bState.baseLayerApplied ? (
                <button
                  onClick={() => onChangeExp11BState((prev) => ({ ...prev, baseLayerApplied: true }))}
                  style={{
                    border: "1px solid rgba(251, 191, 36, 0.65)",
                    cursor: "pointer",
                    padding: "7px 16px",
                    borderRadius: "999px",
                    fontSize: "11px",
                    fontWeight: 800,
                    background: "#fbbf24",
                    color: "#0f172a",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    boxShadow: "0 0 20px rgba(251, 191, 36, 0.45)",
                  }}
                >
                  <Paintbrush size={13} />
                  <span>Brush Base Epoxy Resin Layer</span>
                </button>
              ) : !exp11bState.fibersLaid ? (
                <button
                  onClick={() => onChangeExp11BState((prev) => ({ ...prev, fibersLaid: true }))}
                  style={{
                    border: "1px solid rgba(251, 191, 36, 0.65)",
                    cursor: "pointer",
                    padding: "7px 16px",
                    borderRadius: "999px",
                    fontSize: "11px",
                    fontWeight: 800,
                    background: "#fbbf24",
                    color: "#0f172a",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    boxShadow: "0 0 20px rgba(251, 191, 36, 0.45)",
                  }}
                >
                  <Layers size={13} />
                  <span>Arrange {results.fiberLabel}</span>
                </button>
              ) : !exp11bState.topLayerApplied ? (
                <button
                  onClick={() => onChangeExp11BState((prev) => ({ ...prev, topLayerApplied: true }))}
                  style={{
                    border: "1px solid rgba(251, 191, 36, 0.65)",
                    cursor: "pointer",
                    padding: "7px 16px",
                    borderRadius: "999px",
                    fontSize: "11px",
                    fontWeight: 800,
                    background: "#fbbf24",
                    color: "#0f172a",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    boxShadow: "0 0 20px rgba(251, 191, 36, 0.45)",
                  }}
                >
                  <Paintbrush size={13} />
                  <span>Apply Top Resin Coat</span>
                </button>
              ) : !exp11bState.rolled ? (
                <button
                  onClick={handleRollBubbles}
                  disabled={exp11bState.rollingAnim}
                  style={{
                    border: "1px solid rgba(56, 189, 248, 0.65)",
                    cursor: exp11bState.rollingAnim ? "wait" : "pointer",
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
                  <Disc size={13} />
                  <span>{exp11bState.rollingAnim ? "Rolling..." : "Roll Out Air Bubbles"}</span>
                </button>
              ) : !exp11bState.cured ? (
                <button
                  onClick={() => onChangeExp11BState((prev) => ({ ...prev, curing: true }))}
                  disabled={exp11bState.curing}
                  style={{
                    border: "1px solid rgba(251, 146, 60, 0.65)",
                    cursor: exp11bState.curing ? "wait" : "pointer",
                    padding: "7px 16px",
                    borderRadius: "999px",
                    fontSize: "11px",
                    fontWeight: 800,
                    background: "#fb923c",
                    color: "#0f172a",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    boxShadow: "0 0 20px rgba(251, 146, 60, 0.45)",
                  }}
                >
                  <Flame size={13} />
                  <span>{exp11bState.curing ? `Curing (${results.crossLinkPct}%)...` : "Cure in Hot Air Oven (60°C)"}</span>
                </button>
              ) : !exp11bState.demolded ? (
                <button
                  onClick={() => onChangeExp11BState((prev) => ({ ...prev, demolded: true }))}
                  style={{
                    border: "1px solid rgba(74, 222, 128, 0.65)",
                    cursor: "pointer",
                    padding: "7px 16px",
                    borderRadius: "999px",
                    fontSize: "11px",
                    fontWeight: 800,
                    background: "#4ade80",
                    color: "#022c22",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    boxShadow: "0 0 20px rgba(74, 222, 128, 0.45)",
                  }}
                >
                  <Scissors size={13} />
                  <span>Demold &amp; Trim Composite</span>
                </button>
              ) : (
                <div
                  style={{
                    padding: "5px 13px",
                    borderRadius: "999px",
                    fontSize: "10.5px",
                    fontWeight: 800,
                    background: "rgba(34, 197, 94, 0.14)",
                    border: "1px solid rgba(34, 197, 94, 0.42)",
                    color: "#4ade80",
                  }}
                >
                  {results.fiberLabel} Composite Ready ✓
                </div>
              )}
            </div>
          </div>

          {/* PRODUCT INSPECTOR (Pops in smoothly on the right only after demolding) */}
          <div
            className="apple-glass"
            style={{
              position: "absolute",
              right: 0,
              top: "50%",
              width: "306px",
              borderRadius: "18px",
              background: "rgba(7, 13, 26, 0.88)",
              border: "1px solid rgba(251, 191, 36, 0.52)",
              boxShadow: "0 18px 42px rgba(0, 0, 0, 0.46), 0 0 22px rgba(251, 191, 36, 0.16)",
              padding: "13px 14px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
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
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
              <div
                style={{
                  fontSize: "10.5px",
                  fontWeight: 800,
                  color: "#fbbf24",
                  letterSpacing: "0.06em",
                }}
              >
                PRODUCT INSPECTOR
              </div>
              <span
                style={{
                  fontSize: "8.8px",
                  fontWeight: 800,
                  padding: "3px 8px",
                  borderRadius: "999px",
                  background: "rgba(251,191,36,0.16)",
                  border: "1px solid rgba(251,191,36,0.45)",
                  color: "#fde68a",
                  whiteSpace: "nowrap",
                }}
              >
                {results.phase}
              </span>
            </div>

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
                  <linearGradient id="hqLaminateTop" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="rgba(253, 224, 71, 0.72)" />
                    <stop offset="50%" stopColor="rgba(217, 119, 6, 0.78)" />
                    <stop offset="100%" stopColor="rgba(146, 64, 14, 0.88)" />
                  </linearGradient>
                </defs>

                <ellipse cx="120" cy="65" rx="86" ry="14" fill="rgba(186,230,253,0.08)" stroke="rgba(186,230,253,0.45)" strokeWidth="1.2" />

                <g style={{ filter: "drop-shadow(0 8px 14px rgba(217, 119, 6, 0.38))" }}>
                  <polygon points="48,54 72,24 192,24 168,54" fill="url(#hqLaminateTop)" stroke="#fde68a" strokeWidth="1.1" />
                  <polygon points="48,54 168,54 168,62 48,62" fill="#78350f" stroke="#d97706" strokeWidth="0.9" />
                  <polygon points="168,54 192,24 192,32 168,62" fill="#451a03" stroke="#b45309" strokeWidth="0.9" />
                  {[31, 38, 45, 50].map((y, i) => (
                    <line
                      key={y}
                      x1={68 - i * 4.5}
                      y1={y}
                      x2={182 - i * 4.5}
                      y2={y}
                      stroke={isBanana ? "#fef08a" : "#7c2d12"}
                      strokeWidth="2.1"
                      opacity="0.82"
                      strokeLinecap="round"
                    />
                  ))}
                  <polygon points="74,26 116,26 92,52 54,52" fill="rgba(255,255,255,0.16)" />
                </g>
              </svg>
            </div>

            <div className="tabular-nums" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
              {[
                { label: "FIBER", val: results.fiberLabel, accent: "#fbbf24" },
                { label: "MATRIX", val: "Epoxy (10:1)", accent: "#38bdf8" },
                { label: "THICKNESS", val: results.thicknessMm, accent: "#4ade80" },
                { label: "CURE TEMP", val: "60.0°C", accent: "#fb923c" },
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
                  <div style={{ fontSize: "10px", fontWeight: 800, color: item.accent, marginTop: "1px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {item.val}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* MAXIMIZED COMPOSITE MICROSTRUCTURE MODAL */}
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
              border: "1px solid rgba(251, 191, 36, 0.45)",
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
                    background: "rgba(251, 191, 36, 0.14)",
                    border: "1px solid rgba(251, 191, 36, 0.38)",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <Atom size={15} color="#fbbf24" />
                </div>
                <div style={{ fontSize: "13px", fontWeight: 800, color: "var(--text-primary)" }}>
                  Composite Zoom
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

            <CompositeMicroSVG
              fiberType={exp11bState.fiberType}
              resinMixed={exp11bState.resinMixed}
              fibersLaid={exp11bState.fibersLaid}
              cureProgress={results.cureProgress}
            />
          </div>
        </div>
      )}

      {/* Floating Completion Notification (No Dismiss X Button) */}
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
            border: "1px solid rgba(251, 191, 36, 0.45)",
            boxShadow: "0 12px 30px rgba(2, 6, 23, 0.55)",
            animation: "valencePopupIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards",
          }}
        >
          <div
            style={{
              width: "24px",
              height: "24px",
              borderRadius: "8px",
              background: "rgba(251, 191, 36, 0.14)",
              border: "1px solid rgba(251, 191, 36, 0.38)",
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            <CheckCircle2 size={14} color="#fbbf24" />
          </div>

          <div className="tabular-nums" style={{ fontSize: "11px", fontWeight: 800, color: "var(--text-primary)", whiteSpace: "nowrap" }}>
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

      {/* Minimal Bottom Dock */}
      <div className="apple-glass-pill valence-bottom-dock">
        <button
          onClick={handleLogResult}
          style={{
            border: canLogNow ? "1px solid rgba(251, 191, 36, 0.65)" : "1px solid var(--glass-border)",
            cursor: "pointer",
            padding: "5px 12px",
            borderRadius: "999px",
            fontSize: "11px",
            fontWeight: 800,
            background: canLogNow ? "#fbbf24" : "var(--pill-bg)",
            color: canLogNow ? "#0f172a" : "var(--text-secondary)",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            whiteSpace: "nowrap",
            boxShadow: canLogNow ? "0 0 18px rgba(251, 191, 36, 0.45)" : "none",
            transition: "box-shadow 0.25s ease, background-color 0.2s ease",
          }}
        >
          <BookmarkCheck size={13} />
          <span>{exp11bState.loggedResult ? "Result Logged ✓" : "Log Composite Result"}</span>
        </button>

        <button
          onClick={handleFullReset}
          title="Reset EXP-11B composite fabrication"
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