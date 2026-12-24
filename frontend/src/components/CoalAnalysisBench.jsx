import React, { useState, useEffect, useRef } from "react";
import {
  RotateCcw,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  X,
  Plus,
  Flame,
  Snowflake,
  Thermometer,
  BookmarkCheck,
  Move,
} from "lucide-react";

const PART_CONFIG = {
  A: {
    id: "A",
    title: "Part A: Moisture Content",
    equipment: "oven",
    targetTemp: 105,
    tempLabel: "105°C (100–110°C)",
    durationLabel: "1 Hour",
    simDurationMin: 60,
    lidClosed: false,
    weights: ["W₁", "W₂", "W₃"],
  },
  B: {
    id: "B",
    title: "Part B: Volatile Matter",
    equipment: "furnace",
    targetTemp: 950,
    tempLabel: "950 ± 20°C",
    durationLabel: "7 Minutes",
    simDurationMin: 7,
    lidClosed: true,
    weights: ["X₁", "X₂", "X₃"],
  },
  C: {
    id: "C",
    title: "Part C: Ash Content",
    equipment: "furnace",
    targetTemp: 750,
    tempLabel: "750°C (700–800°C)",
    durationLabel: "30 Minutes",
    simDurationMin: 30,
    lidClosed: false,
    weights: ["Y₁", "Y₂", "Y₃"],
  },
};

function makePartState(emptyCrucibleG) {
  return {
    location: "bench", // "bench" | "balance" | "oven" | "furnace" | "desiccator"
    hasSample: false,
    lidOn: false,
    heated: false,
    hot: false,
    cooled: false,
    emptyMass: emptyCrucibleG,
    sampleMass: 0,
    currentMass: emptyCrucibleG,
    logged: { w1: null, w2: null, w3: null },
  };
}

export function createInitialExp08State() {
  const moisturePct = Number((4.4 + Math.random() * 1.4).toFixed(2));
  const vmPct = Number((26.5 + Math.random() * 4.0).toFixed(2));
  const ashPct = Number((12.5 + Math.random() * 3.0).toFixed(2));
  const crucibleBase = Number((18.35 + Math.random() * 0.25).toFixed(3));

  return {
    part: "A",
    notice: null,
    coalProfile: { moisturePct, vmPct, ashPct },
    parts: {
      A: makePartState(crucibleBase),
      B: makePartState(Number((crucibleBase + 0.12).toFixed(3))),
      C: makePartState(Number((crucibleBase + 0.24).toFixed(3))),
    },
  };
}

export function addCoalSampleToExp08(prev) {
  const partKey = prev.part || "A";
  const cfg = PART_CONFIG[partKey];
  const cur = prev.parts[partKey];

  if (cur.hasSample) {
    return {
      ...prev,
      notice: { id: Date.now(), text: "1.0 g sample is already inside this crucible." },
    };
  }
  if (cur.logged.w1 === null) {
    return {
      ...prev,
      notice: {
        id: Date.now(),
        text: `Drag the empty crucible to the Analytical Balance and log ${cfg.weights[0]} first.`,
      },
    };
  }
  const addedMass = 1.0;
  return {
    ...prev,
    notice: null,
    parts: {
      ...prev.parts,
      [partKey]: {
        ...cur,
        hasSample: true,
        lidOn: cfg.lidClosed,
        sampleMass: addedMass,
        currentMass: Number((cur.emptyMass + addedMass).toFixed(3)),
      },
    },
  };
}

export function computeExp08Results(exp08State) {
  if (!exp08State?.parts) return null;
  const { A, B, C } = exp08State.parts;

  const calcLossPct = (l) => {
    if (l.w1 == null || l.w2 == null || l.w3 == null) return null;
    const sample = l.w2 - l.w1;
    if (sample <= 0) return null;
    return Number((((l.w2 - l.w3) / sample) * 100).toFixed(2));
  };

  const calcAshPct = (l) => {
    if (l.w1 == null || l.w2 == null || l.w3 == null) return null;
    const sample = l.w2 - l.w1;
    if (sample <= 0) return null;
    return Number((((l.w3 - l.w1) / sample) * 100).toFixed(2));
  };

  const moisturePct = calcLossPct(A.logged);
  const vmPct = calcLossPct(B.logged);
  const ashPct = calcAshPct(C.logged);
  const fixedCarbonPct =
    moisturePct != null && vmPct != null && ashPct != null
      ? Number(Math.max(0, 100 - (moisturePct + vmPct + ashPct)).toFixed(2))
      : null;

  return { moisturePct, vmPct, ashPct, fixedCarbonPct };
}

/* ==================== HIGH-FIDELITY 2D SVG INSTRUMENTS ==================== */

function CrucibleGraphic({
  hasSample,
  heated,
  part,
  lidOn,
  hot,
  scale = 1,
  draggable = true,
  isDragging = false,
  onDragStart,
  onDragEnd,
}) {
  const sampleFill = !hasSample
    ? "transparent"
    : part === "C" && heated
    ? "#cbd5e1"
    : part === "B" && heated
    ? "#475569"
    : "#111827";

  const sampleSpeck =
    part === "C" && heated
      ? "#94a3b8"
      : part === "B" && heated
      ? "#1e293b"
      : "#334155";

  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      title="Drag crucible to move between instruments"
      style={{
        transform: `scale(${scale})`,
        transformOrigin: "center bottom",
        width: 58,
        height: 50,
        cursor: draggable ? "grab" : "default",
        userSelect: "none",
        filter: hot
          ? "drop-shadow(0 0 12px rgba(251, 146, 60, 0.9))"
          : "drop-shadow(0 5px 8px rgba(0, 0, 0, 0.55))",
        transition: "filter 0.25s ease",
      }}
    >
      <svg width="58" height="50" viewBox="0 0 60 52" style={{ overflow: "visible" }}>
        <defs>
          <linearGradient id="exp08CrucibleBody" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#94a3b8" />
            <stop offset="22%" stopColor="#f1f5f9" />
            <stop offset="52%" stopColor="#ffffff" />
            <stop offset="82%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
          <linearGradient id="exp08CrucibleHot" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#9a3412" />
            <stop offset="30%" stopColor="#fb923c" />
            <stop offset="55%" stopColor="#ffedd5" />
            <stop offset="82%" stopColor="#ea580c" />
            <stop offset="100%" stopColor="#7c2d12" />
          </linearGradient>
          <linearGradient id="exp08CrucibleInner" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={hot ? "#fdba74" : "#94a3b8"} />
            <stop offset="100%" stopColor={hot ? "#c2410c" : "#e2e8f0"} />
          </linearGradient>
        </defs>

        {/* Rising Heat Waves */}
        {hot && (
          <g className="exp08-heat-waves" opacity="0.9">
            <path d="M18 9 Q14 2 19 -5" stroke="#fb923c" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <path d="M30 6 Q26 -2 31 -9" stroke="#fde047" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <path d="M42 9 Q38 2 43 -5" stroke="#fb923c" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          </g>
        )}

        {/* Inner Cavity */}
        <ellipse cx="30" cy="18" rx="19.5" ry="3.9" fill={`url(#exp08CrucibleInner)`} />

        {/* Sample Mound */}
        {hasSample && !lidOn && (
          <g>
            <path
              d="M13 19 Q30 7.5 47 19 Q30 22 13 19 Z"
              fill={sampleFill}
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="0.6"
            />
            <circle cx="24" cy="15.5" r="1.2" fill={sampleSpeck} opacity="0.85" />
            <circle cx="31" cy="13.5" r="1.1" fill={sampleSpeck} opacity="0.9" />
            <circle cx="37" cy="16" r="1.3" fill={sampleSpeck} opacity="0.8" />
          </g>
        )}

        {/* Tapered Porcelain Crucible Body */}
        <path
          d="M10 18 L16.8 45.5 Q30 50.5 43.2 45.5 L50 18 Q30 22.8 10 18 Z"
          fill={hot ? "url(#exp08CrucibleHot)" : "url(#exp08CrucibleBody)"}
          stroke={hot ? "#fdba74" : "rgba(226,232,240,0.85)"}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />

        {/* Specular Vertical Gloss */}
        <path
          d="M17.5 21.5 L21.5 44.5 Q24.5 45.5 26 45.5 L23 22 Z"
          fill="rgba(255,255,255,0.28)"
        />

        {/* Top Rim */}
        <ellipse
          cx="30"
          cy="18"
          rx="20"
          ry="4.1"
          fill="none"
          stroke={hot ? "#fed7aa" : "#f8fafc"}
          strokeWidth="1.4"
        />

        {/* Fitted Silica Lid (Part B) */}
        {lidOn && (
          <g>
            <ellipse
              cx="30"
              cy="15.8"
              rx="22"
              ry="4.3"
              fill={hot ? "url(#exp08CrucibleHot)" : "url(#exp08CrucibleBody)"}
              stroke={hot ? "#fdba74" : "#94a3b8"}
              strokeWidth="1.1"
            />
            <rect x="28" y="10.5" width="4" height="4" rx="1" fill={hot ? "#fb923c" : "#cbd5e1"} />
            <circle
              cx="30"
              cy="9.2"
              r="3.4"
              fill={hot ? "#fed7aa" : "#f1f5f9"}
              stroke={hot ? "#ea580c" : "#64748b"}
              strokeWidth="1"
            />
          </g>
        )}
      </svg>
    </div>
  );
}

function ElectricOvenSVG({ isHeating, hasCrucible, tempText, highlightState, children }) {
  const glowColor =
    highlightState === "over"
      ? "rgba(56, 189, 248, 0.72)"
      : highlightState === "target"
      ? "rgba(251, 191, 36, 0.55)"
      : "rgba(0, 0, 0, 0)";

  return (
    <div
      style={{
        position: "relative",
        width: 204,
        height: 170,
        filter: `drop-shadow(0 18px 26px rgba(0, 0, 0, 0.5)) drop-shadow(0 0 18px ${glowColor})`,
        transition: "filter 0.28s ease",
      }}
    >
      <svg width="204" height="170" viewBox="0 0 212 176">
        <defs>
          <linearGradient id="exp08OvenShell" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#64748b" />
            <stop offset="35%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <linearGradient id="exp08OvenDoor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <radialGradient id="exp08OvenChamberGlow" cx="50%" cy="62%" r="70%">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.48" />
            <stop offset="48%" stopColor="#ea580c" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#1c1917" stopOpacity="0.98" />
          </radialGradient>
          <linearGradient id="exp08Chrome" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#64748b" />
            <stop offset="45%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
        </defs>

        {/* Grounded Bench Shadow */}
        <ellipse cx="106" cy="170" rx="88" ry="5.5" fill="rgba(0,0,0,0.45)" />

        {/* Leveling Feet */}
        <rect x="24" y="160" width="18" height="8" rx="3" fill="#090d16" />
        <rect x="170" y="160" width="18" height="8" rx="3" fill="#090d16" />

        {/* Outer Powder-Coated Lab Enclosure */}
        <rect x="10" y="10" width="192" height="152" rx="12" fill="url(#exp08OvenShell)" stroke="rgba(226,232,240,0.34)" strokeWidth="1.4" />
        {/* Top Trim Vent Strip */}
        <rect x="44" y="6" width="124" height="5" rx="2.5" fill="#334155" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" />
        {/* Top Edge Highlight */}
        <line x1="20" y1="12" x2="192" y2="12" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" strokeLinecap="round" />

        {/* Recessed Hinged Door */}
        <rect x="20" y="20" width="172" height="102" rx="8" fill="url(#exp08OvenDoor)" stroke="#475569" strokeWidth="1.3" />
        {/* Door Hinges */}
        <rect x="16.5" y="34" width="5" height="16" rx="2" fill="#94a3b8" />
        <rect x="16.5" y="92" width="5" height="16" rx="2" fill="#94a3b8" />

        {/* Double-Glazed Observation Window */}
        <rect
          x="33"
          y="30"
          width="126"
          height="82"
          rx="6"
          fill={isHeating ? "url(#exp08OvenChamberGlow)" : "#090f1d"}
          stroke={isHeating ? "#f59e0b" : "rgba(148,163,184,0.35)"}
          strokeWidth={isHeating ? "1.8" : "1.3"}
        />

        {/* Upper & Lower Nichrome Heating Coils */}
        <line x1="41" y1="38" x2="151" y2="38" stroke={isHeating ? "#fde047" : "#334155"} strokeWidth="2.4" strokeDasharray="7 4" strokeLinecap="round" />
        <line x1="41" y1="104" x2="151" y2="104" stroke={isHeating ? "#fb923c" : "#334155"} strokeWidth="2.4" strokeDasharray="7 4" strokeLinecap="round" />

        {/* Perforated Steel Wire Shelf */}
        <line x1="36" y1="90" x2="156" y2="90" stroke="#94a3b8" strokeWidth="2.4" />
        <line x1="36" y1="62" x2="156" y2="62" stroke="rgba(148,163,184,0.28)" strokeWidth="1.1" strokeDasharray="4 5" />

        {/* Diagonal Double-Pane Glass Glare */}
        <path d="M40 32 L78 32 L52 110 L36 110 Z" fill="rgba(255,255,255,0.05)" />
        <path d="M86 32 L98 32 L72 110 L62 110 Z" fill="rgba(255,255,255,0.03)" />

        {/* Brushed Chrome Vertical Handle */}
        <rect x="171" y="42" width="10" height="58" rx="5" fill="url(#exp08Chrome)" stroke="#334155" strokeWidth="0.9" />
        <rect x="166" y="48" width="6" height="6" rx="1" fill="#475569" />
        <rect x="166" y="88" width="6" height="6" rx="1" fill="#475569" />

        {/* Recessed Digital PID Control Fascia */}
        <rect x="20" y="128" width="172" height="27" rx="6" fill="#0b1120" stroke="rgba(148,163,184,0.25)" strokeWidth="1" />
        {/* Digital Screen */}
        <rect x="28" y="133" width="64" height="17" rx="3.5" fill="#020617" stroke="rgba(56,189,248,0.32)" strokeWidth="0.9" />
        <text
          x="60"
          y="145"
          textAnchor="middle"
          fill={isHeating ? "#fbbf24" : "#38bdf8"}
          fontSize="11"
          fontWeight="800"
          fontFamily="monospace"
        >
          {tempText}
        </text>
        {/* Status Indicators */}
        <text x="108" y="139" textAnchor="middle" fill="#64748b" fontSize="5.8" fontWeight="700">HEAT</text>
        <circle cx="108" cy="146" r="3" fill={isHeating ? "#f59e0b" : "#1e293b"} />
        <text x="128" y="139" textAnchor="middle" fill="#64748b" fontSize="5.8" fontWeight="700">LOAD</text>
        <circle cx="128" cy="146" r="3" fill={hasCrucible ? "#38bdf8" : "#1e293b"} />
        {/* Illuminated Power Rocker Switch */}
        <rect x="156" y="134" width="26" height="15" rx="3" fill={isHeating ? "#dc2626" : "#7f1d1d"} stroke="#fca5a5" strokeWidth="0.7" />
        <text x="169" y="144" textAnchor="middle" fill="#fff" fontSize="6.8" fontWeight="800">I / O</text>
      </svg>

      {/* Crucible inside window resting on wire shelf */}
      {hasCrucible && (
        <div style={{ position: "absolute", left: "66px", top: "40px", pointerEvents: "auto" }}>
          {children}
        </div>
      )}
    </div>
  );
}

function MuffleFurnaceSVG({ isHeating, hasCrucible, tempText, highlightState, children }) {
  const glowColor =
    highlightState === "over"
      ? "rgba(56, 189, 248, 0.72)"
      : highlightState === "target"
      ? "rgba(251, 146, 60, 0.58)"
      : "rgba(0, 0, 0, 0)";

  return (
    <div
      style={{
        position: "relative",
        width: 204,
        height: 170,
        filter: `drop-shadow(0 18px 26px rgba(0, 0, 0, 0.52)) drop-shadow(0 0 18px ${glowColor})`,
        transition: "filter 0.28s ease",
      }}
    >
      <svg width="204" height="170" viewBox="0 0 212 176">
        <defs>
          <linearGradient id="exp08FurnaceShell" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="30%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <radialGradient id="exp08FurnaceFire" cx="50%" cy="56%" r="62%">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="0.92" />
            <stop offset="38%" stopColor="#fb923c" stopOpacity="0.88" />
            <stop offset="75%" stopColor="#c2410c" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#450a0a" stopOpacity="0.99" />
          </radialGradient>
        </defs>

        {/* Grounded Bench Shadow */}
        <ellipse cx="106" cy="170" rx="88" ry="5.5" fill="rgba(0,0,0,0.48)" />

        {/* Rear Flue Exhaust Chimney */}
        <rect x="92" y="4" width="28" height="12" rx="2" fill="#475569" stroke="rgba(226,232,240,0.3)" strokeWidth="1" />
        <rect x="86" y="1" width="40" height="4.5" rx="2" fill="#64748b" />

        {/* Heavy Industrial Feet */}
        <rect x="22" y="160" width="20" height="8" rx="3" fill="#090d16" />
        <rect x="170" y="160" width="20" height="8" rx="3" fill="#090d16" />

        {/* Main Refractory Casing */}
        <rect x="10" y="14" width="192" height="148" rx="11" fill="url(#exp08FurnaceShell)" stroke="rgba(226,232,240,0.28)" strokeWidth="1.4" />
        <line x1="20" y1="16" x2="192" y2="16" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" strokeLinecap="round" />

        {/* Side Cooling Louvers */}
        {[28, 36, 44, 52, 60].map((y) => (
          <g key={y}>
            <line x1="17" y1={y} x2="27" y2={y} stroke="#020617" strokeWidth="2.1" strokeLinecap="round" />
            <line x1="185" y1={y} x2="195" y2={y} stroke="#020617" strokeWidth="2.1" strokeLinecap="round" />
          </g>
        ))}

        {/* Ceramic-Fiber Insulated Surround */}
        <rect x="34" y="23" width="144" height="96" rx="8" fill="#0b1120" stroke="#64748b" strokeWidth="1.5" />

        {/* Firebrick Inner Muffle Chamber */}
        <rect
          x="45"
          y="32"
          width="122"
          height="78"
          rx="5"
          fill={isHeating ? "url(#exp08FurnaceFire)" : "#1c1917"}
          stroke={isHeating ? "#fdba74" : "#57534e"}
          strokeWidth="2.4"
        />

        {/* Refractory Brick Seam Lines */}
        <line x1="47" y1="54" x2="165" y2="54" stroke={isHeating ? "rgba(255,237,213,0.22)" : "rgba(255,255,255,0.06)"} strokeWidth="1" />
        <line x1="47" y1="76" x2="165" y2="76" stroke={isHeating ? "rgba(255,237,213,0.22)" : "rgba(255,255,255,0.06)"} strokeWidth="1" />

        {/* Ceramic Hearth Floor Plate */}
        <rect x="49" y="96" width="114" height="10" rx="2" fill={isHeating ? "#9a3412" : "#44403c"} />

        {/* Glowing Heating Element Strip */}
        <line
          x1="54"
          y1="40"
          x2="158"
          y2="40"
          stroke={isHeating ? "#fef08a" : "#44403c"}
          strokeWidth="2.6"
          strokeDasharray="6 4"
          strokeLinecap="round"
        />

        {/* Lower Recessed PID Control Console */}
        <rect x="20" y="126" width="172" height="29" rx="6" fill="#020617" stroke="rgba(148,163,184,0.25)" strokeWidth="1" />
        {/* Temperature Readout */}
        <rect x="28" y="131" width="68" height="19" rx="3.5" fill="#0f172a" stroke={isHeating ? "rgba(251,146,60,0.48)" : "rgba(239,68,68,0.28)"} strokeWidth="1" />
        <text
          x="62"
          y="144.5"
          textAnchor="middle"
          fill={isHeating ? "#fb923c" : "#f87171"}
          fontSize="11.2"
          fontWeight="800"
          fontFamily="monospace"
        >
          {tempText}
        </text>

        {/* Status LEDs */}
        <text x="114" y="138" textAnchor="middle" fill="#64748b" fontSize="5.8" fontWeight="700">PYRO</text>
        <circle cx="114" cy="146" r="3.2" fill={isHeating ? "#f97316" : "#1e293b"} />
        <text x="134" y="138" textAnchor="middle" fill="#64748b" fontSize="5.8" fontWeight="700">LOAD</text>
        <circle cx="134" cy="146" r="3.2" fill={hasCrucible ? "#38bdf8" : "#1e293b"} />

        {/* Power Rocker */}
        <rect x="155" y="133" width="28" height="15" rx="3" fill={isHeating ? "#ea580c" : "#dc2626"} stroke="#fca5a5" strokeWidth="0.7" />
        <text x="169" y="143" textAnchor="middle" fill="#fff" fontSize="6.8" fontWeight="800">PWR</text>
      </svg>

      {/* Crucible inside muffle hearth */}
      {hasCrucible && (
        <div style={{ position: "absolute", left: "73px", top: "48px", pointerEvents: "auto" }}>
          {children}
        </div>
      )}
    </div>
  );
}

function DesiccatorSVG({ isCooling, hasCrucible, highlightState, children }) {
  const glowColor =
    highlightState === "over"
      ? "rgba(56, 189, 248, 0.78)"
      : highlightState === "target"
      ? "rgba(56, 189, 248, 0.56)"
      : "rgba(0, 0, 0, 0)";

  return (
    <div
      style={{
        position: "relative",
        width: 176,
        height: 170,
        filter: `drop-shadow(0 18px 26px rgba(0, 0, 0, 0.45)) drop-shadow(0 0 18px ${glowColor})`,
        transition: "filter 0.28s ease",
      }}
    >
      <svg width="176" height="170" viewBox="0 0 180 174">
        <defs>
          <linearGradient id="exp08GlassDome" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgba(224,242,254,0.38)" />
            <stop offset="50%" stopColor="rgba(186,230,253,0.12)" />
            <stop offset="100%" stopColor="rgba(56,189,248,0.08)" />
          </linearGradient>
          <linearGradient id="exp08GlassJar" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(224,242,254,0.28)" />
            <stop offset="18%" stopColor="rgba(186,230,253,0.08)" />
            <stop offset="50%" stopColor="rgba(15,23,42,0.28)" />
            <stop offset="82%" stopColor="rgba(186,230,253,0.08)" />
            <stop offset="100%" stopColor="rgba(224,242,254,0.24)" />
          </linearGradient>
          <radialGradient id="exp08CoolMist" cx="50%" cy="58%" r="58%">
            <stop offset="0%" stopColor="rgba(56,189,248,0.44)" />
            <stop offset="100%" stopColor="rgba(15,23,42,0.3)" />
          </radialGradient>
          <linearGradient id="exp08SilicaBed" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="55%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#075985" />
          </linearGradient>
        </defs>

        {/* Grounded Bench Shadow */}
        <ellipse cx="90" cy="166" rx="64" ry="5.5" fill="rgba(0,0,0,0.45)" />

        {/* Knob Stem Seated Flush on Lid Crest */}
        <path
          d="M84.5 29 L82 40.5 Q90 42 98 40.5 L95.5 29 Z"
          fill="rgba(224,242,254,0.36)"
          stroke="rgba(186,230,253,0.68)"
          strokeWidth="1.2"
        />
        {/* Top Glass Knob */}
        <circle cx="90" cy="22" r="8.5" fill="url(#exp08GlassDome)" stroke="rgba(224,242,254,0.8)" strokeWidth="1.4" />
        <ellipse cx="87" cy="19" rx="2.8" ry="1.5" fill="rgba(255,255,255,0.42)" transform="rotate(-28 87 19)" />

        {/* Domed Borosilicate Lid */}
        <path
          d="M22 66 C24 31, 156 31, 158 66 Z"
          fill="url(#exp08GlassDome)"
          stroke="rgba(224,242,254,0.7)"
          strokeWidth="1.6"
        />

        {/* Ground-Glass Flanged Rim Seal */}
        <rect
          x="14"
          y="63.5"
          width="152"
          height="10.5"
          rx="5.2"
          fill="rgba(226,232,240,0.28)"
          stroke="rgba(241,245,249,0.76)"
          strokeWidth="1.4"
        />

        {/* Lower Borosilicate Jar Body */}
        <path
          d="M23 74 L33 142 Q36 155 50 157 L130 157 Q144 155 147 142 L157 74 Z"
          fill={isCooling ? "url(#exp08CoolMist)" : "url(#exp08GlassJar)"}
          stroke="rgba(224,242,254,0.64)"
          strokeWidth="1.6"
        />

        {/* Thick Footed Base */}
        <ellipse
          cx="90"
          cy="159"
          rx="52"
          ry="6"
          fill="rgba(148,163,184,0.28)"
          stroke="rgba(224,242,254,0.58)"
          strokeWidth="1.3"
        />

        {/* Silica Gel Desiccant Bed */}
        <path
          d="M38 136 Q64 128 90 133 Q116 127 142 136 L138 152 Q90 157 42 152 Z"
          fill="url(#exp08SilicaBed)"
          opacity="0.92"
        />
        {/* Crystal Bead Highlights */}
        {[
          [52, 139], [66, 143], [79, 138], [94, 144], [108, 139], [123, 143], [60, 148], [86, 149], [116, 148],
        ].map(([cx, cy], idx) => (
          <circle key={idx} cx={cx} cy={cy} r="2.2" fill="rgba(224,242,254,0.48)" />
        ))}

        {/* Perforated Porcelain Plate */}
        <rect x="31" y="109" width="118" height="6.8" rx="3.4" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1" />
        {[46, 62, 78, 94, 110, 126].map((x) => (
          <circle key={x} cx={x} cy="112.4" r="1.4" fill="#64748b" />
        ))}

        {/* Aligned Glass Specular Reflections */}
        <path d="M35 61 C40 50, 52 45, 66 45 C55 48, 47 53, 44 61 Z" fill="rgba(255,255,255,0.2)" />
        <path d="M32 78 L40 78 L47 137 Q42.5 139 40 137 Z" fill="rgba(255,255,255,0.12)" />
      </svg>

      {/* Crucible seated on porcelain plate */}
      {hasCrucible && (
        <div style={{ position: "absolute", left: "58px", top: "59px", pointerEvents: "auto" }}>
          {children}
        </div>
      )}
    </div>
  );
}

function AnalyticalBalanceSVG({ massText, hasCrucible, highlightState, children }) {
  const isTarget = highlightState === "over" || highlightState === "target";
  const glowColor =
    highlightState === "over"
      ? "rgba(56, 189, 248, 0.78)"
      : highlightState === "target"
      ? "rgba(56, 189, 248, 0.48)"
      : "rgba(0, 0, 0, 0)";

  return (
    <div
      style={{
        position: "relative",
        width: 266,
        height: 168,
        filter: `drop-shadow(0 18px 26px rgba(0, 0, 0, 0.5)) drop-shadow(0 0 18px ${glowColor})`,
        transition: "filter 0.28s ease",
      }}
    >
      <svg width="266" height="168" viewBox="0 0 272 172">
        <defs>
          <linearGradient id="exp08SteelPan" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#64748b" />
            <stop offset="30%" stopColor="#e2e8f0" />
            <stop offset="52%" stopColor="#ffffff" />
            <stop offset="80%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
          <linearGradient id="exp08BalanceBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="28%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>

        {/* Grounded Bench Shadow */}
        <ellipse cx="136" cy="166" rx="116" ry="5.5" fill="rgba(0,0,0,0.48)" />

        {/* Draft Shield Top Aluminum Cap */}
        <rect x="46" y="7" width="180" height="8.5" rx="3.5" fill="#475569" stroke="rgba(226,232,240,0.4)" strokeWidth="1" />
        {/* Top Sliding Handle */}
        <rect x="122" y="4" width="28" height="3.5" rx="1.7" fill="#94a3b8" />

        {/* Glass Draft Shield Enclosure */}
        <rect
          x="50"
          y="15.5"
          width="172"
          height="86"
          fill={isTarget ? "rgba(56, 189, 248, 0.1)" : "rgba(224, 242, 254, 0.06)"}
          stroke={isTarget ? "#38bdf8" : "rgba(224, 242, 254, 0.48)"}
          strokeWidth={isTarget ? "1.8" : "1.2"}
        />

        {/* Side Sliding Door Tracks + Handles */}
        <line x1="62" y1="15.5" x2="62" y2="101.5" stroke="rgba(224,242,254,0.3)" strokeWidth="1" />
        <line x1="210" y1="15.5" x2="210" y2="101.5" stroke="rgba(224,242,254,0.3)" strokeWidth="1" />
        <rect x="58" y="49" width="3" height="18" rx="1.5" fill="#cbd5e1" />
        <rect x="211" y="49" width="3" height="18" rx="1.5" fill="#cbd5e1" />

        {/* Diagonal Glass Glare */}
        <path d="M72 17 L108 17 L82 100 L66 100 Z" fill="rgba(255,255,255,0.06)" />

        {/* Stainless Steel Weighing Pan */}
        <rect x="130" y="88" width="12" height="14" fill="#94a3b8" />
        <ellipse cx="136" cy="88" rx="50" ry="6.2" fill="url(#exp08SteelPan)" stroke="#e2e8f0" strokeWidth="1.2" />
        <ellipse cx="136" cy="86.5" rx="34" ry="2.8" fill="none" stroke="rgba(100,116,139,0.4)" strokeWidth="0.9" />

        {/* Slanted Console Base */}
        <path
          d="M28 101.5 L244 101.5 L260 156 Q261 161 255 161 L17 161 Q11 161 12 156 Z"
          fill="url(#exp08BalanceBody)"
          stroke="rgba(226,232,240,0.32)"
          strokeWidth="1.3"
        />
        <line x1="34" y1="103" x2="238" y2="103" stroke="rgba(255,255,255,0.28)" strokeWidth="1.1" />

        {/* Adjustable Leveling Feet */}
        <rect x="24" y="161" width="20" height="6" rx="2.5" fill="#090d16" />
        <rect x="228" y="161" width="20" height="6" rx="2.5" fill="#090d16" />

        {/* Backlit LCD Display */}
        <rect x="46" y="113" width="128" height="36" rx="6" fill="#020617" stroke="rgba(56,189,248,0.52)" strokeWidth="1.3" />
        <text x="55" y="125" fill="#64748b" fontSize="7.2" fontWeight="800">ANALYTICAL ±0.001g</text>
        <circle cx="163" cy="122.5" r="2.6" fill={hasCrucible ? "#22c55e" : "#334155"} />
        <text
          x="164"
          y="142"
          textAnchor="end"
          fill="#38bdf8"
          fontSize="17"
          fontWeight="800"
          fontFamily="monospace"
        >
          {massText}
        </text>

        {/* Tactile Membrane Controls */}
        <rect x="186" y="114" width="46" height="15" rx="3.5" fill="#1e293b" stroke="rgba(148,163,184,0.45)" strokeWidth="0.9" />
        <text x="209" y="124" textAnchor="middle" fill="#e2e8f0" fontSize="7.8" fontWeight="800">TARE</text>
        <rect x="186" y="133" width="46" height="15" rx="3.5" fill="#1e293b" stroke="rgba(148,163,184,0.3)" strokeWidth="0.9" />
        <text x="209" y="143" textAnchor="middle" fill="#94a3b8" fontSize="7.8" fontWeight="700">CAL</text>
      </svg>

      {/* Crucible seated on stainless steel pan */}
      {hasCrucible && (
        <div style={{ position: "absolute", left: "104px", top: "36px", pointerEvents: "auto" }}>
          {children}
        </div>
      )}
    </div>
  );
}

/* ==================== MAIN WORKBENCH COMPONENT ==================== */

export default function CoalAnalysisBench({
  exp08State,
  onChangeExp08State,
  onOpenViva,
}) {
  const [timerModal, setTimerModal] = useState(null);
  const [warningMsg, setWarningMsg] = useState(null);
  const [dismissedBannerId, setDismissedBannerId] = useState(null);
  const [dragOverZone, setDragOverZone] = useState(null);
  const [isDraggingCrucible, setIsDraggingCrucible] = useState(false);
  const timerRef = useRef(null);

  const partKey = exp08State.part;
  const cfg = PART_CONFIG[partKey];
  const pState = exp08State.parts[partKey];
  const results = computeExp08Results(exp08State);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (exp08State?.notice?.text) {
      flashWarning(exp08State.notice.text);
    }
  }, [exp08State?.notice?.id]);

  const flashWarning = (msg) => {
    setWarningMsg(msg);
    setTimeout(() => {
      setWarningMsg((cur) => (cur === msg ? null : cur));
    }, 3200);
  };

  const updateCurrentPart = (updater) => {
    onChangeExp08State((prev) => ({
      ...prev,
      notice: null,
      parts: {
        ...prev.parts,
        [prev.part]:
          typeof updater === "function"
            ? updater(prev.parts[prev.part], prev)
            : { ...prev.parts[prev.part], ...updater },
      },
    }));
  };

  const handlePlaceAtStation = (targetStation) => {
    if (timerModal) return;

    if (targetStation === "bench") {
      updateCurrentPart({ location: "bench" });
      return;
    }

    if (targetStation === "balance") {
      if (pState.hot) {
        flashWarning("Crucible is too hot! Drag it into the Desiccator to cool first.");
        return;
      }
      updateCurrentPart({ location: "balance" });
      return;
    }

    if (targetStation === "oven" || targetStation === "furnace") {
      if (targetStation !== cfg.equipment) {
        flashWarning(
          cfg.equipment === "oven"
            ? "Part A uses the Electric Oven (100–110°C), not the Muffle Furnace."
            : `Part ${partKey} uses the Muffle Furnace (${cfg.tempLabel}), not the Electric Oven.`
        );
        return;
      }
      if (!pState.hasSample || pState.logged.w2 === null) {
        flashWarning(`Add 1.0 g coal and log ${cfg.weights[1]} on the Balance before heating.`);
        return;
      }
      if (pState.heated) {
        flashWarning("Already heated! Drag the crucible into the Desiccator to cool.");
        return;
      }
      updateCurrentPart({ location: targetStation, lidOn: cfg.lidClosed });
      return;
    }

    if (targetStation === "desiccator") {
      if (!pState.heated) {
        flashWarning("Heat the crucible first before cooling in the Desiccator.");
        return;
      }
      if (pState.cooled) {
        flashWarning("Already cooled to 25°C! Drag it to the Analytical Balance to weigh.");
        return;
      }
      updateCurrentPart({ location: "desiccator" });
    }
  };

  const handleCrucibleDragStart = (e) => {
    if (timerModal) {
      e.preventDefault();
      return;
    }
    const node = e.currentTarget;
    e.dataTransfer.setData("valence_item", "crucible");
    e.dataTransfer.effectAllowed = "move";
    // Let Chrome capture the visible crucible ghost first, then hide the original
    requestAnimationFrame(() => {
      node.style.opacity = "0";
      setIsDraggingCrucible(true);
    });
  };

  const handleCrucibleDragEnd = (e) => {
    if (e?.currentTarget) {
      e.currentTarget.style.opacity = "1";
    }
    setIsDraggingCrucible(false);
    setDragOverZone(null);
  };

  const handleZoneDragOver = (e, zone) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverZone !== zone) setDragOverZone(zone);
  };

  const handleZoneDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setDragOverZone(null);
    }
  };

  const handleZoneDrop = (e, zone) => {
    e.preventDefault();
    setDragOverZone(null);
    setIsDraggingCrucible(false);

    const chemId = e.dataTransfer.getData("chemical_id");
    if (chemId === "coal_sample") {
      onChangeExp08State((prev) => addCoalSampleToExp08(prev));
      return;
    }

    const item = e.dataTransfer.getData("valence_item");
    if (item === "crucible") {
      handlePlaceAtStation(zone);
    }
  };

  const handleAddCoal = () => {
    if (timerModal) return;
    onChangeExp08State((prev) => addCoalSampleToExp08(prev));
  };

  const handleRunHeatingTimer = () => {
    if (timerModal) return;
    const DURATION_MS = 5000;
    const start = Date.now();
    setTimerModal({
      mode: "heat",
      title: cfg.equipment === "oven" ? "Electric Oven Heating" : "Muffle Furnace Pyrolysis",
      targetTemp: cfg.targetTemp,
      simDurationMin: cfg.simDurationMin,
      durationLabel: cfg.durationLabel,
      progress: 0,
    });

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - start;
      const progress = Math.min(1, elapsed / DURATION_MS);
      setTimerModal((prev) => (prev ? { ...prev, progress } : null));

      if (progress >= 1) {
        clearInterval(timerRef.current);
        timerRef.current = null;
        setTimeout(() => {
          setTimerModal(null);
          updateCurrentPart((cur, full) => {
            const { moisturePct, vmPct, ashPct } = full.coalProfile;
            let finalMass = cur.currentMass;
            if (partKey === "A") {
              finalMass = cur.emptyMass + cur.sampleMass * (1 - moisturePct / 100);
            } else if (partKey === "B") {
              finalMass = cur.emptyMass + cur.sampleMass * (1 - vmPct / 100);
            } else if (partKey === "C") {
              finalMass = cur.emptyMass + cur.sampleMass * (ashPct / 100);
            }
            return {
              ...cur,
              heated: true,
              hot: true,
              cooled: false,
              currentMass: Number(finalMass.toFixed(3)),
            };
          });
        }, 250);
      }
    }, 50);
  };

  const handleRunCoolingTimer = () => {
    if (timerModal) return;
    const DURATION_MS = 2200;
    const start = Date.now();
    setTimerModal({
      mode: "cool",
      title: "Cooling in Desiccator",
      targetTemp: 25,
      simDurationMin: 15,
      durationLabel: "Room Temp (25°C)",
      progress: 0,
    });

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - start;
      const progress = Math.min(1, elapsed / DURATION_MS);
      setTimerModal((prev) => (prev ? { ...prev, progress } : null));

      if (progress >= 1) {
        clearInterval(timerRef.current);
        timerRef.current = null;
        setTimeout(() => {
          setTimerModal(null);
          updateCurrentPart({ hot: false, cooled: true });
        }, 200);
      }
    }, 50);
  };

  const handleLogWeight = () => {
    if (timerModal) return;
    if (pState.location !== "balance") {
      flashWarning("Drag the crucible onto the Analytical Balance first.");
      return;
    }
    if (pState.hot) {
      flashWarning("Cool the crucible in the Desiccator before weighing.");
      return;
    }

    updateCurrentPart((cur) => {
      if (!cur.hasSample) {
        return { ...cur, logged: { ...cur.logged, w1: cur.currentMass } };
      }
      if (!cur.heated) {
        return { ...cur, logged: { ...cur.logged, w2: cur.currentMass } };
      }
      return { ...cur, logged: { ...cur.logged, w3: cur.currentMass } };
    });
  };

  const handleResetPart = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setTimerModal(null);
    setDismissedBannerId(null);
    updateCurrentPart((cur) => makePartState(cur.emptyMass));
  };

  const handleResetExperiment = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setTimerModal(null);
    setDismissedBannerId(null);
    onChangeExp08State(createInitialExp08State());
  };

  /* ---------- Guided Next-Step Hint & Highlight State ---------- */

  let guideText = "";
  let recommendedStation = null;

  if (pState.logged.w1 === null) {
    recommendedStation = pState.location === "balance" ? null : "balance";
    guideText =
      pState.location === "balance"
        ? `Click "Log ${cfg.weights[0]}" on the bottom bar to record the empty crucible mass.`
        : `Step 1: Drag the empty Silica Crucible onto the Analytical Balance to weigh ${cfg.weights[0]}.`;
  } else if (!pState.hasSample) {
    guideText = `Step 2: Add 1.0 g ${partKey === "C" ? "residual coal" : "powdered coal"} from Stockroom or click the button below the balance.`;
  } else if (pState.logged.w2 === null) {
    recommendedStation = pState.location === "balance" ? null : "balance";
    guideText =
      pState.location === "balance"
        ? `Click "Log ${cfg.weights[1]}" on the bottom bar to record Crucible + Coal mass.`
        : `Drag the crucible onto the Analytical Balance to weigh ${cfg.weights[1]}.`;
  } else if (!pState.heated) {
    recommendedStation = pState.location === cfg.equipment ? null : cfg.equipment;
    guideText =
      pState.location === cfg.equipment
        ? `Click the Start button below the ${cfg.equipment === "oven" ? "Electric Oven" : "Muffle Furnace"}.`
        : `Step 3: Drag the crucible into the ${cfg.equipment === "oven" ? "Electric Oven (105°C)" : `Muffle Furnace (${cfg.tempLabel})`}.`;
  } else if (pState.hot) {
    recommendedStation = pState.location === "desiccator" ? null : "desiccator";
    guideText =
      pState.location === "desiccator"
        ? `Click "Cool to 25°C" below the Desiccator.`
        : `Step 4: Crucible is hot! Drag it into the Glass Desiccator to cool safely.`;
  } else if (pState.logged.w3 === null) {
    recommendedStation = pState.location === "balance" ? null : "balance";
    guideText =
      pState.location === "balance"
        ? `Click "Log ${cfg.weights[2]}" on the bottom bar to complete ${cfg.title}.`
        : `Step 5: Drag the cooled crucible back to the Analytical Balance to weigh ${cfg.weights[2]}.`;
  } else {
    guideText = `${cfg.title} completed! Check Calculations & Result on the right.`;
  }

  /* ---------- Completion Popup ---------- */

  let completionPopup = null;
  if (partKey === "A" && pState.logged.w3 !== null) {
    completionPopup = {
      id: "exp08-A",
      title: `Part A Complete — Moisture: ${results?.moisturePct?.toFixed(2)}%`,
      subtitle: "W₁, W₂ & W₃ recorded. Proceed to Volatile Matter.",
      ctaLabel: "Move to Part B",
      onCta: () => onChangeExp08State((prev) => ({ ...prev, part: "B" })),
    };
  } else if (partKey === "B" && pState.logged.w3 !== null) {
    completionPopup = {
      id: "exp08-B",
      title: `Part B Complete — Volatile Matter: ${results?.vmPct?.toFixed(2)}%`,
      subtitle: "X₁, X₂ & X₃ recorded. Proceed to Ash Content.",
      ctaLabel: "Move to Part C",
      onCta: () => onChangeExp08State((prev) => ({ ...prev, part: "C" })),
    };
  } else if (partKey === "C" && pState.logged.w3 !== null) {
    completionPopup = {
      id: "exp08-C",
      title: `Analysis Complete — Fixed Carbon: ${results?.fixedCarbonPct?.toFixed(2) ?? "--"}%`,
      subtitle: "All proximate analysis results computed.",
      ctaLabel: "Move to Lab Report",
      onCta: () => onOpenViva?.(),
    };
  }

  const activePopupId = completionPopup?.id || null;
  useEffect(() => {
    if (!activePopupId) setDismissedBannerId(null);
  }, [activePopupId]);

  const showCompletionPopup = Boolean(completionPopup);

  const nextWeightSymbol = !pState.hasSample
    ? cfg.weights[0]
    : !pState.heated
    ? cfg.weights[1]
    : cfg.weights[2];

  const canLogNow =
    pState.location === "balance" &&
    !pState.hot &&
    ((!pState.hasSample && pState.logged.w1 === null) ||
      (pState.hasSample && !pState.heated && pState.logged.w2 === null) ||
      (pState.heated && pState.cooled && pState.logged.w3 === null));

  const balanceDisplay =
    pState.location === "balance" ? `${pState.currentMass.toFixed(3)} g` : "0.000 g";

  const ovenTempText =
    timerModal?.mode === "heat" && cfg.equipment === "oven"
      ? `${Math.round(25 + Math.min(1, timerModal.progress * 2.5) * 80)}°C`
      : pState.location === "oven" && pState.hot
      ? "105°C"
      : "25°C";

  const furnaceTempText =
    timerModal?.mode === "heat" && cfg.equipment === "furnace"
      ? `${Math.round(25 + Math.min(1, timerModal.progress * 2.5) * (cfg.targetTemp - 25))}°C`
      : pState.location === "furnace" && pState.hot
      ? `${cfg.targetTemp}°C`
      : "25°C";

  const getHighlight = (zone) => {
    if (dragOverZone === zone) return "over";
    if (recommendedStation === zone) return "target";
    return "idle";
  };

  const crucibleEl = (scale = 1) => (
    <CrucibleGraphic
      hasSample={pState.hasSample}
      heated={pState.heated}
      part={partKey}
      lidOn={pState.lidOn}
      hot={pState.hot}
      scale={scale}
      draggable={!timerModal}
      onDragStart={handleCrucibleDragStart}
      onDragEnd={handleCrucibleDragEnd}
    />
  );

  const labelPillStyle = (accentColor, active) => ({
    fontSize: "10px",
    fontWeight: 800,
    letterSpacing: "0.02em",
    color: active ? accentColor : "var(--text-secondary)",
    padding: "2px 9px",
    borderRadius: "999px",
    background: active ? "rgba(15, 23, 42, 0.72)" : "transparent",
    border: active ? `1px solid ${accentColor}55` : "1px solid transparent",
    marginBottom: "6px",
    whiteSpace: "nowrap",
    transition: "background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease",
  });

  const actionBtnStyle = (bg, fg) => ({
    position: "absolute",
    bottom: "-18px",
    left: "50%",
    transform: "translateX(-50%)",
    zIndex: 20,
    border: "none",
    cursor: "pointer",
    padding: "5px 13px",
    borderRadius: "999px",
    fontSize: "10.5px",
    fontWeight: 800,
    background: bg,
    color: fg,
    display: "flex",
    alignItems: "center",
    gap: "5px",
    whiteSpace: "nowrap",
    boxShadow: "0 10px 24px rgba(0, 0, 0, 0.52)",
    animation: "valencePopBtn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards",
  });

  return (
    <main
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "64px 286px 70px 278px",
        overflow: "hidden",
        userSelect: "none",
      }}
    >
      <style>{`
        @keyframes valencePopupIn {
          0% { opacity: 0; transform: translate(-50%, 8px) scale(0.97); }
          100% { opacity: 1; transform: translate(-50%, 0px) scale(1); }
        }
        @keyframes valencePopBtn {
          0% { opacity: 0; transform: translate(-50%, 6px) scale(0.92); }
          100% { opacity: 1; transform: translate(-50%, 0px) scale(1); }
        }
        @keyframes exp08HeatFloat {
          0%, 100% { transform: translateY(0px); opacity: 0.78; }
          50% { transform: translateY(-4px); opacity: 1; }
        }
        .exp08-heat-waves {
          animation: exp08HeatFloat 1.1s ease-in-out infinite;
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
            zIndex: 50,
            padding: "7px 14px",
            display: "flex",
            alignItems: "center",
            gap: "7px",
            background: "rgba(120, 53, 15, 0.92)",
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

      {/* Animated Process Timer Overlay */}
      {timerModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 60,
            background: "rgba(2, 6, 23, 0.58)",
            backdropFilter: "blur(6px)",
            display: "grid",
            placeItems: "center",
          }}
        >
          <div
            className="apple-glass"
            style={{
              width: "260px",
              padding: "18px 20px",
              borderRadius: "20px",
              border: `1px solid ${timerModal.mode === "heat" ? "rgba(251, 146, 60, 0.55)" : "rgba(56, 189, 248, 0.55)"}`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "10px",
              boxShadow: "0 20px 45px rgba(0, 0, 0, 0.55)",
            }}
          >
            <svg width="88" height="88" viewBox="0 0 88 88">
              <circle cx="44" cy="44" r="38" fill="rgba(15,23,42,0.85)" stroke="var(--glass-border)" strokeWidth="5" />
              <circle
                cx="44"
                cy="44"
                r="38"
                fill="none"
                stroke={timerModal.mode === "heat" ? "#fb923c" : "#38bdf8"}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 38}
                strokeDashoffset={2 * Math.PI * 38 * (1 - timerModal.progress)}
                transform="rotate(-90 44 44)"
              />
              <line
                x1="44"
                y1="44"
                x2={44 + 26 * Math.sin(timerModal.progress * Math.PI * 2)}
                y2={44 - 26 * Math.cos(timerModal.progress * Math.PI * 2)}
                stroke="#f8fafc"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <circle cx="44" cy="44" r="3.2" fill={timerModal.mode === "heat" ? "#fb923c" : "#38bdf8"} />
            </svg>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "12.5px", fontWeight: 800, color: "var(--text-primary)" }}>
                {timerModal.title}
              </div>
              <div
                className="tabular-nums"
                style={{
                  fontSize: "14px",
                  fontWeight: 800,
                  color: timerModal.mode === "heat" ? "#fb923c" : "#38bdf8",
                  marginTop: "3px",
                }}
              >
                {timerModal.mode === "heat"
                  ? `${Math.round(timerModal.progress * timerModal.simDurationMin)} / ${timerModal.simDurationMin} min`
                  : `${Math.round(cfg.targetTemp - timerModal.progress * (cfg.targetTemp - 25))}°C → 25°C`}
              </div>
              <div style={{ fontSize: "10px", color: "var(--text-muted)", marginTop: "2px" }}>
                {timerModal.mode === "heat"
                  ? `Chamber: ${Math.round(25 + Math.min(1, timerModal.progress * 2.5) * (timerModal.targetTemp - 25))}°C • ${timerModal.durationLabel}`
                  : "Moisture-free cooling over Silica Gel"}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Guided Step Pill */}
      <div
        className="apple-glass-pill"
        style={{
          padding: "6px 14px",
          marginBottom: "18px",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          fontSize: "11px",
          maxWidth: "690px",
        }}
      >
        <span style={{ color: "var(--accent)", fontWeight: 800, whiteSpace: "nowrap" }}>
          {cfg.title}
        </span>
        <span style={{ color: "var(--text-muted)" }}>•</span>
        <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>{guideText}</span>
      </div>

      {/* TOP ROW: Electric Oven, Muffle Furnace, Glass Desiccator (Open Bench — No Boxes) */}
      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "center",
          gap: "30px",
          marginBottom: "38px",
          height: "204px",
          flexShrink: 0,
        }}
      >
        {/* Subtle Bench Shelf Line */}
        <div
          style={{
            position: "absolute",
            left: "-18px",
            right: "-18px",
            bottom: "1px",
            height: "2px",
            borderRadius: "2px",
            background: "linear-gradient(90deg, transparent, rgba(148,163,184,0.28) 18%, rgba(148,163,184,0.28) 82%, transparent)",
            pointerEvents: "none",
          }}
        />

        {/* 1. Electric Oven */}
        <div
          onClick={() => handlePlaceAtStation("oven")}
          onDragOver={(e) => handleZoneDragOver(e, "oven")}
          onDragLeave={handleZoneDragLeave}
          onDrop={(e) => handleZoneDrop(e, "oven")}
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            cursor: "pointer",
          }}
        >
          <div style={labelPillStyle("#fbbf24", partKey === "A" || getHighlight("oven") !== "idle")}>
            Electric Oven <span style={{ fontWeight: 600, color: "var(--text-muted)" }}>• 105°C</span>
          </div>
          <ElectricOvenSVG
            isHeating={(timerModal?.mode === "heat" && cfg.equipment === "oven") || (pState.location === "oven" && pState.hot)}
            hasCrucible={pState.location === "oven"}
            tempText={ovenTempText}
            highlightState={getHighlight("oven")}
          >
            {crucibleEl(0.86)}
          </ElectricOvenSVG>

          {pState.location === "oven" && !pState.heated && !timerModal && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleRunHeatingTimer();
              }}
              style={actionBtnStyle("#f59e0b", "#0f172a")}
            >
              <Thermometer size={12} />
              <span>Start Oven (1 hr)</span>
            </button>
          )}
        </div>

        {/* 2. Muffle Furnace */}
        <div
          onClick={() => handlePlaceAtStation("furnace")}
          onDragOver={(e) => handleZoneDragOver(e, "furnace")}
          onDragLeave={handleZoneDragLeave}
          onDrop={(e) => handleZoneDrop(e, "furnace")}
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            cursor: "pointer",
          }}
        >
          <div style={labelPillStyle("#fb923c", partKey !== "A" || getHighlight("furnace") !== "idle")}>
            Muffle Furnace{" "}
            <span style={{ fontWeight: 600, color: "var(--text-muted)" }}>
              • {partKey === "B" ? "950°C" : "750°C"}
            </span>
          </div>
          <MuffleFurnaceSVG
            isHeating={(timerModal?.mode === "heat" && cfg.equipment === "furnace") || (pState.location === "furnace" && pState.hot)}
            hasCrucible={pState.location === "furnace"}
            tempText={furnaceTempText}
            highlightState={getHighlight("furnace")}
          >
            {crucibleEl(0.84)}
          </MuffleFurnaceSVG>

          {pState.location === "furnace" && !pState.heated && !timerModal && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleRunHeatingTimer();
              }}
              style={actionBtnStyle("#fb923c", "#0f172a")}
            >
              <Flame size={12} />
              <span>{partKey === "B" ? "Heat 950°C (7 min)" : "Ignite 750°C (30 min)"}</span>
            </button>
          )}
        </div>

        {/* 3. Glass Desiccator */}
        <div
          onClick={() => handlePlaceAtStation("desiccator")}
          onDragOver={(e) => handleZoneDragOver(e, "desiccator")}
          onDragLeave={handleZoneDragLeave}
          onDrop={(e) => handleZoneDrop(e, "desiccator")}
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            cursor: "pointer",
          }}
        >
          <div style={labelPillStyle("#38bdf8", pState.hot || getHighlight("desiccator") !== "idle")}>
            Desiccator <span style={{ fontWeight: 600, color: "var(--text-muted)" }}>• Dry Cool</span>
          </div>
          <DesiccatorSVG
            isCooling={timerModal?.mode === "cool"}
            hasCrucible={pState.location === "desiccator"}
            highlightState={getHighlight("desiccator")}
          >
            {crucibleEl(0.84)}
          </DesiccatorSVG>

          {pState.location === "desiccator" && pState.hot && !timerModal && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleRunCoolingTimer();
              }}
              style={actionBtnStyle("#38bdf8", "#0f172a")}
            >
              <Snowflake size={12} />
              <span>Cool to 25°C</span>
            </button>
          )}
        </div>
      </div>

      {/* BOTTOM ROW: Ceramic Tile Crucible Pad + Digital Analytical Balance (Open Bench) */}
      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "center",
          gap: "42px",
          height: "204px",
          flexShrink: 0,
        }}
      >
        {/* Subtle Bench Horizon Line */}
        <div
          style={{
            position: "absolute",
            left: "-36px",
            right: "-36px",
            bottom: "1px",
            height: "2px",
            borderRadius: "2px",
            background: "linear-gradient(90deg, transparent, rgba(148,163,184,0.28) 18%, rgba(148,163,184,0.28) 82%, transparent)",
            pointerEvents: "none",
          }}
        />

        {/* Silica Crucible on Heat-Resistant Ceramic Tile */}
        <div
          onClick={() => handlePlaceAtStation("bench")}
          onDragOver={(e) => handleZoneDragOver(e, "bench")}
          onDragLeave={handleZoneDragLeave}
          onDrop={(e) => handleZoneDrop(e, "bench")}
          style={{
            position: "relative",
            width: "140px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            cursor: "pointer",
            paddingBottom: "6px",
            flexShrink: 0,
            filter: `drop-shadow(0 0 14px ${
              dragOverZone === "bench"
                ? "rgba(56, 189, 248, 0.65)"
                : "rgba(0, 0, 0, 0)"
            })`,
            transition: "filter 0.28s ease",
          }}
        >
          <div style={labelPillStyle("var(--accent)", pState.location === "bench")}>
            Silica Crucible
          </div>

          <div
            style={{
              height: "64px",
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
              marginBottom: "-2px",
              zIndex: 2,
            }}
          >
            {pState.location === "bench" ? (
              crucibleEl(1.12)
            ) : (
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  color: "var(--text-muted)",
                  paddingBottom: "10px",
                  textTransform: "capitalize",
                }}
              >
                In {pState.location}
              </span>
            )}
          </div>

          {/* Beveled Ceramic Tile */}
          <svg width="124" height="22" viewBox="0 0 124 22">
            <ellipse cx="62" cy="18" rx="56" ry="3.5" fill="rgba(0,0,0,0.45)" />
            <polygon points="16,4 108,4 118,14 6,14" fill="#cbd5e1" stroke="#f8fafc" strokeWidth="0.9" />
            <rect x="6" y="14" width="112" height="4.5" rx="1.5" fill="#64748b" />
          </svg>

          {pState.location === "bench" && !isDraggingCrucible && (
            <div
              style={{
                position: "absolute",
                bottom: "-18px",
                display: "flex",
                alignItems: "center",
                gap: "4px",
                fontSize: "9.5px",
                color: "var(--accent)",
                fontWeight: 700,
                whiteSpace: "nowrap",
              }}
            >
              <Move size={10} />
              <span>Drag to Balance</span>
            </div>
          )}
        </div>

        {/* Digital Analytical Balance */}
        <div
          onClick={() => handlePlaceAtStation("balance")}
          onDragOver={(e) => handleZoneDragOver(e, "balance")}
          onDragLeave={handleZoneDragLeave}
          onDrop={(e) => handleZoneDrop(e, "balance")}
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            cursor: "pointer",
          }}
        >
          <div style={labelPillStyle("var(--accent)", getHighlight("balance") !== "idle")}>
            Digital Analytical Balance
          </div>
          <AnalyticalBalanceSVG
            massText={balanceDisplay}
            hasCrucible={pState.location === "balance"}
            highlightState={getHighlight("balance")}
          >
            {crucibleEl(1.0)}
          </AnalyticalBalanceSVG>

          {pState.logged.w1 !== null && !pState.hasSample && !timerModal && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleAddCoal();
              }}
              style={actionBtnStyle("var(--accent)", "#0f172a")}
            >
              <Plus size={12} />
              <span>{partKey === "C" ? "Add 1.0 g Residual Coal" : "Add 1.0 g Coal Sample"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Floating Completion / Next-Part Notification */}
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
            background: "rgba(15, 23, 42, 0.9)",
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

      {/* Minimal Bottom Control Dock */}
      <div className="apple-glass-pill valence-bottom-dock">
        <button
          onClick={handleLogWeight}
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
            boxShadow: canLogNow ? "0 0 14px rgba(56, 189, 248, 0.35)" : "none",
          }}
        >
          <BookmarkCheck size={13} />
          <span className="tabular-nums">
            Log {nextWeightSymbol} ({balanceDisplay})
          </span>
        </button>

        <button
          onClick={handleResetPart}
          title={`Reset only Part ${partKey}`}
          style={{
            border: "1px solid rgba(251, 191, 36, 0.38)",
            cursor: "pointer",
            padding: "5px 10px",
            borderRadius: "999px",
            fontSize: "11px",
            fontWeight: 700,
            background: "rgba(251, 191, 36, 0.12)",
            color: "#fcd34d",
            display: "flex",
            alignItems: "center",
            gap: "4px",
            whiteSpace: "nowrap",
          }}
        >
          <RotateCcw size={12} />
          <span>Reset Part {partKey}</span>
        </button>

        <button
          onClick={handleResetExperiment}
          title="Reset all parts (A, B, C) and start fresh"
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
          <span>Reset Exp</span>
        </button>
      </div>
    </main>
  );
}