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
  Snowflake,
  Filter,
  Droplets,
  Flame,
  Atom,
  Sparkles,
  Check,
  FlaskConical,
} from "lucide-react";
import ReagentBottle from "./ReagentBottle.jsx";

const SIM_STIR_MIN = 180; // 3 hours (within manual's 2–4 hours)
const REAL_STIR_MS = 10000; // 10 seconds real time

const CHEM_ID_MAP = {
  hcl_1m: {
    key: "hcl",
    name: "1 M Hydrochloric Acid",
    volMl: 50.0,
    pourColor: "rgba(226, 232, 240, 0.72)",
  },
  aniline_monomer: {
    key: "aniline",
    name: "Aniline Monomer",
    volMl: 1.0,
    pourColor: "rgba(254, 240, 138, 0.78)",
  },
  aps_oxidizer: {
    key: "aps",
    name: "APS Oxidizer (2.5 g / 50 mL)",
    volMl: 50.0,
    pourColor: "rgba(186, 230, 253, 0.78)",
  },
};

export function createInitialExp11AState() {
  return {
    stage: "synthesis", // "synthesis" | "workup"
    added: {
      hcl: false,
      aniline: false,
      aps: false,
    },
    totalVolMl: 0,
    iceBathActive: false,
    temperatureC: 25.0,
    stirring: false,
    elapsedSimMin: 0, // 0 -> 180 min (3.0 hrs)
    polymerized: false,
    // Stage 2: Filtration, Washing & Oven Drying
    filtered: false,
    filteringAnim: false,
    washed: false,
    washingAnim: false,
    ovenDrying: false,
    ovenTempC: 25.0,
    dried: false,
    loggedResult: false,
    pourEvent: null, // { key, chem, pourColor }
    notice: null, // { id, text }
  };
}

export function applyExp11AReagent(prev, chem) {
  const info = CHEM_ID_MAP[chem?.id];
  if (!info) return prev;

  if (prev.stage !== "synthesis") {
    return {
      ...prev,
      notice: {
        id: Date.now(),
        text: "Synthesis is complete. Proceed with filtration, washing & oven drying.",
      },
    };
  }
  if (prev.stirring && !prev.polymerized) {
    return {
      ...prev,
      notice: { id: Date.now(), text: "Oxidative polymerization is currently running at 0–5°C." },
    };
  }
  if (prev.added[info.key]) {
    return {
      ...prev,
      notice: { id: Date.now(), text: `${info.name} has already been added.` },
    };
  }

  // APS requires acidic aniline solution + ice bath cooling (0–5°C)
  if (info.key === "aps") {
    if (!prev.added.hcl || !prev.added.aniline) {
      return {
        ...prev,
        notice: {
          id: Date.now(),
          text: "Prepare the acidic aniline solution first (add 50 mL 1 M HCl and 1 mL Aniline).",
        },
      };
    }
    if (!prev.iceBathActive) {
      return {
        ...prev,
        notice: {
          id: Date.now(),
          text: "Cool the beaker in the Ice Bath (0–5°C) before adding APS oxidizer dropwise.",
        },
      };
    }

    // Trigger simultaneous 10s dropwise APS addition + continuous stirring
    return {
      ...prev,
      notice: null,
      added: { ...prev.added, aps: true },
      totalVolMl: Number((prev.totalVolMl + info.volMl).toFixed(1)),
      stirring: true,
      pourEvent: null,
    };
  }

  // Standard stockroom bottle tilt-and-pour for 1 M HCl or Aniline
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

export function computeExp11AResults(exp11aState) {
  if (!exp11aState) return null;
  const progress = Math.min(1, (exp11aState.elapsedSimMin || 0) / SIM_STIR_MIN);
  const phase = exp11aState.dried
    ? "Dry PANI Powder"
    : exp11aState.ovenDrying
    ? "Oven Drying (70°C)"
    : exp11aState.washed
    ? "Washed Filter Cake"
    : exp11aState.filtered
    ? "Filtered Precipitate"
    : exp11aState.polymerized
    ? "Dark Green PANI"
    : exp11aState.stirring
    ? progress < 0.35
      ? "Initiation (Blue)"
      : "Emeraldine Salt"
    : exp11aState.added.hcl && exp11aState.added.aniline
    ? exp11aState.iceBathActive
      ? "Cooled (0–5°C)"
      : "Acidic Aniline"
    : "Empty Beaker";

  return {
    progress,
    polymerPct: Math.round(progress * 100),
    stirHours: Number(((exp11aState.elapsedSimMin || 0) / 60).toFixed(2)),
    tempDisplay: `${(exp11aState.temperatureC ?? 25).toFixed(1)}°C`,
    phase,
    polymerColor: exp11aState.polymerized
      ? "Dark Green"
      : exp11aState.stirring && progress > 0.35
      ? "Deep Green"
      : "—",
    completed: Boolean(exp11aState.dried),
    loggedResult: Boolean(exp11aState.loggedResult),
  };
}

/* ==================== SMOOTH STATIC-BOUND GLOW HELPER ==================== */

function makeGlowFilter(baseShadow, glowColor) {
  return `drop-shadow(${baseShadow}) drop-shadow(0 0 18px ${glowColor})`;
}

/* ==================== EXPANDABLE MOLECULAR OXIDATIVE POLYMERIZATION ZOOM ==================== */

function PaniMolecularSVG({ added, stirring, progress, compact = false }) {
  const hasAniline = added.aniline;
  const isOxidizing = added.aps && (stirring || progress > 0);
  const linkAlpha = Math.min(1, progress * 1.6);
  const dopeAlpha = Math.max(0, Math.min(1, (progress - 0.3) / 0.55));

  const hexPath = (cx, cy, r = 24) => {
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * 60 * Math.PI) / 180;
      pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
    }
    return `M ${pts.join(" L ")} Z`;
  };

  if (compact) {
    const rings = [38, 90, 142];
    const strokeCol = isOxidizing ? "#10b981" : hasAniline ? "#38bdf8" : "#334155";
    const fillCol = isOxidizing
      ? "rgba(16, 185, 129, 0.22)"
      : hasAniline
      ? "rgba(56, 189, 248, 0.1)"
      : "rgba(15, 23, 42, 0.45)";

    return (
      <svg
        width="100%"
        height="58"
        viewBox="0 0 180 58"
        style={{
          display: "block",
          borderRadius: "8px",
          background:
            progress > 0.45
              ? "radial-gradient(circle at 50% 50%, rgba(6, 95, 70, 0.42) 0%, #050c18 85%)"
              : "radial-gradient(circle at 50% 50%, #0d1b32 0%, #050c18 85%)",
          border: "1px solid rgba(16, 185, 129, 0.24)",
        }}
      >
        {progress > 0.35 && (
          <line
            x1="28"
            y1="8"
            x2="152"
            y2="8"
            stroke="#fde047"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeDasharray="6 14"
            style={{ animation: "paniElectronFlow 1.1s linear infinite" }}
          />
        )}

        <g opacity={linkAlpha} style={{ transition: "opacity 0.35s ease" }}>
          <line x1="50" y1="31" x2="78" y2="31" stroke="#34d399" strokeWidth="2.2" />
          <line x1="102" y1="31" x2="130" y2="31" stroke="#34d399" strokeWidth="2.2" />
          <circle cx="64" cy="31" r="2.8" fill="#a7f3d0" />
          <circle cx="116" cy="31" r="2.8" fill="#a7f3d0" />
        </g>

        {rings.map((cx, i) => (
          <g key={cx}>
            <path
              d={hexPath(cx, 31, 11.5)}
              fill={i === 2 && progress > 0.45 ? "rgba(52, 211, 153, 0.34)" : fillCol}
              stroke={strokeCol}
              strokeWidth="1.5"
              strokeDasharray={hasAniline ? "none" : "3 2"}
              style={{ transition: "all 0.35s ease" }}
            />
            {hasAniline && (
              <circle
                cx={cx}
                cy="31"
                r="4.8"
                fill="none"
                stroke={isOxidizing ? "#6ee7b7" : "#7dd3fc"}
                strokeWidth="1"
                opacity="0.7"
              />
            )}
          </g>
        ))}

        <rect x="0" y="55" width="180" height="3" fill="rgba(15, 23, 42, 0.75)" />
        <rect
          x="0"
          y="55"
          width={Math.round(progress * 180)}
          height="3"
          fill={progress >= 1 ? "#34d399" : "#38bdf8"}
          style={{ transition: "width 0.2s linear" }}
        />
      </svg>
    );
  }

  return (
    <svg
      width="100%"
      viewBox="0 0 560 256"
      style={{
        display: "block",
        borderRadius: "14px",
        background:
          progress > 0.45
            ? "radial-gradient(circle at 50% 48%, rgba(6, 95, 70, 0.36) 0%, #050b16 82%)"
            : "radial-gradient(circle at 50% 48%, #0d1b32 0%, #050b16 82%)",
        border: "1px solid rgba(16, 185, 129, 0.28)",
        transition: "background 0.6s ease",
      }}
    >
      <rect
        x="115"
        y="12"
        width="330"
        height="24"
        rx="12"
        fill="rgba(9, 18, 36, 0.92)"
        stroke={progress >= 1 ? "rgba(52, 211, 153, 0.55)" : isOxidizing ? "rgba(253, 224, 71, 0.45)" : "rgba(148, 163, 184, 0.28)"}
        strokeWidth="1"
      />
      <text
        x="280"
        y="27.5"
        textAnchor="middle"
        fill={progress >= 1 ? "#34d399" : isOxidizing ? "#fde047" : "#cbd5e1"}
        fontSize="11"
        fontWeight="800"
        letterSpacing="0.03em"
      >
        {progress >= 1
          ? "Conducting Polyaniline — Emeraldine Salt Form"
          : isOxidizing
          ? "APS Oxidative Coupling & HCl Polaron Doping"
          : hasAniline
          ? "Stage 1: Protonated Anilinium Monomers in 1 M HCl"
          : "Add 1 M HCl & Aniline to Visualize Mechanism"}
      </text>

      {!hasAniline && (
        <g opacity="0.65">
          {[150, 280, 410].map((cx) => (
            <path
              key={cx}
              d={hexPath(cx, 128, 24)}
              fill="rgba(15, 23, 42, 0.4)"
              stroke="#475569"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
          ))}
          <text x="280" y="182" textAnchor="middle" fill="#94a3b8" fontSize="11.5" fontWeight="700">
            Waiting for 1 M HCl + Aniline from Stockroom
          </text>
        </g>
      )}

      {hasAniline && !isOxidizing && (
        <g>
          {[126, 280, 434].map((cx, i) => (
            <g key={cx} style={{ animation: `ionFloat 3s ease-in-out ${i * 0.45}s infinite` }}>
              <path
                d={hexPath(cx - 18, 126, 23)}
                fill="rgba(56, 189, 248, 0.12)"
                stroke="#38bdf8"
                strokeWidth="2"
              />
              <circle cx={cx - 18} cy="126" r="11" fill="none" stroke="#7dd3fc" strokeWidth="1.3" strokeDasharray="4 2.5" />
              <line x1={cx + 5} y1="126" x2={cx + 22} y2="126" stroke="#7dd3fc" strokeWidth="2.2" />
              <rect x={cx + 22} y="114" width="38" height="24" rx="7" fill="#082f49" stroke="#38bdf8" strokeWidth="1.2" />
              <text x={cx + 41} y="130" textAnchor="middle" fill="#e0f2fe" fontSize="10.5" fontWeight="800">
                NH₃⁺
              </text>
            </g>
          ))}
          <text x="280" y="186" textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="600">
            1 M HCl protonates aniline into soluble anilinium cations (ready for APS oxidation)
          </text>
        </g>
      )}

      {hasAniline && isOxidizing && (
        <g>
          <g opacity={dopeAlpha} style={{ transition: "opacity 0.5s ease" }}>
            <text x="280" y="59" textAnchor="middle" fill="#fde047" fontSize="10.5" fontWeight="800" letterSpacing="0.02em">
              Delocalized Polaron Conduction (e⁻) →
            </text>
            <line
              x1="106"
              y1="72"
              x2="454"
              y2="72"
              stroke="rgba(253, 224, 71, 0.22)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line
              x1="106"
              y1="72"
              x2="454"
              y2="72"
              stroke="#fde047"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeDasharray="12 18"
              style={{ animation: "paniElectronFlow 1.05s linear infinite" }}
            />
          </g>

          <g opacity={linkAlpha} style={{ transition: "opacity 0.4s ease" }}>
            <path d="M 80 94 L 68 94 L 68 164 L 80 164" fill="none" stroke="rgba(148, 163, 184, 0.55)" strokeWidth="2" strokeLinecap="round" />
            <path d="M 480 94 L 492 94 L 492 164 L 480 164" fill="none" stroke="rgba(148, 163, 184, 0.55)" strokeWidth="2" strokeLinecap="round" />
            <text x="502" y="167" fill="#94a3b8" fontSize="13" fontWeight="800" fontStyle="italic">
              n
            </text>
            <line x1="48" y1="128" x2="96" y2="128" stroke="#34d399" strokeWidth="2.4" strokeDasharray="4 4" />
            <line x1="464" y1="128" x2="512" y2="128" stroke="#34d399" strokeWidth="2.4" strokeDasharray="4 4" />
          </g>

          <g opacity={linkAlpha} style={{ transition: "opacity 0.35s ease" }}>
            <line x1="146" y1="128" x2="254" y2="128" stroke="#34d399" strokeWidth="2.6" />
            <rect x="180" y="116" width="40" height="24" rx="7" fill="#0f172a" stroke="#6ee7b7" strokeWidth="1.4" />
            <text x="200" y="132" textAnchor="middle" fill="#d1fae5" fontSize="11" fontWeight="800">
              NH
            </text>

            <line x1="306" y1="128" x2="340" y2="128" stroke="#34d399" strokeWidth="2.6" />
            <line x1="380" y1="124.5" x2="414" y2="124.5" stroke="#10b981" strokeWidth="2.4" />
            <line x1="380" y1="131.5" x2="414" y2="131.5" stroke="#10b981" strokeWidth="2.4" />
            <rect x="338" y="115" width="44" height="26" rx="7" fill="#064e3b" stroke="#34d399" strokeWidth="1.6" />
            <text x="360" y="132" textAnchor="middle" fill="#ecfdf5" fontSize="11" fontWeight="800">
              N⁺H
            </text>
          </g>

          <g>
            <path d={hexPath(120, 128, 25)} fill="rgba(5, 150, 105, 0.2)" stroke="#34d399" strokeWidth="2.1" />
            <circle cx="120" cy="128" r="12" fill="none" stroke="#a7f3d0" strokeWidth="1.4" strokeDasharray="4 2.5" />
            <text x="120" y="171" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="700">
              Benzenoid
            </text>
          </g>

          <g>
            <path d={hexPath(280, 128, 25)} fill="rgba(5, 150, 105, 0.2)" stroke="#34d399" strokeWidth="2.1" />
            <circle cx="280" cy="128" r="12" fill="none" stroke="#a7f3d0" strokeWidth="1.4" strokeDasharray="4 2.5" />
            <text x="280" y="171" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="700">
              Benzenoid
            </text>
          </g>

          <g>
            <path d={hexPath(440, 128, 25)} fill="rgba(16, 185, 129, 0.34)" stroke="#6ee7b7" strokeWidth="2.2" />
            <line x1="428" y1="115" x2="452" y2="115" stroke="#ecfdf5" strokeWidth="2" strokeLinecap="round" />
            <line x1="428" y1="141" x2="452" y2="141" stroke="#ecfdf5" strokeWidth="2" strokeLinecap="round" />
            <text x="440" y="171" textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontWeight="800">
              Quinoid
            </text>
          </g>

          <g opacity={dopeAlpha} style={{ transition: "opacity 0.5s ease" }}>
            <line x1="360" y1="143" x2="360" y2="173" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="3 3" />
            <g style={{ animation: "ionFloat 2.4s ease-in-out infinite" }}>
              <circle cx="360" cy="189" r="14" fill="rgba(14, 165, 233, 0.22)" stroke="#38bdf8" strokeWidth="1.5" />
              <text x="360" y="193" textAnchor="middle" fill="#e0f2fe" fontSize="10.5" fontWeight="800">
                Cl⁻
              </text>
            </g>
            <text x="382" y="193" fill="#7dd3fc" fontSize="9.5" fontWeight="700">
              HCl Dopant Ion
            </text>
          </g>
        </g>
      )}

      <rect
        x="24"
        y="218"
        width="512"
        height="26"
        rx="8"
        fill="rgba(15, 23, 42, 0.88)"
        stroke="rgba(148, 163, 184, 0.22)"
        strokeWidth="1"
      />
      <text x="280" y="235" textAnchor="middle" fill="#e2e8f0" fontSize="10.8" fontWeight="700">
        n C₆H₅NH₂  +  (NH₄)₂S₂O₈  —(1 M HCl, 0–5°C)→  [PANI]ⁿ⁺(Cl⁻)ₙ  (Dark Green Emeraldine Salt)
      </text>
    </svg>
  );
}

/* ==================== STAGE 1: HIGH-FIDELITY ICE-BATH SYNTHESIS APPARATUS ==================== */

function IceBathSynthesisApparatus({
  totalVolMl,
  iceBathActive,
  pourEvent,
  stirring,
  progress,
  tempC,
  polymerized,
  isDragOver,
  awaitingReagent,
}) {
  const liquidHeight = totalVolMl > 0 ? Math.min(112, 16 + (totalVolMl / 101) * 92) : 0;
  const liquidTopY = 256 - liquidHeight;

  const liquidFill =
    progress > 0.6
      ? "url(#paniDarkGreenGrad)"
      : progress > 0.28
      ? "url(#paniTealMidGrad)"
      : progress > 0.08
      ? "url(#paniBlueInitGrad)"
      : "url(#paniClearAnilineGrad)";

  const precipitateH = progress > 0.36 ? Math.min(48, ((progress - 0.36) / 0.64) * 46) : 0;
  const showApsFunnel = stirring && progress < 0.88;

  const glowColor = isDragOver
    ? "rgba(56, 189, 248, 0.78)"
    : polymerized
    ? "rgba(52, 211, 153, 0.48)"
    : stirring
    ? "rgba(52, 211, 153, 0.36)"
    : awaitingReagent
    ? "rgba(56, 189, 248, 0.35)"
    : "rgba(0, 0, 0, 0)";

  return (
    <div
      style={{
        position: "relative",
        width: "406px",
        height: "318px",
        filter: makeGlowFilter("0 18px 26px rgba(0, 0, 0, 0.48)", glowColor),
        transition: "filter 0.28s ease",
      }}
    >
      {pourEvent?.chem && (
        <div
          key={pourEvent.key}
          style={{
            position: "absolute",
            left: "155px",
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

      <svg width="406" height="318" viewBox="0 0 406 318" style={{ overflow: "visible" }}>
        <defs>
          <clipPath id="paniBeakerInner">
            <path d="M 118 88 L 118 242 Q 118 258 136 258 L 244 258 Q 262 258 262 242 L 262 88 Z" />
          </clipPath>
          <clipPath id="apsFunnelClip">
            <path d="M -5 10 L -15 30 Q -17 44 -4 56 L 4 56 Q 17 44 15 30 L 5 10 Z" />
          </clipPath>

          <linearGradient id="paniGlassWall" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(186, 230, 253, 0.25)" />
            <stop offset="15%" stopColor="rgba(224, 242, 254, 0.06)" />
            <stop offset="84%" stopColor="rgba(15, 23, 42, 0.08)" />
            <stop offset="100%" stopColor="rgba(186, 230, 253, 0.26)" />
          </linearGradient>
          <linearGradient id="paniStandMetal" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="35%" stopColor="#cbd5e1" />
            <stop offset="55%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <linearGradient id="paniStirChassis" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="20%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#090f1d" />
          </linearGradient>
          <linearGradient id="paniChuckSteel" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="50%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>
          <linearGradient id="paniBasePad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="55%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#090f1d" />
          </linearGradient>
          <linearGradient id="paniIceBathWater" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(125, 211, 252, 0.34)" />
            <stop offset="50%" stopColor="rgba(56, 189, 248, 0.42)" />
            <stop offset="100%" stopColor="rgba(2, 132, 199, 0.62)" />
          </linearGradient>
          <linearGradient id="iceCubeGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgba(240, 249, 255, 0.85)" />
            <stop offset="55%" stopColor="rgba(186, 230, 253, 0.52)" />
            <stop offset="100%" stopColor="rgba(56, 189, 248, 0.45)" />
          </linearGradient>

          <linearGradient id="paniClearAnilineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(241, 245, 249, 0.34)" />
            <stop offset="100%" stopColor="rgba(203, 213, 225, 0.46)" />
          </linearGradient>
          <linearGradient id="paniBlueInitGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(56, 189, 248, 0.56)" />
            <stop offset="100%" stopColor="rgba(29, 78, 216, 0.76)" />
          </linearGradient>
          <linearGradient id="paniTealMidGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(13, 148, 136, 0.8)" />
            <stop offset="100%" stopColor="rgba(6, 95, 70, 0.92)" />
          </linearGradient>
          <linearGradient id="paniDarkGreenGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="42%" stopColor="#065f46" />
            <stop offset="100%" stopColor="#022c22" />
          </linearGradient>
        </defs>

        <ellipse cx="196" cy="292" rx="164" ry="6" fill="rgba(0,0,0,0.42)" />
        <rect x="26" y="276" width="340" height="14" rx="5" fill="url(#paniBasePad)" stroke="#475569" strokeWidth="1.2" />
        <line x1="34" y1="278.5" x2="358" y2="278.5" stroke="rgba(226,232,240,0.18)" strokeWidth="1" />
        <rect x="38" y="290" width="16" height="3.5" rx="1.5" fill="#020617" />
        <rect x="338" y="290" width="16" height="3.5" rx="1.5" fill="#020617" />

        <rect x="44" y="14" width="9" height="262" rx="4" fill="url(#paniStandMetal)" stroke="#334155" strokeWidth="0.7" />
        <rect x="37" y="266" width="23" height="10" rx="2.5" fill="#1e293b" stroke="#475569" strokeWidth="1" />

        <rect x="36" y="24" width="24" height="19" rx="4" fill="#1e293b" stroke="#64748b" strokeWidth="1.1" />
        <circle cx="33" cy="33.5" r="4" fill="#334155" stroke="#94a3b8" strokeWidth="0.9" />
        <rect x="60" y="30.5" width="98" height="6" rx="2.5" fill="url(#paniStandMetal)" />

        <g>
          <rect
            x="154"
            y="8"
            width="72"
            height="42"
            rx="8"
            fill="url(#paniStirChassis)"
            stroke={stirring ? "rgba(52, 211, 153, 0.75)" : "#475569"}
            strokeWidth="1.3"
          />
          <path d="M 162 9 L 218 9" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" strokeLinecap="round" />
          <rect x="160" y="14" width="42" height="20" rx="4" fill="#020617" stroke="#1e293b" strokeWidth="0.9" />
          <text x="164" y="22" fill="#64748b" fontSize="5.2" fontWeight="800" letterSpacing="0.06em">
            STIRRER
          </text>
          <text
            x="198"
            y="30.5"
            textAnchor="end"
            fill={stirring ? "#34d399" : "#475569"}
            fontSize="8.2"
            fontWeight="800"
            fontFamily="monospace"
          >
            {stirring ? "220" : "000"}
          </text>
          <text x="164" y="30.5" fill={stirring ? "#10b981" : "#334155"} fontSize="5.2" fontWeight="800">
            RPM
          </text>

          <circle cx="214" cy="24" r="7.5" fill="#0f172a" stroke="#64748b" strokeWidth="1.1" />
          <circle cx="214" cy="24" r="4.5" fill="#334155" />
          <line
            x1="214"
            y1="24"
            x2={stirring ? "218" : "211"}
            y2={stirring ? "20" : "21"}
            stroke={stirring ? "#34d399" : "#94a3b8"}
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <circle cx="164" cy="41.5" r="2.3" fill={stirring ? "#22c55e" : "#475569"} />
          <text x="171" y="43.5" fill="#94a3b8" fontSize="5.8" fontWeight="700">
            {stirring ? "ACTIVE" : "STANDBY"}
          </text>

          <rect x="181" y="50" width="18" height="6" rx="1.5" fill="url(#paniChuckSteel)" stroke="#475569" strokeWidth="0.7" />
          <path d="M 183 56 L 197 56 L 195 63 L 185 63 Z" fill="url(#paniChuckSteel)" stroke="#475569" strokeWidth="0.7" />
        </g>

        <g>
          <rect
            x="306"
            y="126"
            width="92"
            height="68"
            rx="11"
            fill="url(#paniStirChassis)"
            stroke={iceBathActive ? "rgba(56, 189, 248, 0.72)" : "#475569"}
            strokeWidth="1.3"
          />
          <rect x="313" y="133" width="78" height="36" rx="6" fill="#020617" stroke="#1e293b" strokeWidth="0.9" />
          <circle cx="320" cy="141" r="2.2" fill={iceBathActive ? "#38bdf8" : "#64748b"} />
          <text x="326" y="143" fill={iceBathActive ? "#7dd3fc" : "#64748b"} fontSize="6" fontWeight="800" letterSpacing="0.06em">
            {iceBathActive ? "CRYO 0–5°C" : "THERMOCOUPLE"}
          </text>
          <text
            x="386"
            y="162"
            textAnchor="end"
            fill={iceBathActive ? "#38bdf8" : "#cbd5e1"}
            fontSize="14.5"
            fontWeight="800"
            fontFamily="monospace"
          >
            {tempC.toFixed(1)}°C
          </text>

          <rect x="314" y="176" width="76" height="6" rx="3" fill="#0f172a" stroke="#1e293b" strokeWidth="0.7" />
          <rect
            x="314"
            y="176"
            width={Math.min(76, Math.max(8, (tempC / 30) * 76))}
            height="6"
            rx="3"
            fill={iceBathActive ? "#38bdf8" : "#94a3b8"}
            style={{ transition: "width 0.45s ease" }}
          />
          <text x="314" y="190" fill="#64748b" fontSize="5.5" fontWeight="700">0°C</text>
          <text x="390" y="190" textAnchor="end" fill="#64748b" fontSize="5.5" fontWeight="700">30°C</text>

          <path
            d="M 306 148 Q 282 148 278 112 L 270 84 Q 264 76 256 86 L 256 176"
            fill="none"
            stroke="#94a3b8"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line x1="256" y1="90" x2="256" y2="176" stroke="#e2e8f0" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="256" cy="177" r="2.7" fill="#38bdf8" />
        </g>

        {pourEvent && (
          <g key={`stream-${pourEvent.key}`}>
            <path
              d={`M 155 54 Q 160 100 164 ${Math.max(118, liquidTopY + 4)}`}
              fill="none"
              stroke={pourEvent.pourColor}
              strokeWidth="5.2"
              strokeLinecap="round"
              style={{ transformOrigin: "155px 54px", animation: "pourStreamFall 1.15s ease-in-out forwards" }}
            />
            <path
              d={`M 155 54 Q 160 100 164 ${Math.max(118, liquidTopY + 4)}`}
              fill="none"
              stroke="rgba(255, 255, 255, 0.5)"
              strokeWidth="1.6"
              strokeLinecap="round"
              style={{ transformOrigin: "155px 54px", animation: "pourStreamFall 1.15s ease-in-out forwards" }}
            />
            <ellipse
              cx="164"
              cy={Math.max(118, liquidTopY + 2)}
              rx="14"
              ry="3.5"
              fill="none"
              stroke={pourEvent.pourColor}
              strokeWidth="2"
              style={{
                transformOrigin: `164px ${Math.max(118, liquidTopY + 2)}px`,
                animation: "pourSplashRipple 0.75s ease-out 0.32s forwards",
                opacity: 0,
              }}
            />
          </g>
        )}

        {showApsFunnel && (
          <g>
            <line x1="226" y1="36" x2="246" y2="36" stroke="#64748b" strokeWidth="3" strokeLinecap="round" />
            <g transform="translate(238, 4)">
              <path d="M -5 0 L 5 0 L 7 4 L 4 10 L -4 10 L -7 4 Z" fill="rgba(224,242,254,0.34)" stroke="#cbd5e1" strokeWidth="1" />
              <rect x="-5.5" y="9" width="11" height="3" rx="1" fill="#475569" />

              <path
                d="M -5 11 L -15 30 Q -17 44 -4 56 L -2.4 76 L 2.4 76 L 4 56 Q 17 44 15 30 L 5 11 Z"
                fill="rgba(186, 230, 253, 0.14)"
                stroke="rgba(224, 242, 254, 0.78)"
                strokeWidth="1.25"
                strokeLinejoin="round"
              />

              <g clipPath="url(#apsFunnelClip)">
                <rect
                  x="-18"
                  y={16 + progress * 34}
                  width="36"
                  height="44"
                  fill="rgba(125, 211, 252, 0.62)"
                  style={{ transition: "y 0.2s linear" }}
                />
                <ellipse
                  cx="0"
                  cy={16 + progress * 34}
                  rx="14"
                  ry="2.2"
                  fill="rgba(224, 242, 254, 0.75)"
                />
              </g>

              <path d="M -11 29 Q -13 38 -6 48" fill="none" stroke="rgba(255,255,255,0.42)" strokeWidth="1.5" strokeLinecap="round" />
              {[24, 32, 40, 48].map((gy) => (
                <line key={gy} x1="4" y1={gy} x2="9" y2={gy} stroke="rgba(226,232,240,0.6)" strokeWidth="0.8" />
              ))}

              <rect x="-6.5" y="59" width="13" height="5.5" rx="2" fill="#e2e8f0" stroke="#64748b" strokeWidth="0.8" />
              <rect x="5" y="57.5" width="7" height="8.5" rx="2" fill="#0284c7" stroke="#7dd3fc" strokeWidth="0.8" />
              <circle cx="-6" cy="61.7" r="2.2" fill="#94a3b8" />
            </g>

            {[0, 0.34, 0.68].map((delaySec, idx) => (
              <g key={idx} transform="translate(238, 81)">
                <g
                  style={{
                    opacity: 0,
                    transformOrigin: "0px 0px",
                    animation: `apsDropFall 1.02s cubic-bezier(0.45, 0.05, 0.55, 0.95) ${delaySec}s infinite`,
                  }}
                >
                  <path
                    d="M 0 0 C 0 0, -3.4 5.5, -3.4 7.8 A 3.4 3.4 0 0 0 3.4 7.8 C 3.4 5.5, 0 0, 0 0 Z"
                    fill="#7dd3fc"
                    stroke="#f0f9ff"
                    strokeWidth="0.7"
                  />
                  <circle cx="-1" cy="7.2" r="0.95" fill="#ffffff" />
                </g>
              </g>
            ))}

            <rect x="262" y="26" width="112" height="22" rx="7" fill="rgba(8, 47, 73, 0.92)" stroke="rgba(56, 189, 248, 0.58)" strokeWidth="1" />
            <text x="318" y="40" textAnchor="middle" fill="#bae6fd" fontSize="7.6" fontWeight="800">
              APS Dropping Funnel (50 mL)
            </text>
          </g>
        )}

        <g
          style={{
            opacity: iceBathActive ? 1 : 0,
            transform: iceBathActive ? "translateY(0px)" : "translateY(26px)",
            transition: "all 0.55s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <path
            d="M 74 174 L 82 262 Q 84 276 102 276 L 278 276 Q 296 276 298 262 L 306 174 Z"
            fill="rgba(186, 230, 253, 0.08)"
            stroke="rgba(125, 211, 252, 0.55)"
            strokeWidth="1.7"
          />
        </g>

        <path
          d="M 108 80 Q 116 82 118 90 L 118 242 Q 118 260 136 260 L 244 260 Q 262 260 262 242 L 262 90 Q 264 82 270 80"
          fill="url(#paniGlassWall)"
          stroke={isDragOver ? "#38bdf8" : polymerized ? "rgba(52, 211, 153, 0.78)" : "rgba(186, 230, 253, 0.62)"}
          strokeWidth={isDragOver ? "2.4" : "2"}
          strokeLinejoin="round"
        />

        <g clipPath="url(#paniBeakerInner)">
          {liquidHeight > 0 && (
            <rect
              x="118"
              y={liquidTopY}
              width="144"
              height={liquidHeight}
              fill={liquidFill}
              style={{
                transition: "y 0.75s cubic-bezier(0.22, 1, 0.36, 1), height 0.75s cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />
          )}

          {stirring &&
            progress > 0.22 &&
            [136, 158, 182, 206, 228, 246].map((px, i) => (
              <circle
                key={px}
                cx={px}
                cy={232 - (i % 3) * 18}
                r={2.4 + (i % 2)}
                fill="#34d399"
                opacity="0.6"
                style={{ animation: `flocSwirl 1.25s ease-in-out ${(i * 0.2).toFixed(2)}s infinite` }}
              />
            ))}

          {precipitateH > 2 && (
            <path
              d={`M 118 258 L 118 ${256 - precipitateH * 0.7}
                  Q 152 ${256 - precipitateH * 1.05} 190 ${256 - precipitateH * 0.92}
                  Q 228 ${256 - precipitateH * 1.08} 262 ${256 - precipitateH * 0.72}
                  L 262 258 Z`}
              fill="#022c22"
              stroke="rgba(52, 211, 153, 0.5)"
              strokeWidth="1.2"
            />
          )}

          {liquidHeight > 0 && (
            <>
              <ellipse
                cx="190"
                cy={liquidTopY}
                rx="71"
                ry={stirring ? "6.5" : "4.8"}
                fill={progress > 0.45 ? "rgba(52, 211, 153, 0.44)" : "rgba(224, 242, 254, 0.44)"}
                style={{ transition: "cy 0.75s cubic-bezier(0.22, 1, 0.36, 1)" }}
              />
              {stirring && (
                <ellipse
                  cx="190"
                  cy={liquidTopY + 1}
                  rx="32"
                  ry="3.8"
                  fill="none"
                  stroke="rgba(167, 243, 208, 0.68)"
                  strokeWidth="1.3"
                  style={{
                    transformOrigin: `190px ${liquidTopY + 1}px`,
                    animation: "vortexPulse 0.85s ease-out infinite",
                  }}
                />
              )}
              {showApsFunnel && (
                <ellipse
                  cx="238"
                  cy={liquidTopY + 1}
                  rx="8"
                  ry="2.2"
                  fill="none"
                  stroke="#bae6fd"
                  strokeWidth="1.2"
                  style={{
                    transformOrigin: `238px ${liquidTopY + 1}px`,
                    animation: "vortexPulse 1.02s ease-out infinite",
                  }}
                />
              )}
            </>
          )}
        </g>

        <g style={{ opacity: stirring ? 1 : 0.38, transition: "opacity 0.35s ease" }}>
          <line x1="190" y1="62" x2="190" y2="236" stroke="rgba(224, 242, 254, 0.9)" strokeWidth="5" strokeLinecap="round" />
          <line x1="188.5" y1="62" x2="188.5" y2="236" stroke="rgba(255, 255, 255, 0.7)" strokeWidth="1.5" strokeLinecap="round" />
          <g style={{ transformOrigin: "190px 233px", animation: stirring ? "paddleSpin 0.48s linear infinite" : "none" }}>
            <rect x="158" y="228" width="64" height="10.5" rx="5.2" fill="rgba(224, 242, 254, 0.78)" stroke="#bae6fd" strokeWidth="1.2" />
            <circle cx="190" cy="233.2" r="2.8" fill="#f0f9ff" />
          </g>
        </g>

        <path d="M 124 94 L 132 94 L 132 242 Q 126 240 124 234 Z" fill="rgba(255, 255, 255, 0.12)" />
        <path d="M 251 98 L 256 98 L 256 238 L 251 238 Z" fill="rgba(186, 230, 253, 0.09)" />
        <ellipse cx="190" cy="82" rx="76" ry="5.5" fill="none" stroke="rgba(224, 242, 254, 0.56)" strokeWidth="1.5" />
        {[114, 148, 182, 216].map((y, idx) => (
          <g key={y}>
            <line x1="120" y1={y} x2="130" y2={y} stroke="rgba(226, 232, 240, 0.55)" strokeWidth="1.1" />
            <text x="134" y={y + 3} fill="rgba(226, 232, 240, 0.55)" fontSize="7.2" fontWeight="700" fontFamily="monospace">
              {200 - idx * 50}
            </text>
          </g>
        ))}

        <g
          style={{
            opacity: iceBathActive ? 1 : 0,
            transform: iceBathActive ? "translateY(0px)" : "translateY(26px)",
            transition: "all 0.55s cubic-bezier(0.22, 1, 0.36, 1)",
            pointerEvents: "none",
          }}
        >
          <path
            d="M 78 192 L 84 262 Q 86 274 102 274 L 278 274 Q 294 274 296 262 L 302 192 Z"
            fill="url(#paniIceBathWater)"
            opacity="0.58"
          />
          <ellipse cx="190" cy="192" rx="112" ry="6" fill="rgba(186, 230, 253, 0.25)" />

          {[
            { x: 88, y: 194, r: -14, s: 1 },
            { x: 102, y: 218, r: 12, s: 0.92 },
            { x: 92, y: 242, r: -8, s: 0.88 },
            { x: 266, y: 194, r: 16, s: 1 },
            { x: 262, y: 220, r: -14, s: 0.92 },
            { x: 270, y: 242, r: 10, s: 0.88 },
          ].map((cube, idx) => (
            <g
              key={idx}
              transform={`translate(${cube.x}, ${cube.y}) rotate(${cube.r}) scale(${cube.s})`}
              style={{ animation: `iceBob 3.1s ease-in-out ${(idx * 0.45).toFixed(2)}s infinite` }}
            >
              <rect
                x="0"
                y="0"
                width="20"
                height="18"
                rx="4.5"
                fill="url(#iceCubeGrad)"
                stroke="#f0f9ff"
                strokeWidth="1.1"
              />
              <path d="M 3.5 3.5 L 13 3.5 L 6 12 Z" fill="rgba(255, 255, 255, 0.58)" />
              <line x1="14" y1="13" x2="17" y2="10" stroke="rgba(255, 255, 255, 0.42)" strokeWidth="1" strokeLinecap="round" />
            </g>
          ))}

          {[96, 282].map((mx, i) => (
            <path
              key={mx}
              d={`M ${mx} 176 Q ${mx - 6} 164 ${mx + 3} 152`}
              fill="none"
              stroke="rgba(224, 242, 254, 0.45)"
              strokeWidth="2"
              strokeLinecap="round"
              style={{ animation: `vaporRise 2.6s ease-in-out ${i * 0.9}s infinite` }}
            />
          ))}

          <ellipse cx="190" cy="174" rx="116" ry="8.5" fill="none" stroke="rgba(186, 230, 253, 0.68)" strokeWidth="1.6" />
          <rect x="148" y="259" width="84" height="12.5" rx="4" fill="rgba(8, 47, 73, 0.88)" stroke="rgba(125,211,252,0.55)" strokeWidth="0.9" />
          <text x="190" y="267.8" textAnchor="middle" fill="#bae6fd" fontSize="6.6" fontWeight="800" letterSpacing="0.06em">
            ICE BATH (0–5°C)
          </text>
        </g>

        <text x="196" y="310" textAnchor="middle" fill={polymerized ? "#34d399" : "#94a3b8"} fontSize="9.8" fontWeight="800">
          {polymerized
            ? "Dark Green Polyaniline (Emeraldine Salt) Formed"
            : totalVolMl === 0
            ? "250 mL Beaker (Add 1 M HCl & Aniline from Stockroom)"
            : `250 mL Reaction Beaker • ${totalVolMl.toFixed(1)} mL Mixture`}
        </text>
      </svg>
    </div>
  );
}

/* ==================== STAGE 2: HIGH-FIDELITY CONICAL FLASK FILTRATION & LAB OVEN ==================== */

function FiltrationAndOvenApparatus({
  filtered,
  filteringAnim,
  washed,
  washingAnim,
  ovenDrying,
  ovenTempC,
  dried,
}) {
  const filtrateLevel = washed ? 48 : washingAnim ? 42 : filtered ? 30 : filteringAnim ? 22 : 0;
  const filtrateTopY = 268 - filtrateLevel;
  const showFilterCake = (filtered || filteringAnim || washed || washingAnim) && !ovenDrying && !dried;

  const glowColor = dried
    ? "rgba(52, 211, 153, 0.45)"
    : ovenDrying
    ? "rgba(251, 146, 60, 0.48)"
    : filteringAnim || washingAnim
    ? "rgba(56, 189, 248, 0.42)"
    : "rgba(0, 0, 0, 0)";

  return (
    <div
      style={{
        width: "414px",
        height: "316px",
        filter: makeGlowFilter("0 18px 26px rgba(0, 0, 0, 0.48)", glowColor),
        transition: "filter 0.28s ease",
      }}
    >
      <svg width="414" height="316" viewBox="0 0 414 316" style={{ overflow: "visible" }}>
        <defs>
          <clipPath id="hqErlenmeyerClip">
            <path d="M 67 166 L 67 188 L 32 254 Q 28 268 44 268 L 116 268 Q 132 268 128 254 L 93 188 L 93 166 Z" />
          </clipPath>

          <linearGradient id="workupGlass" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(186,230,253,0.28)" />
            <stop offset="18%" stopColor="rgba(224,242,254,0.06)" />
            <stop offset="82%" stopColor="rgba(15,23,42,0.08)" />
            <stop offset="100%" stopColor="rgba(186,230,253,0.28)" />
          </linearGradient>
          <linearGradient id="workupRod" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="45%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <linearGradient id="filterPaperGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="50%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <linearGradient id="ovenSteelBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="18%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#090f1d" />
          </linearGradient>
          <linearGradient id="ovenDoorGlass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgba(255,255,255,0.08)" />
            <stop offset="50%" stopColor="rgba(15,23,42,0.12)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.04)" />
          </linearGradient>
          <radialGradient id="ovenHeatGlow" cx="50%" cy="62%" r="68%">
            <stop offset="0%" stopColor="rgba(251, 146, 60, 0.36)" />
            <stop offset="65%" stopColor="rgba(234, 88, 12, 0.16)" />
            <stop offset="100%" stopColor="rgba(2, 6, 23, 0.92)" />
          </radialGradient>
          <linearGradient id="washBottleGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(224,242,254,0.45)" />
            <stop offset="50%" stopColor="rgba(248,250,252,0.75)" />
            <stop offset="100%" stopColor="rgba(186,230,253,0.42)" />
          </linearGradient>
        </defs>

        <ellipse cx="207" cy="288" rx="194" ry="5.5" fill="rgba(0,0,0,0.4)" />
        <rect x="12" y="274" width="390" height="12" rx="5" fill="#1e293b" stroke="#475569" strokeWidth="1.1" />

        <g transform="translate(16, 0)">
          <rect x="10" y="54" width="7.5" height="220" rx="3.5" fill="url(#workupRod)" />
          <rect x="6" y="106" width="16" height="12" rx="2.5" fill="#1e293b" stroke="#64748b" strokeWidth="0.9" />
          <rect x="22" y="109.5" width="34" height="4.5" rx="2" fill="url(#workupRod)" />
          <ellipse cx="80" cy="112" rx="28" ry="4.5" fill="none" stroke="#94a3b8" strokeWidth="2.4" />

          <g clipPath="url(#hqErlenmeyerClip)">
            {filtrateLevel > 0 && (
              <>
                <rect
                  x="24"
                  y={filtrateTopY}
                  width="112"
                  height={filtrateLevel + 4}
                  fill={washed ? "rgba(186, 230, 253, 0.34)" : "rgba(16, 185, 129, 0.32)"}
                  style={{ transition: "y 0.8s ease, height 0.8s ease, fill 0.6s ease" }}
                />
                <ellipse
                  cx="80"
                  cy={filtrateTopY}
                  rx={24 + (filtrateLevel / 48) * 18}
                  ry="3.6"
                  fill={washed ? "rgba(224, 242, 254, 0.55)" : "rgba(110, 231, 183, 0.52)"}
                  style={{ transition: "cy 0.8s ease" }}
                />
                {(filteringAnim || washingAnim) && (
                  <ellipse
                    cx="80"
                    cy={filtrateTopY}
                    rx="10"
                    ry="2.2"
                    fill="none"
                    stroke="#e0f2fe"
                    strokeWidth="1.2"
                    style={{
                      transformOrigin: `80px ${filtrateTopY}px`,
                      animation: "vortexPulse 0.78s ease-out infinite",
                    }}
                  />
                )}
              </>
            )}
          </g>

          <path
            d="M 63 156 Q 66 158 67 166 L 67 188 L 32 254 Q 28 268 44 268 L 116 268 Q 132 268 128 254 L 93 188 L 93 166 Q 94 158 97 156"
            fill="url(#workupGlass)"
            stroke="rgba(186,230,253,0.68)"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <ellipse cx="80" cy="156" rx="17" ry="3.2" fill="none" stroke="rgba(224,242,254,0.75)" strokeWidth="1.5" />
          <path d="M 69 190 L 42 250 Q 40 256 46 258 L 52 258 L 73 192 Z" fill="rgba(255,255,255,0.11)" />
          {[208, 224, 240, 256].map((gy, idx) => (
            <g key={gy}>
              <line x1={82 + idx * 4} y1={gy} x2={90 + idx * 4} y2={gy} stroke="rgba(226,232,240,0.52)" strokeWidth="0.9" />
              <text x={93 + idx * 4} y={gy + 2.5} fill="rgba(226,232,240,0.48)" fontSize="6" fontWeight="700" fontFamily="monospace">
                {200 - idx * 50}
              </text>
            </g>
          ))}

          <path
            d="M 38 92 L 122 92 L 85.5 142 L 85.5 186 L 74.5 191 L 74.5 142 Z"
            fill="url(#workupGlass)"
            stroke="rgba(224,242,254,0.72)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <ellipse cx="80" cy="92" rx="42" ry="5" fill="rgba(186,230,253,0.1)" stroke="rgba(224,242,254,0.72)" strokeWidth="1.3" />

          <path d="M 44 93 L 116 93 L 80 139 Z" fill="url(#filterPaperGrad)" stroke="#cbd5e1" strokeWidth="0.9" />
          <line x1="60" y1="94" x2="80" y2="138" stroke="rgba(148,163,184,0.55)" strokeWidth="0.9" />
          <line x1="80" y1="94" x2="80" y2="138" stroke="rgba(148,163,184,0.45)" strokeWidth="0.9" />
          <line x1="100" y1="94" x2="80" y2="138" stroke="rgba(148,163,184,0.55)" strokeWidth="0.9" />

          {showFilterCake && (
            <path
              d="M 57 110 Q 80 99 103 110 L 80 138 Z"
              fill={washed ? "#047857" : "#022c22"}
              stroke="#34d399"
              strokeWidth="0.95"
              style={{ transition: "fill 0.6s ease" }}
            />
          )}

          {filteringAnim && (
            <g>
              <g style={{ transformOrigin: "64px 54px", animation: "workupStreamIn 0.28s ease-out forwards" }}>
                <path d="M 62 54 Q 73 74 78.2 109 L 81.8 109 Q 77.5 72 67.5 54 Z" fill="#065f46" />
                <path
                  d="M 64.5 55 Q 75 74 79.8 108"
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  opacity="0.65"
                  strokeDasharray="12 10"
                  style={{ animation: "fluidFlowSheen 0.45s linear infinite" }}
                />
                <ellipse
                  cx="80"
                  cy="108"
                  rx="13"
                  ry="3"
                  fill="rgba(16, 185, 129, 0.42)"
                  stroke="#6ee7b7"
                  strokeWidth="0.9"
                  style={{ transformOrigin: "80px 108px", animation: "vortexPulse 0.75s ease-out infinite" }}
                />
              </g>

              <g transform="translate(64, 54) rotate(58)">
                <defs>
                  <clipPath id="slurryPourBeakerClip">
                    <path d="M -34 2 L -34 38 Q -34 44 -28 44 L -8 44 Q -2 44 -2 38 L -2 2 Z" />
                  </clipPath>
                </defs>
                <g clipPath="url(#slurryPourBeakerClip)">
                  <path d="M -38 36 L 6 -6 L 6 50 L -38 50 Z" fill="#065f46" />
                  <line x1="-32" y1="30" x2="2" y2="-2" stroke="#34d399" strokeWidth="1.2" opacity="0.7" />
                </g>
                <path
                  d="M -36 0 L -34 38 Q -34 44 -28 44 L -8 44 Q -2 44 -2 38 L -2 4 Q -1 1 1 0"
                  fill="url(#workupGlass)"
                  stroke="rgba(186,230,253,0.78)"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                <line x1="-30" y1="6" x2="-30" y2="36" stroke="rgba(255,255,255,0.28)" strokeWidth="1.4" strokeLinecap="round" />
              </g>
            </g>
          )}

          {washingAnim && (
            <g>
              <g style={{ transformOrigin: "114px 37px", animation: "workupStreamIn 0.25s ease-out forwards" }}>
                <path d="M 114 37 Q 88 46 80 107" fill="none" stroke="rgba(125, 211, 252, 0.78)" strokeWidth="3.8" strokeLinecap="round" />
                <path
                  d="M 114 37 Q 88 46 80 107"
                  fill="none"
                  stroke="rgba(240, 249, 255, 0.85)"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeDasharray="10 8"
                  style={{ animation: "fluidFlowSheen 0.32s linear infinite" }}
                />
                <ellipse
                  cx="80"
                  cy="107"
                  rx="11"
                  ry="2.6"
                  fill="none"
                  stroke="#bae6fd"
                  strokeWidth="1.1"
                  style={{ transformOrigin: "80px 107px", animation: "vortexPulse 0.65s ease-out infinite" }}
                />
              </g>

              <g transform="translate(136, 42) rotate(-26)">
                <rect x="-12" y="0" width="24" height="38" rx="6" fill="url(#washBottleGrad)" stroke="#bae6fd" strokeWidth="1.1" />
                <rect x="-10" y="14" width="20" height="22" rx="4" fill="rgba(56, 189, 248, 0.38)" />
                <rect x="-7" y="-7" width="14" height="7" rx="2" fill="#0284c7" stroke="#7dd3fc" strokeWidth="0.8" />
                <path d="M 0 -7 L 0 -14 Q -4 -18 -18 -14" fill="none" stroke="#e0f2fe" strokeWidth="2.2" strokeLinecap="round" />
              </g>

              <rect x="82" y="6" width="90" height="18" rx="6" fill="rgba(8,47,73,0.92)" stroke="#38bdf8" strokeWidth="0.9" />
              <text x="127" y="18" textAnchor="middle" fill="#bae6fd" fontSize="7.4" fontWeight="800">
                H₂O + Ethanol Wash
              </text>
            </g>
          )}

          {(filteringAnim || washingAnim) && (
            <g>
              <line
                x1="80"
                y1="187"
                x2="80"
                y2={Math.max(198, filtrateTopY - 2)}
                stroke={washingAnim ? "rgba(186, 230, 253, 0.45)" : "rgba(110, 231, 183, 0.42)"}
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              {[0, 0.28, 0.56].map((delaySec, idx) => (
                <g key={idx} transform="translate(80, 188)">
                  <g
                    style={{
                      opacity: 0,
                      transformOrigin: "0px 0px",
                      animation: `filtrateDrip 0.84s cubic-bezier(0.42, 0, 0.58, 1) ${delaySec}s infinite`,
                    }}
                  >
                    <path
                      d="M 0 0 C 0 0, -2.9 4.8, -2.9 6.8 A 2.9 2.9 0 0 0 2.9 6.8 C 2.9 4.8, 0 0, 0 0 Z"
                      fill={washingAnim ? "#bae6fd" : "#34d399"}
                      stroke="rgba(255,255,255,0.65)"
                      strokeWidth="0.55"
                    />
                    <circle cx="-0.9" cy="6.2" r="0.8" fill="#ffffff" />
                  </g>
                </g>
              ))}
            </g>
          )}

          <text x="80" y="302" textAnchor="middle" fill="#94a3b8" fontSize="9.2" fontWeight="800">
            Erlenmeyer Filtration &amp; Wash
          </text>
        </g>

        <g transform="translate(206, 60)">
          <rect x="14" y="212" width="18" height="4" rx="1.5" fill="#020617" />
          <rect x="154" y="212" width="18" height="4" rx="1.5" fill="#020617" />

          <rect
            x="0"
            y="0"
            width="186"
            height="212"
            rx="14"
            fill="url(#ovenSteelBody)"
            stroke={ovenDrying ? "rgba(251, 146, 60, 0.8)" : "#475569"}
            strokeWidth="1.6"
          />
          <line x1="12" y1="2" x2="174" y2="2" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" />

          <rect x="11" y="11" width="164" height="44" rx="8" fill="#020617" stroke="#1e293b" strokeWidth="1" />
          <text x="19" y="22" fill="#64748b" fontSize="6.2" fontWeight="800" letterSpacing="0.08em">
            HOT AIR OVEN • PID
          </text>

          <text x="19" y="34" fill="#94a3b8" fontSize="6" fontWeight="800">PV</text>
          <text
            x="33"
            y="37"
            fill={ovenDrying || dried ? "#fb923c" : "#38bdf8"}
            fontSize="12.5"
            fontWeight="800"
            fontFamily="monospace"
          >
            {ovenTempC.toFixed(1)}°C
          </text>
          <text x="19" y="48" fill="#64748b" fontSize="6" fontWeight="700">SV  70.0°C</text>

          <circle cx="122" cy="28" r="2.8" fill={ovenDrying ? "#fb923c" : "#334155"} />
          <text x="128" y="30" fill={ovenDrying ? "#fed7aa" : "#64748b"} fontSize="5.8" fontWeight="800">HEAT</text>
          <circle cx="122" cy="41" r="2.8" fill={ovenDrying || dried ? "#22c55e" : "#334155"} />
          <text x="128" y="43" fill={ovenDrying || dried ? "#86efac" : "#64748b"} fontSize="5.8" fontWeight="800">FAN</text>
          {[154, 159, 164].map((lx) => (
            <line key={lx} x1={lx} y1="22" x2={lx} y2="46" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
          ))}

          <rect x="12" y="63" width="162" height="136" rx="10" fill="#0f172a" stroke="#475569" strokeWidth="1.2" />
          <rect x="9" y="78" width="4" height="16" rx="1.5" fill="#94a3b8" />
          <rect x="9" y="166" width="4" height="16" rx="1.5" fill="#94a3b8" />
          <rect x="163" y="108" width="5" height="44" rx="2.5" fill="url(#workupRod)" />

          <rect
            x="21"
            y="73"
            width="135"
            height="116"
            rx="7"
            fill={ovenDrying ? "url(#ovenHeatGlow)" : "#050b16"}
            stroke="#334155"
            strokeWidth="1.2"
          />

          <rect x="29" y="152" width="119" height="5.5" rx="2" fill="#475569" />
          {[38, 54, 70, 86, 102, 118, 134].map((sx) => (
            <circle key={sx} cx={sx} cy="154.7" r="1.1" fill="#0f172a" />
          ))}

          {ovenDrying && (
            <path
              d="M 38 178 Q 52 172 66 178 T 94 178 T 122 178 T 140 178"
              fill="none"
              stroke="#fb923c"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          )}

          {(ovenDrying || dried) && (
            <g>
              <ellipse cx="88" cy="148" rx="44" ry="7" fill="rgba(186,230,253,0.16)" stroke="rgba(186,230,253,0.58)" strokeWidth="1" />
              <path
                d="M 55 146 Q 68 122 88 119 Q 108 122 121 146 Q 88 153 55 146 Z"
                fill={dried ? "#047857" : "#022c22"}
                stroke="#34d399"
                strokeWidth="1.1"
                style={{ transition: "fill 0.8s ease" }}
              />
            </g>
          )}

          {ovenDrying &&
            [66, 88, 110].map((vx, i) => (
              <path
                key={vx}
                d={`M ${vx} 114 Q ${vx - 5} 100 ${vx + 3} 86`}
                fill="none"
                stroke="#fed7aa"
                strokeWidth="2"
                strokeLinecap="round"
                style={{ animation: `vaporRise 1.5s ease-in-out ${(i * 0.35).toFixed(2)}s infinite` }}
              />
            ))}

          {!ovenDrying && !dried && (
            <text x="88" y="128" textAnchor="middle" fill="#64748b" fontSize="8.8" fontWeight="700">
              Chamber Standby
            </text>
          )}

          <rect x="21" y="73" width="135" height="116" rx="7" fill="url(#ovenDoorGlass)" pointerEvents="none" />

          <text x="93" y="242" textAnchor="middle" fill={dried ? "#34d399" : "#94a3b8"} fontSize="9.2" fontWeight="800">
            {dried ? "Dried to Constant Weight" : "Hot Air Oven (60–80°C)"}
          </text>
        </g>
      </svg>
    </div>
  );
}

/* ==================== MAIN EXP-11A BENCH COMPONENT ==================== */

export default function PolyanilineSynthesisBench({
  exp11aState,
  onChangeExp11AState,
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
  const [displayedVolMl, setDisplayedVolMl] = useState(exp11aState.totalVolMl);

  const stageWrapRef = useRef(null);
  const tickRef = useRef(null);
  const zoomTimerRef = useRef(null);
  const workupTimerRef = useRef(null);
  const ovenIntervalRef = useRef(null);

  const progress = Math.min(1, exp11aState.elapsedSimMin / SIM_STIR_MIN);
  const results = computeExp11AResults(exp11aState);
  const showInspector = Boolean(exp11aState.dried);

  useEffect(() => {
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
      if (zoomTimerRef.current) clearTimeout(zoomTimerRef.current);
      if (workupTimerRef.current) clearTimeout(workupTimerRef.current);
      if (ovenIntervalRef.current) clearInterval(ovenIntervalRef.current);
    };
  }, []);

  useEffect(() => {
    if (exp11aState.totalVolMl === 0 || !exp11aState.pourEvent) {
      setDisplayedVolMl(exp11aState.totalVolMl);
      return;
    }
    const t = setTimeout(() => setDisplayedVolMl(exp11aState.totalVolMl), 380);
    return () => clearTimeout(t);
  }, [exp11aState.totalVolMl, exp11aState.pourEvent?.key]);

  useEffect(() => {
    if (exp11aState?.notice?.text) flashWarning(exp11aState.notice.text);
  }, [exp11aState?.notice?.id]);

  useEffect(() => {
    if (!exp11aState.pourEvent) return;
    const t = setTimeout(() => {
      onChangeExp11AState((prev) => ({ ...prev, pourEvent: null }));
    }, 1150);
    return () => clearTimeout(t);
  }, [exp11aState.pourEvent?.key, onChangeExp11AState]);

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
    if (!exp11aState.stirring || exp11aState.polymerized) {
      if (tickRef.current) {
        clearInterval(tickRef.current);
        tickRef.current = null;
      }
      return;
    }

    const TICK_MS = 100;
    const simStepMin = (SIM_STIR_MIN / REAL_STIR_MS) * TICK_MS;

    tickRef.current = setInterval(() => {
      onChangeExp11AState((prev) => {
        if (!prev.stirring || prev.polymerized) return prev;
        const nextMin = Math.min(SIM_STIR_MIN, prev.elapsedSimMin + simStepMin);
        const p = nextMin / SIM_STIR_MIN;
        const nextTemp = Number((2.2 + 1.6 * Math.sin(p * Math.PI)).toFixed(1));
        const done = nextMin >= SIM_STIR_MIN;
        return {
          ...prev,
          elapsedSimMin: nextMin,
          temperatureC: nextTemp,
          polymerized: done,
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
  }, [exp11aState.stirring, exp11aState.polymerized, onChangeExp11AState]);

  const handlePlaceInIceBath = () => {
    if (!exp11aState.added.hcl || !exp11aState.added.aniline) {
      flashWarning("Add 50 mL 1 M HCl and 1 mL Aniline from Stockroom first.");
      return;
    }
    onChangeExp11AState((prev) => ({
      ...prev,
      iceBathActive: true,
      temperatureC: 2.4,
      notice: null,
    }));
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
      onChangeExp11AState((prev) => applyExp11AReagent(prev, chem));
    }
  };

  const handleFilterPrecipitate = () => {
    if (exp11aState.filteringAnim || exp11aState.filtered) return;
    onChangeExp11AState((prev) => ({ ...prev, filteringAnim: true }));
    workupTimerRef.current = setTimeout(() => {
      onChangeExp11AState((prev) => ({ ...prev, filteringAnim: false, filtered: true }));
    }, 2000);
  };

  const handleWashPolymer = () => {
    if (!exp11aState.filtered || exp11aState.washingAnim || exp11aState.washed) return;
    onChangeExp11AState((prev) => ({ ...prev, washingAnim: true }));
    workupTimerRef.current = setTimeout(() => {
      onChangeExp11AState((prev) => ({ ...prev, washingAnim: false, washed: true }));
    }, 2000);
  };

  const handleDryInOven = () => {
    if (!exp11aState.washed || exp11aState.ovenDrying || exp11aState.dried) return;
    onChangeExp11AState((prev) => ({ ...prev, ovenDrying: true, ovenTempC: 28.0 }));

    let step = 0;
    const totalSteps = 26;
    if (ovenIntervalRef.current) clearInterval(ovenIntervalRef.current);
    ovenIntervalRef.current = setInterval(() => {
      step += 1;
      const t = Math.min(1, step / totalSteps);
      const nextTemp = Number((25.0 + 45.0 * (1 - Math.pow(1 - t, 2))).toFixed(1));
      if (step >= totalSteps) {
        clearInterval(ovenIntervalRef.current);
        ovenIntervalRef.current = null;
        onChangeExp11AState((prev) => ({
          ...prev,
          ovenDrying: false,
          dried: true,
          ovenTempC: 70.0,
        }));
      } else {
        onChangeExp11AState((prev) => ({ ...prev, ovenTempC: nextTemp }));
      }
    }, 100);
  };

  const handleLogResult = () => {
    if (!exp11aState.dried) {
      flashWarning("Complete filtration, washing, and oven drying (60–80°C) before logging the result.");
      return;
    }
    onChangeExp11AState((prev) => ({ ...prev, loggedResult: true }));
  };

  const handleFullReset = () => {
    if (tickRef.current) clearInterval(tickRef.current);
    if (workupTimerRef.current) clearTimeout(workupTimerRef.current);
    if (ovenIntervalRef.current) clearInterval(ovenIntervalRef.current);
    if (onReset) {
      onReset();
    } else {
      onChangeExp11AState(createInitialExp11AState());
    }
  };

  // Chronological step hint
  let guideText = "";
  if (!exp11aState.added.hcl) {
    guideText = "Step 1: Add 50 mL of 1 M HCl from the Lab Stockroom into the beaker.";
  } else if (!exp11aState.added.aniline) {
    guideText = "Step 2: Add 1.0 mL Aniline from Stockroom to form the acidic aniline solution.";
  } else if (!exp11aState.iceBathActive) {
    guideText = 'Step 3: Click "Cool in Ice Bath (0–5°C)" to chill the reaction mixture.';
  } else if (!exp11aState.added.aps) {
    guideText = "Step 4: Add APS Oxidizer (2.5 g / 50 mL) from Stockroom for dropwise polymerization.";
  } else if (exp11aState.stirring) {
    guideText = "Oxidative polymerization running at 0–5°C — expand PANI Zoom to observe Emeraldine Salt!";
  } else if (exp11aState.polymerized && exp11aState.stage === "synthesis") {
    guideText = 'Step 5: Dark green PANI precipitate formed! Click "Proceed to Filtration & Oven Drying".';
  } else if (!exp11aState.filtered) {
    guideText = 'Step 6: Click "Filter Dark Green Polymer" to separate PANI using filter paper.';
  } else if (!exp11aState.washed) {
    guideText = 'Step 7: Click "Wash with Distilled Water & Ethanol" to remove excess acid/oxidant.';
  } else if (!exp11aState.dried) {
    guideText = 'Step 8: Click "Dry in Hot Air Oven (70°C)" to obtain dry dark green PANI powder.';
  } else if (!exp11aState.loggedResult) {
    guideText = 'Step 9: Dry PANI powder ready! Click "Log Dark Green PANI Result" on the bottom bar.';
  } else {
    guideText = "Practical complete — Conducting Dark Green Polyaniline (Emeraldine Salt) verified!";
  }

  const awaitingReagent =
    exp11aState.stage === "synthesis" &&
    (!exp11aState.added.hcl ||
      !exp11aState.added.aniline ||
      (exp11aState.iceBathActive && !exp11aState.added.aps));

  const totalMins = Math.round(exp11aState.elapsedSimMin);
  const hh = String(Math.floor(totalMins / 60)).padStart(2, "0");
  const mm = String(totalMins % 60).padStart(2, "0");

  const completionPopup = exp11aState.loggedResult
    ? {
        id: "exp11a-done",
        title: "Dark Green Polyaniline (PANI) Synthesized",
        subtitle: "Conducting Emeraldine Salt dried at 70°C • All observations logged.",
        ctaLabel: "Move to Lab Report",
        onCta: () => onOpenViva?.(),
      }
    : null;

  const showCompletionPopup = Boolean(completionPopup);
  const canLogNow = exp11aState.dried && !exp11aState.loggedResult;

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
        @keyframes apsDropFall {
          0%   { opacity: 0; transform: translateY(0px) scale(0.45); }
          15%  { opacity: 0.95; transform: translateY(8px) scale(1); }
          85%  { opacity: 0.92; transform: translateY(72px) scale(0.95); }
          100% { opacity: 0; transform: translateY(86px) scale(0.6); }
        }
        @keyframes filtrateDrip {
          0%   { opacity: 0; transform: translateY(0px) scale(0.5); }
          15%  { opacity: 0.95; transform: translateY(6px) scale(1); }
          85%  { opacity: 0.9; transform: translateY(46px) scale(0.92); }
          100% { opacity: 0; transform: translateY(56px) scale(0.55); }
        }
        @keyframes workupStreamIn {
          0%   { opacity: 0; transform: scaleY(0.15); }
          100% { opacity: 1; transform: scaleY(1); }
        }
        @keyframes fluidFlowSheen {
          0%   { stroke-dashoffset: 22; }
          100% { stroke-dashoffset: 0; }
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
        @keyframes iceBob {
          0%, 100% { transform: translateY(0px); }
          50%      { transform: translateY(-2.5px); }
        }
        @keyframes flocSwirl {
          0%, 100% { transform: translateX(-8px) translateY(0px); }
          50%      { transform: translateX(8px) translateY(-4px); }
        }
        @keyframes paniElectronFlow {
          0%   { stroke-dashoffset: 40; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes ionFloat {
          0%, 100% { transform: translateY(0px); }
          50%      { transform: translateY(-4px); }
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
            border: `1px solid ${exp11aState.stirring ? "rgba(52, 211, 153, 0.55)" : "var(--glass-border)"}`,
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
              stroke={exp11aState.polymerized ? "#34d399" : "#38bdf8"}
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
            <circle cx="30" cy="30" r="2.6" fill="#34d399" />
          </svg>
          <div className="tabular-nums" style={{ lineHeight: 1.1 }}>
            <div style={{ fontSize: "8.5px", fontWeight: 800, letterSpacing: "0.1em", color: "var(--text-muted)" }}>
              STIRRING (3 HRS)
            </div>
            <div style={{ fontSize: "23px", fontWeight: 800, color: exp11aState.polymerized ? "#34d399" : "#f8fafc", marginTop: "2px" }}>
              {hh}:{mm}
            </div>
            <div style={{ fontSize: "10px", color: exp11aState.iceBathActive ? "#38bdf8" : "var(--text-muted)", fontWeight: 700, marginTop: "2px" }}>
              {exp11aState.stage === "workup"
                ? `Oven: ${exp11aState.ovenTempC.toFixed(0)}°C`
                : `Bath: ${exp11aState.temperatureC.toFixed(1)}°C`}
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
          <Zap size={14} color="#34d399" style={{ flexShrink: 0 }} />
          <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>{guideText}</span>
        </div>

        <div
          onClick={handleOpenZoom}
          className="apple-glass"
          title="Click to expand Molecular Polyaniline Oxidative Polymerization View"
          style={{
            width: "198px",
            padding: "7px 9px",
            borderRadius: "14px",
            border: `1px solid ${exp11aState.stirring || exp11aState.polymerized ? "rgba(52, 211, 153, 0.52)" : "var(--glass-border)"}`,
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
              <Atom size={12} color="#34d399" />
              <span style={{ fontSize: "9.5px", fontWeight: 800, color: "#34d399" }}>PANI Zoom</span>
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
          <PaniMolecularSVG
            added={exp11aState.added}
            stirring={exp11aState.stirring}
            progress={progress}
            compact
          />
        </div>
      </div>

      {/* OPEN BENCHTOP STAGE: Centered Apparatus Slides Left + Product Inspector Pops In Once Dried */}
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
          {/* APPARATUS (Starts centered at x=165px, slides smoothly to x=0px once PANI powder is dried) */}
          <div
            onDragOver={(e) => {
              if (exp11aState.stage !== "synthesis") return;
              e.preventDefault();
              if (!isDragOver) setIsDragOver(true);
            }}
            onDragLeave={handleZoneDragLeave}
            onDrop={handleDropOnBeaker}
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
            {/* Stage Switcher Pill (Unlocks Once Polymerized) */}
            {exp11aState.polymerized && (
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
                  { id: "synthesis", label: "1. Ice-Bath Synthesis" },
                  { id: "workup", label: "2. Filtration & Oven" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => onChangeExp11AState((prev) => ({ ...prev, stage: tab.id }))}
                    style={{
                      border: "none",
                      cursor: "pointer",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      fontSize: "10px",
                      fontWeight: 800,
                      background: exp11aState.stage === tab.id ? "#34d399" : "transparent",
                      color: exp11aState.stage === tab.id ? "#022c22" : "var(--text-secondary)",
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}

            {exp11aState.stage === "synthesis" ? (
              <IceBathSynthesisApparatus
                totalVolMl={displayedVolMl}
                iceBathActive={exp11aState.iceBathActive}
                pourEvent={exp11aState.pourEvent}
                stirring={exp11aState.stirring}
                progress={progress}
                tempC={exp11aState.temperatureC}
                polymerized={exp11aState.polymerized}
                isDragOver={isDragOver}
                awaitingReagent={awaitingReagent}
              />
            ) : (
              <FiltrationAndOvenApparatus
                filtered={exp11aState.filtered}
                filteringAnim={exp11aState.filteringAnim}
                washed={exp11aState.washed}
                washingAnim={exp11aState.washingAnim}
                ovenDrying={exp11aState.ovenDrying}
                ovenTempC={exp11aState.ovenTempC}
                dried={exp11aState.dried}
              />
            )}

            {/* Locked Action / Status Pill Slot */}
            <div style={{ height: "36px", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {exp11aState.stage === "synthesis" ? (
                exp11aState.added.hcl && exp11aState.added.aniline && !exp11aState.iceBathActive ? (
                  <button
                    onClick={handlePlaceInIceBath}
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
                    <Snowflake size={13} />
                    <span>Cool in Ice Bath (0–5°C)</span>
                  </button>
                ) : exp11aState.stirring ? (
                  <div
                    className="tabular-nums"
                    style={{
                      padding: "5px 14px",
                      borderRadius: "999px",
                      fontSize: "10.5px",
                      fontWeight: 800,
                      background: "rgba(52, 211, 153, 0.16)",
                      border: "1px solid rgba(52, 211, 153, 0.45)",
                      color: "#a7f3d0",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <FlaskConical size={12} color="#34d399" />
                    <span>Dropwise APS + Stirring at {exp11aState.temperatureC.toFixed(1)}°C ({results?.polymerPct}%)</span>
                  </div>
                ) : exp11aState.polymerized ? (
                  <button
                    onClick={() => onChangeExp11AState((prev) => ({ ...prev, stage: "workup" }))}
                    style={{
                      border: "1px solid rgba(52, 211, 153, 0.65)",
                      cursor: "pointer",
                      padding: "7px 16px",
                      borderRadius: "999px",
                      fontSize: "11px",
                      fontWeight: 800,
                      background: "#34d399",
                      color: "#022c22",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      boxShadow: "0 0 20px rgba(52, 211, 153, 0.45)",
                    }}
                  >
                    <span>Proceed to Filtration &amp; Oven Drying</span>
                    <ArrowRight size={13} />
                  </button>
                ) : (
                  <div style={{ fontSize: "10.5px", color: "var(--text-muted)", fontWeight: 600, textAlign: "center" }}>
                    {exp11aState.iceBathActive
                      ? "Add APS Oxidizer (50 mL) from Stockroom to begin dropwise polymerization"
                      : "Click or drag 1 M HCl (50 mL) & Aniline (1 mL) from the Stockroom"}
                  </div>
                )
              ) : !exp11aState.filtered ? (
                <button
                  onClick={handleFilterPrecipitate}
                  disabled={exp11aState.filteringAnim}
                  style={{
                    border: "1px solid rgba(56, 189, 248, 0.65)",
                    cursor: exp11aState.filteringAnim ? "wait" : "pointer",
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
                  <Filter size={13} />
                  <span>{exp11aState.filteringAnim ? "Filtering Dark Green PANI..." : "Filter Dark Green Polymer"}</span>
                </button>
              ) : !exp11aState.washed ? (
                <button
                  onClick={handleWashPolymer}
                  disabled={exp11aState.washingAnim}
                  style={{
                    border: "1px solid rgba(56, 189, 248, 0.65)",
                    cursor: exp11aState.washingAnim ? "wait" : "pointer",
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
                  <Droplets size={13} />
                  <span>{exp11aState.washingAnim ? "Washing with Water & Ethanol..." : "Wash with Distilled Water & Ethanol"}</span>
                </button>
              ) : !exp11aState.dried ? (
                <button
                  onClick={handleDryInOven}
                  disabled={exp11aState.ovenDrying}
                  style={{
                    border: "1px solid rgba(251, 146, 60, 0.65)",
                    cursor: exp11aState.ovenDrying ? "wait" : "pointer",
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
                  <span>{exp11aState.ovenDrying ? `Drying in Oven (${exp11aState.ovenTempC.toFixed(1)}°C)...` : "Dry in Hot Air Oven (70°C)"}</span>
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
                  Dry Conducting PANI Powder Ready • Constant Weight Reached
                </div>
              )}
            </div>
          </div>

          {/* PRODUCT INSPECTOR (Pops in smoothly on the right only after drying completes) */}
          <div
            className="apple-glass"
            style={{
              position: "absolute",
              right: 0,
              top: "50%",
              width: "306px",
              borderRadius: "18px",
              background: "rgba(7, 13, 26, 0.88)",
              border: "1px solid rgba(52, 211, 153, 0.52)",
              boxShadow: "0 18px 42px rgba(0, 0, 0, 0.46), 0 0 22px rgba(52, 211, 153, 0.16)",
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
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
              <div>
                <div
                  style={{
                    fontSize: "10.5px",
                    fontWeight: 800,
                    color: "#34d399",
                    letterSpacing: "0.06em",
                  }}
                >
                  PRODUCT INSPECTOR
                </div>
                <div style={{ fontSize: "9.5px", color: "var(--text-muted)" }}>
                  Polyaniline (PANI • Emeraldine Salt)
                </div>
              </div>
              <span
                style={{
                  fontSize: "8.8px",
                  fontWeight: 800,
                  padding: "3px 8px",
                  borderRadius: "999px",
                  background: "rgba(52,211,153,0.16)",
                  border: "1px solid rgba(52,211,153,0.45)",
                  color: "#a7f3d0",
                  whiteSpace: "nowrap",
                }}
              >
                {results?.phase}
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
                  <radialGradient id="hqPaniPowderGrad" cx="38%" cy="32%" r="72%">
                    <stop offset="0%" stopColor="#34d399" />
                    <stop offset="38%" stopColor="#047857" />
                    <stop offset="78%" stopColor="#064e3b" />
                    <stop offset="100%" stopColor="#022c22" />
                  </radialGradient>
                </defs>

                <ellipse cx="120" cy="64" rx="84" ry="15" fill="rgba(186,230,253,0.08)" stroke="rgba(186,230,253,0.48)" strokeWidth="1.3" />
                <path d="M 42 66 Q 120 86 198 66" fill="none" stroke="rgba(186,230,253,0.34)" strokeWidth="1.2" />

                <g style={{ filter: "drop-shadow(0 8px 14px rgba(16, 185, 129, 0.38))" }}>
                  <path
                    d="M 64 62 Q 86 24 120 20 Q 154 24 176 62 Q 120 75 64 62 Z"
                    fill="url(#hqPaniPowderGrad)"
                    stroke="#6ee7b7"
                    strokeWidth="1.1"
                  />
                  {[
                    [94, 48], [110, 36], [126, 44], [142, 52],
                    [104, 56], [134, 34], [118, 54], [150, 58],
                  ].map(([px, py], i) => (
                    <circle key={i} cx={px} cy={py} r="1.4" fill="rgba(167, 243, 208, 0.55)" />
                  ))}
                </g>
              </svg>
            </div>

            <div className="tabular-nums" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
              {[
                { label: "POLYMER FORM", val: "Emeraldine Salt", accent: "#34d399" },
                { label: "MECHANISM", val: "Oxidative Polym.", accent: "#38bdf8" },
                { label: "BATH TEMP", val: `${exp11aState.temperatureC.toFixed(1)}°C (0–5°C)`, accent: "#7dd3fc" },
                { label: "CONDUCTIVITY", val: "~4.2 S/cm", accent: "#4ade80" },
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

            <div>
              <div style={{ fontSize: "8.5px", fontWeight: 800, color: "var(--text-muted)", marginBottom: "5px", letterSpacing: "0.05em" }}>
                OBSERVED PROPERTIES
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "5px" }}>
                {[
                  "Dark Green Color",
                  "Electrically Conducting",
                  "HCl Acid-Doped Salt",
                  "Insoluble Precipitate",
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

            <div
              style={{
                padding: "6px 8px",
                borderRadius: "8px",
                background: "rgba(52, 211, 153, 0.08)",
                border: "1px solid rgba(52, 211, 153, 0.22)",
                fontSize: "8.8px",
                color: "var(--text-secondary)",
                lineHeight: 1.35,
              }}
            >
              <strong style={{ color: "#a7f3d0" }}>Uses:</strong> Antistatic coatings, supercapacitors, corrosion protection &amp; gas sensors.
            </div>
          </div>
        </div>
      </div>

      {/* MAXIMIZED MOLECULAR ZOOM MODAL */}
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
              border: "1px solid rgba(52, 211, 153, 0.45)",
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
                    background: "rgba(52, 211, 153, 0.14)",
                    border: "1px solid rgba(52, 211, 153, 0.38)",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <Atom size={15} color="#34d399" />
                </div>
                <div>
                  <div style={{ fontSize: "13px", fontWeight: 800, color: "var(--text-primary)" }}>
                    Chemical Oxidative Polymerization — Polyaniline (PANI)
                  </div>
                  <div style={{ fontSize: "10.5px", color: "var(--text-muted)" }}>
                    APS oxidizes aniline in 1 M HCl (0–5°C) to form conducting Emeraldine Salt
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

            <PaniMolecularSVG
              added={exp11aState.added}
              stirring={exp11aState.stirring}
              progress={progress}
            />

            <div className="tabular-nums" style={{ marginTop: "10px", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "8px" }}>
              {[
                { label: "POLYMERIZATION", val: `${results?.polymerPct ?? 0}%`, color: "#34d399" },
                { label: "OXIDANT", val: "APS (2.5 g)", color: "#38bdf8" },
                { label: "BATH TEMP", val: `${exp11aState.temperatureC.toFixed(1)}°C`, color: "#7dd3fc" },
                { label: "DOPED FORM", val: "Emeraldine Salt", color: "#4ade80" },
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
            border: "1px solid rgba(52, 211, 153, 0.45)",
            boxShadow: "0 12px 30px rgba(2, 6, 23, 0.55)",
            animation: "valencePopupIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards",
          }}
        >
          <div
            style={{
              width: "24px",
              height: "24px",
              borderRadius: "8px",
              background: "rgba(52, 211, 153, 0.14)",
              border: "1px solid rgba(52, 211, 153, 0.35)",
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            <CheckCircle2 size={14} color="#34d399" />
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
            border: canLogNow ? "1px solid rgba(52, 211, 153, 0.65)" : "1px solid var(--glass-border)",
            cursor: "pointer",
            padding: "5px 12px",
            borderRadius: "999px",
            fontSize: "11px",
            fontWeight: 800,
            background: canLogNow ? "#34d399" : "var(--pill-bg)",
            color: canLogNow ? "#022c22" : "var(--text-secondary)",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            whiteSpace: "nowrap",
            boxShadow: canLogNow ? "0 0 18px rgba(52, 211, 153, 0.45)" : "none",
            transition: "box-shadow 0.25s ease, background-color 0.2s ease",
          }}
        >
          <BookmarkCheck size={13} />
          <span>{exp11aState.loggedResult ? "PANI Result Logged ✓" : "Log Dark Green PANI Result"}</span>
        </button>

        <button
          onClick={handleFullReset}
          title="Reset EXP-11A synthesis"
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