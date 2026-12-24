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
  Power,
  Scale,
  Zap,
  Droplets,
  Microscope,
} from "lucide-react";

const SIM_DURATION_SEC = 900; // 15 minutes per manual
const REAL_DURATION_MS = 20000; // 20 seconds real time

export function createInitialExp09State() {
  const trueEce = Number((0.0003255 + Math.random() * 0.0000075).toFixed(7));
  const initialCathodeG = Number((12.42 + Math.random() * 0.36).toFixed(4));

  return {
    electrolyteFilled: false,
    pouringElectrolyte: false,
    powerOn: false,
    keyClosed: false,
    voltageV: 6.0,
    selectedCurrentA: 1.0,
    cathodeLocation: "balance", // "balance" | "voltameter"
    elapsedSimSec: 0,
    completed: false,
    trueEce,
    initialCathodeG,
    depositedG: 0,
    logged: {
      w1: null,
      w2: null,
      currentA: null,
      timeSec: null,
    },
  };
}

export function fillElectrolyteExp09(prev) {
  if (prev.electrolyteFilled) return prev;
  return {
    ...prev,
    electrolyteFilled: true,
    pouringElectrolyte: true,
  };
}

export function computeExp09Results(exp09State) {
  if (!exp09State?.logged) return null;
  const { w1, w2, currentA, timeSec } = exp09State.logged;
  const depositedW =
    w1 !== null && w2 !== null ? Number(Math.max(0, w2 - w1).toFixed(4)) : null;
  const zValue =
    depositedW !== null && currentA > 0 && timeSec > 0
      ? Number((depositedW / (currentA * timeSec)).toFixed(6))
      : null;

  return { w1, w2, depositedW, currentA, timeSec, zValue };
}

/* ==================== SMOOTH STATIC-BOUND GLOW HELPER ==================== */

function makeGlowFilter(baseShadow, glowColor) {
  return `drop-shadow(${baseShadow}) drop-shadow(0 0 18px ${glowColor})`;
}

/* ==================== MICROSCOPIC CHAMBER SVG ==================== */

function MicroscopicChamberSVG({ electrolyteFilled, isFlowing, currentA, progress, compact = false }) {
  const speedSec = isFlowing ? Math.max(1.0, 2.7 - currentA * 1.0) : 0;
  const anodeWearPx = progress * 10;
  const cathodeGainPx = progress * 11;

  return (
    <svg
      width="100%"
      viewBox="0 0 360 198"
      style={{
        display: "block",
        borderRadius: compact ? "8px" : "12px",
        background: "radial-gradient(circle at 50% 58%, #0b1c34 0%, #050b16 80%)",
        border: "1px solid rgba(56, 189, 248, 0.24)",
      }}
    >
      <defs>
        <linearGradient id="zoomBathLiquid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(14, 165, 233, 0.36)" />
          <stop offset="100%" stopColor="rgba(2, 132, 199, 0.62)" />
        </linearGradient>
        <linearGradient id="zoomCopperBody" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#7c2d12" />
          <stop offset="45%" stopColor="#ea580c" />
          <stop offset="100%" stopColor="#9a3412" />
        </linearGradient>
        <linearGradient id="zoomFreshPlating" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="55%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
        <radialGradient id="cuIonSphere" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="60%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#075985" />
        </radialGradient>
        <radialGradient id="so4Sphere" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#475569" />
        </radialGradient>
      </defs>

      <g opacity="0.16" stroke="#38bdf8" strokeWidth="0.7" strokeDasharray="3 5">
        <line x1="180" y1="42" x2="180" y2="188" />
        <line x1="18" y1="115" x2="342" y2="115" />
      </g>

      <path d="M 52 44 L 52 16 L 308 16 L 308 44" fill="none" stroke="#1e293b" strokeWidth="6" strokeLinejoin="round" />
      <path
        d="M 52 44 L 52 16 L 308 16 L 308 44"
        fill="none"
        stroke={isFlowing ? "#facc15" : "#475569"}
        strokeWidth="2.4"
        strokeLinejoin="round"
        strokeDasharray={isFlowing ? "7 11" : "none"}
        style={isFlowing ? { animation: `zoomEFlow ${Math.max(0.5, speedSec * 0.4)}s linear infinite` } : undefined}
      />

      <rect x="116" y="5" width="128" height="21" rx="10.5" fill="#091224" stroke={isFlowing ? "rgba(250,204,21,0.55)" : "#334155"} strokeWidth="1.1" />
      <text x="180" y="18.5" textAnchor="middle" fill={isFlowing ? "#fde047" : "#94a3b8"} fontSize="9.5" fontWeight="800">
        {isFlowing ? "2e⁻ External Flow  →" : electrolyteFilled ? "Circuit Open (0.00 A)" : "Electrolyte Empty"}
      </text>

      <rect
        x="14"
        y={electrolyteFilled ? 48 : 184}
        width="332"
        height={electrolyteFilled ? 136 : 0}
        rx="8"
        fill="url(#zoomBathLiquid)"
        style={{ transition: "y 0.9s cubic-bezier(0.22, 1, 0.36, 1), height 0.9s cubic-bezier(0.22, 1, 0.36, 1)" }}
      />
      {electrolyteFilled && (
        <line x1="16" y1="48" x2="344" y2="48" stroke="rgba(125, 211, 252, 0.6)" strokeWidth="1.4" />
      )}

      {/* ANODE (+) */}
      <rect
        x="30"
        y="40"
        width={Math.max(20, 40 - anodeWearPx)}
        height="130"
        rx="4"
        fill="url(#zoomCopperBody)"
        stroke="#fb923c"
        strokeWidth="1.3"
      />
      {[56, 76, 96, 116, 136, 156].map((y) => (
        <circle key={`a-${y}`} cx="40" cy={y} r="2.2" fill="rgba(254, 215, 170, 0.45)" />
      ))}
      {anodeWearPx > 0.4 && (
        <rect x="30" y="40" width="40" height="130" rx="4" fill="none" stroke="rgba(251, 146, 60, 0.55)" strokeWidth="1.1" strokeDasharray="3 3" />
      )}
      <rect x="20" y="29" width="60" height="15" rx="4" fill="#431407" stroke="#fb923c" strokeWidth="0.9" />
      <text x="50" y="39.5" textAnchor="middle" fill="#fed7aa" fontSize="8" fontWeight="800">ANODE (+)</text>

      {/* CATHODE (−) */}
      <rect x="290" y="40" width="40" height="130" rx="4" fill="url(#zoomCopperBody)" stroke="#fbbf24" strokeWidth="1.3" />
      {cathodeGainPx > 0.3 && (
        <g>
          <rect x={290 - cathodeGainPx} y="49" width={cathodeGainPx + 2} height="120" rx="3" fill="url(#zoomFreshPlating)" stroke="#fde047" strokeWidth="0.9" />
          {[62, 82, 102, 122, 142, 160].map((y) => (
            <circle key={`c-${y}`} cx={290 - cathodeGainPx / 2} cy={y} r="2.1" fill="rgba(254, 249, 195, 0.72)" />
          ))}
        </g>
      )}
      <rect x="275" y="29" width="68" height="15" rx="4" fill="#082f49" stroke="#38bdf8" strokeWidth="0.9" />
      <text x="309" y="39.5" textAnchor="middle" fill="#bae6fd" fontSize="8" fontWeight="800">CATHODE (−)</text>

      {electrolyteFilled &&
        [
          { cx: 145, cy: 76, d: "0s" },
          { cx: 215, cy: 138, d: "1.1s" },
          { cx: 168, cy: 156, d: "0.6s" },
        ].map((ion, idx) => (
          <g key={`so4-${idx}`} opacity="0.52" style={isFlowing ? { animation: `so4Bob 2.6s ease-in-out ${ion.d} infinite` } : undefined}>
            <circle cx={ion.cx} cy={ion.cy} r="9" fill="url(#so4Sphere)" stroke="#94a3b8" strokeWidth="0.9" />
            <text x={ion.cx} y={ion.cy + 2.8} textAnchor="middle" fill="#f8fafc" fontSize="6.3" fontWeight="800">SO₄²⁻</text>
          </g>
        ))}

      {isFlowing &&
        [0, 1, 2, 3, 4].map((idx) => {
          const cy = 66 + idx * 24;
          const delay = (idx * 0.36).toFixed(2);
          return (
            <g key={`cu-${idx}`} style={{ animation: `zoomCuDrift ${speedSec}s linear ${delay}s infinite` }}>
              <circle cx="80" cy={cy} r="10.5" fill="url(#cuIonSphere)" stroke="#bae6fd" strokeWidth="1.2" />
              <text x="80" y={cy + 3} textAnchor="middle" fill="#ffffff" fontSize="7.8" fontWeight="800">Cu²⁺</text>
            </g>
          );
        })}

      {!compact && (
        <>
          <rect x="20" y="174" width="96" height="17" rx="5" fill="rgba(15, 23, 42, 0.88)" stroke="rgba(251,146,60,0.45)" strokeWidth="0.9" />
          <text x="68" y="185.5" textAnchor="middle" fill="#fdba74" fontSize="8" fontWeight="800">Cu → Cu²⁺ + 2e⁻</text>

          <rect x="130" y="174" width="100" height="17" rx="5" fill="rgba(15, 23, 42, 0.78)" stroke="rgba(56,189,248,0.35)" strokeWidth="0.9" />
          <text x="180" y="185.5" textAnchor="middle" fill="#7dd3fc" fontSize="8" fontWeight="700">10% CuSO₄ Bath</text>

          <rect x="244" y="174" width="96" height="17" rx="5" fill="rgba(15, 23, 42, 0.88)" stroke="rgba(74,222,128,0.45)" strokeWidth="0.9" />
          <text x="292" y="185.5" textAnchor="middle" fill="#86efac" fontSize="8" fontWeight="800">Cu²⁺ + 2e⁻ → Cu</text>
        </>
      )}
    </svg>
  );
}

/* ==================== REDESIGNED 2D BENCHTOP INSTRUMENTS ==================== */

function DcPowerSupply({ powerOn, voltageV, currentA, highlight = false, onTogglePower, onAdjustCurrent }) {
  const knobAngle = -120 + ((currentA - 0.5) / 1.0) * 240;
  const glowColor = highlight ? "rgba(56, 189, 248, 0.72)" : powerOn ? "rgba(34, 197, 94, 0.25)" : "rgba(0, 0, 0, 0)";

  return (
    <div
      style={{
        position: "relative",
        width: "214px",
        height: "132px",
        filter: makeGlowFilter("0 14px 22px rgba(0, 0, 0, 0.5)", glowColor),
        transition: "filter 0.28s ease",
      }}
    >
      <svg width="214" height="132" viewBox="0 0 214 132">
        <defs>
          <linearGradient id="psuChassis" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="100%" stopColor="#131d2f" />
          </linearGradient>
          <radialGradient id="psuDialCap" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1e293b" />
          </radialGradient>
        </defs>

        <rect
          x="2"
          y="2"
          width="210"
          height="128"
          rx="13"
          fill="url(#psuChassis)"
          stroke={highlight ? "#38bdf8" : "#475569"}
          strokeWidth={highlight ? "1.8" : "1.4"}
        />
        <rect x="8" y="8" width="198" height="116" rx="9" fill="#0d1626" stroke="#1e293b" strokeWidth="1" />

        <text x="16" y="22" fill="#94a3b8" fontSize="8" fontWeight="800" letterSpacing="0.08em">
          12V DC ELIMINATOR
        </text>
        <circle cx="192" cy="19" r="3.8" fill={powerOn ? "#22c55e" : "#334155"} />
        {powerOn && <circle cx="192" cy="19" r="7.5" fill="rgba(34,197,94,0.22)" />}

        <rect x="16" y="30" width="128" height="44" rx="7" fill="#020617" stroke={powerOn ? "rgba(56,189,248,0.45)" : "#1e293b"} strokeWidth="1.1" />
        <line x1="80" y1="37" x2="80" y2="67" stroke="#1e293b" strokeWidth="1" />
        <text x="23" y="42" fill="#64748b" fontSize="6.5" fontWeight="800">VOLTS</text>
        <text x="23" y="63" fill={powerOn ? "#facc15" : "#475569"} fontSize="14.5" fontWeight="800" fontFamily="monospace">
          {voltageV.toFixed(1)}V
        </text>
        <text x="88" y="42" fill="#64748b" fontSize="6.5" fontWeight="800">SET I</text>
        <text x="88" y="63" fill={powerOn ? "#38bdf8" : "#475569"} fontSize="14" fontWeight="800" fontFamily="monospace">
          {currentA.toFixed(2)}A
        </text>

        <circle cx="175" cy="52" r="20" fill="#0f172a" stroke="#334155" strokeWidth="1.4" />
        <circle cx="175" cy="52" r="13.5" fill="url(#psuDialCap)" stroke="#64748b" strokeWidth="1" />
        <g transform={`rotate(${knobAngle} 175 52)`} style={{ transition: "transform 0.25s ease" }}>
          <line x1="175" y1="52" x2="175" y2="41" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round" />
        </g>

        <line x1="16" y1="84" x2="198" y2="84" stroke="#1e293b" strokeWidth="1" />

        <text x="40" y="98" textAnchor="middle" fill="#f87171" fontSize="8" fontWeight="800">+</text>
        <circle cx="40" cy="112" r="8" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.3" />
        <circle cx="40" cy="112" r="3" fill="#450a0a" />

        <text x="88" y="98" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontWeight="800">−</text>
        <circle cx="88" cy="112" r="8" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.3" />
        <circle cx="88" cy="112" r="3" fill="#020617" />
      </svg>

      {/* Compact Control Strip tucked inside lower-right of PSU chassis (zero overlap with − terminal) */}
      <div
        style={{
          position: "absolute",
          right: "14px",
          bottom: "13px",
          display: "flex",
          alignItems: "center",
          gap: "2px",
          background: "#020617",
          padding: "2px 3px",
          borderRadius: "7px",
          border: highlight ? "1px solid rgba(56,189,248,0.55)" : "1px solid #334155",
        }}
      >
        <button
          onClick={() => onAdjustCurrent(-0.25)}
          title="Decrease current"
          style={{
            border: "none",
            background: "#1e293b",
            color: "#e2e8f0",
            width: "19px",
            height: "20px",
            borderRadius: "4px",
            fontSize: "12px",
            fontWeight: 800,
            cursor: "pointer",
            display: "grid",
            placeItems: "center",
          }}
        >
          −
        </button>
        <button
          onClick={() => onAdjustCurrent(0.25)}
          title="Increase current"
          style={{
            border: "none",
            background: "#1e293b",
            color: "#e2e8f0",
            width: "19px",
            height: "20px",
            borderRadius: "4px",
            fontSize: "12px",
            fontWeight: 800,
            cursor: "pointer",
            display: "grid",
            placeItems: "center",
          }}
        >
          +
        </button>
        <button
          onClick={onTogglePower}
          style={{
            border: "none",
            background: powerOn ? "#22c55e" : "#ef4444",
            color: powerOn ? "#052e16" : "#fff",
            height: "20px",
            padding: "0 6px",
            borderRadius: "4px",
            fontSize: "8.5px",
            fontWeight: 800,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "2px",
            boxShadow: powerOn ? "0 0 10px rgba(34,197,94,0.45)" : "none",
          }}
        >
          <Power size={9} />
          <span>{powerOn ? "ON" : "OFF"}</span>
        </button>
      </div>
    </div>
  );
}

function RheostatProp({ currentA }) {
  const sliderX = 56 + ((currentA - 0.5) / 1.0) * 96;

  return (
    <div
      style={{
        width: "214px",
        height: "108px",
        filter: "drop-shadow(0 14px 20px rgba(0, 0, 0, 0.45))",
      }}
    >
      <svg width="214" height="108" viewBox="0 0 214 108" style={{ pointerEvents: "none" }}>
        <defs>
          <linearGradient id="rheoCoilGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#94a3b8" />
            <stop offset="45%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
          <linearGradient id="rheoRodGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f1f5f9" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
          <linearGradient id="rheoLegGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="50%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>

        <path d="M 18 24 L 36 24 L 40 90 L 12 90 Z" fill="url(#rheoLegGrad)" stroke="#475569" strokeWidth="1.2" />
        <path d="M 178 24 L 196 24 L 202 90 L 174 90 Z" fill="url(#rheoLegGrad)" stroke="#475569" strokeWidth="1.2" />
        <rect x="8" y="88" width="36" height="6" rx="2.5" fill="#0f172a" stroke="#475569" strokeWidth="1" />
        <rect x="170" y="88" width="36" height="6" rx="2.5" fill="#0f172a" stroke="#475569" strokeWidth="1" />

        <rect x="24" y="26" width="166" height="6" rx="3" fill="url(#rheoRodGrad)" stroke="#475569" strokeWidth="0.9" />
        <rect x="34" y="45" width="146" height="32" rx="4" fill="url(#rheoCoilGrad)" stroke="#64748b" strokeWidth="1.2" />
        {Array.from({ length: 34 }).map((_, i) => (
          <line key={i} x1={40 + i * 4} y1="46" x2={40 + i * 4} y2="76" stroke="rgba(30, 41, 59, 0.55)" strokeWidth="1.2" />
        ))}

        <g style={{ transform: `translateX(${sliderX - 104}px)`, transition: "transform 0.35s ease" }}>
          <rect x="92" y="13" width="24" height="14" rx="4" fill="#0f172a" stroke="#64748b" strokeWidth="1.2" />
          <rect x="97" y="26" width="14" height="21" rx="2" fill="#ca8a04" stroke="#fde047" strokeWidth="0.9" />
        </g>

        <circle cx="18" cy="78" r="6.5" fill="#fde047" stroke="#854d0e" strokeWidth="1.3" />
        <circle cx="18" cy="78" r="2.4" fill="#713f12" />
        <circle cx="196" cy="78" r="6.5" fill="#fde047" stroke="#854d0e" strokeWidth="1.3" />
        <circle cx="196" cy="78" r="2.4" fill="#713f12" />

        <text x="107" y="105" textAnchor="middle" fill="#94a3b8" fontSize="8.8" fontWeight="800" letterSpacing="0.06em">
          RHEOSTAT (SERIES)
        </text>
      </svg>
    </div>
  );
}

function PlugKey({ closed, highlight = false, onToggle }) {
  const glowColor = highlight ? "rgba(251, 191, 36, 0.72)" : closed ? "rgba(34, 197, 94, 0.25)" : "rgba(0, 0, 0, 0)";

  return (
    <div
      onClick={onToggle}
      title={closed ? "Click to open Plug Key" : "Click to close Plug Key"}
      style={{
        width: "164px",
        height: "106px",
        cursor: "pointer",
        filter: makeGlowFilter("0 14px 20px rgba(0, 0, 0, 0.45)", glowColor),
        transition: "filter 0.28s ease",
      }}
    >
      <svg width="164" height="106" viewBox="0 0 164 106">
        <defs>
          <linearGradient id="keyEbonite" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#263348" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id="keyBrassMetal" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ca8a04" />
            <stop offset="50%" stopColor="#fef08a" />
            <stop offset="100%" stopColor="#a16207" />
          </linearGradient>
        </defs>
        <rect
          x="6"
          y="44"
          width="152"
          height="54"
          rx="11"
          fill="url(#keyEbonite)"
          stroke={highlight ? "#fbbf24" : "#475569"}
          strokeWidth={highlight ? "1.8" : "1.4"}
        />
        <rect x="12" y="50" width="140" height="42" rx="7" fill="#0b1220" stroke="#1e293b" strokeWidth="1" />
        <rect x="14" y="38" width="54" height="24" rx="4" fill="url(#keyBrassMetal)" stroke="#a16207" strokeWidth="1" />
        <rect x="96" y="38" width="54" height="24" rx="4" fill="url(#keyBrassMetal)" stroke="#a16207" strokeWidth="1" />
        <circle cx="26" cy="56" r="6.8" fill="#fde047" stroke="#854d0e" strokeWidth="1.3" />
        <circle cx="26" cy="56" r="2.4" fill="#713f12" />
        <circle cx="138" cy="56" r="6.8" fill="#fde047" stroke="#854d0e" strokeWidth="1.3" />
        <circle cx="138" cy="56" r="2.4" fill="#713f12" />

        <g style={{ transform: closed ? "translateY(0px)" : "translateY(-16px)", transition: "transform 0.26s cubic-bezier(0.22, 1, 0.36, 1)" }}>
          <path d="M 72 26 L 92 26 L 88 60 L 76 60 Z" fill="url(#keyBrassMetal)" stroke="#854d0e" strokeWidth="1.1" />
          <rect x="63" y="12" width="38" height="15" rx="6.5" fill="#1e293b" stroke="#64748b" strokeWidth="1.3" />
          <line x1="72" y1="19.5" x2="92" y2="19.5" stroke="#475569" strokeWidth="1.5" strokeLinecap="round" />
        </g>

        <text x="82" y="83" textAnchor="middle" fill={closed ? "#4ade80" : "#fbbf24"} fontSize="8.5" fontWeight="800" letterSpacing="0.05em">
          {closed ? "PLUG KEY • CLOSED" : "CLICK TO CLOSE KEY"}
        </text>
      </svg>
    </div>
  );
}

function DigitalAmmeter({ readingA, active }) {
  const needleDeg = -55 + Math.min(1, readingA / 2.0) * 110;
  const glowColor = active ? "rgba(56, 189, 248, 0.42)" : "rgba(0, 0, 0, 0)";

  return (
    <div
      style={{
        width: "156px",
        height: "144px",
        filter: makeGlowFilter("0 14px 22px rgba(0, 0, 0, 0.48)", glowColor),
        transition: "filter 0.28s ease",
      }}
    >
      <svg width="156" height="144" viewBox="0 0 156 144">
        <defs>
          <linearGradient id="ammChassis" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="100%" stopColor="#131d2f" />
          </linearGradient>
        </defs>

        <rect x="2" y="14" width="152" height="128" rx="13" fill="url(#ammChassis)" stroke="#475569" strokeWidth="1.5" />
        <rect x="8" y="20" width="140" height="116" rx="9" fill="#0d1626" stroke="#1e293b" strokeWidth="1" />

        <circle cx="40" cy="14" r="7" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.3" />
        <circle cx="40" cy="14" r="2.6" fill="#450a0a" />
        <text x="26" y="18" fill="#f87171" fontSize="8.5" fontWeight="800">+</text>

        <circle cx="116" cy="14" r="7" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.3" />
        <circle cx="116" cy="14" r="2.6" fill="#020617" />
        <text x="130" y="18" fill="#cbd5e1" fontSize="8.5" fontWeight="800">−</text>

        <rect x="16" y="29" width="124" height="64" rx="7" fill="#020617" stroke={active ? "rgba(56,189,248,0.55)" : "#1e293b"} strokeWidth="1.2" />
        <text x="78" y="42" textAnchor="middle" fill="#64748b" fontSize="7.2" fontWeight="800" letterSpacing="0.08em">
          DC AMMETER (0–2A)
        </text>
        <path d="M 30 80 A 48 48 0 0 1 126 80" fill="none" stroke="#1e293b" strokeWidth="4.2" strokeLinecap="round" />
        <path d="M 30 80 A 48 48 0 0 1 126 80" fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="2 8" />
        <g transform={`rotate(${needleDeg} 78 84)`} style={{ transition: "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)" }}>
          <line x1="78" y1="84" x2="78" y2="46" stroke={active ? "#fb923c" : "#64748b"} strokeWidth="2.2" strokeLinecap="round" />
        </g>
        <circle cx="78" cy="84" r="4.8" fill="#94a3b8" stroke="#020617" strokeWidth="1.1" />

        <rect x="24" y="101" width="108" height="25" rx="6" fill="#020617" stroke="#1e293b" strokeWidth="1" />
        <text x="78" y="118" textAnchor="middle" fill={active ? "#38bdf8" : "#475569"} fontSize="14" fontWeight="800" fontFamily="monospace">
          {readingA.toFixed(2)} A
        </text>
      </svg>
    </div>
  );
}

function CopperVoltameter({ electrolyteFilled, pouringElectrolyte, hasCathode, splashRipple, isFlowing, progress, highlight = false }) {
  const anodeWear = progress * 4.2;
  const cathodeGain = progress * 5.2;
  const liquidTopY = electrolyteFilled ? 54 : 146;
  const liquidHeight = electrolyteFilled ? 92 : 0;
  const glowColor = highlight ? "rgba(56, 189, 248, 0.72)" : isFlowing ? "rgba(14, 165, 233, 0.35)" : "rgba(0, 0, 0, 0)";

  return (
    <div
      style={{
        width: "248px",
        height: "164px",
        filter: makeGlowFilter("0 16px 24px rgba(0, 0, 0, 0.45)", glowColor),
        transition: "filter 0.28s ease",
      }}
    >
      <svg width="248" height="164" viewBox="0 0 248 164">
        <defs>
          <clipPath id="voltInnerClip">
            <path d="M 40 30 L 40 136 Q 40 146 52 146 L 196 146 Q 208 146 208 136 L 208 30 Z" />
          </clipPath>
          <linearGradient id="voltLiquidGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(14, 165, 233, 0.56)" />
            <stop offset="100%" stopColor="rgba(3, 105, 161, 0.84)" />
          </linearGradient>
          <linearGradient id="voltCuPlate" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#9a3412" />
            <stop offset="45%" stopColor="#fb923c" />
            <stop offset="100%" stopColor="#7c2d12" />
          </linearGradient>
        </defs>

        <rect x="28" y="19" width="192" height="11" rx="4.5" fill="#1e293b" stroke="#64748b" strokeWidth="1.4" />
        <rect x="66" y="6" width="20" height="14" rx="3.5" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.2" />
        <text x="76" y="16" textAnchor="middle" fill="#fff" fontSize="8.5" fontWeight="800">+</text>
        <rect x="162" y="6" width="20" height="14" rx="3.5" fill="#0284c7" stroke="#7dd3fc" strokeWidth="1.2" />
        <text x="172" y="16" textAnchor="middle" fill="#fff" fontSize="8.5" fontWeight="800">−</text>

        <path
          d="M 38 30 L 38 136 Q 38 148 52 148 L 196 148 Q 210 148 210 136 L 210 30 Z"
          fill="rgba(186, 230, 253, 0.05)"
          stroke={highlight ? "#38bdf8" : "rgba(186, 230, 253, 0.5)"}
          strokeWidth={highlight ? "2" : "1.6"}
        />

        {pouringElectrolyte && (
          <line
            x1="124"
            y1="30"
            x2="124"
            y2="144"
            stroke="#38bdf8"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="10 6"
            style={{ animation: "pourStreamAnim 0.35s linear infinite" }}
          />
        )}

        <g clipPath="url(#voltInnerClip)">
          <rect
            x="38"
            y={liquidTopY}
            width="172"
            height={liquidHeight}
            fill="url(#voltLiquidGrad)"
            style={{ transition: "y 0.95s cubic-bezier(0.22, 1, 0.36, 1), height 0.95s cubic-bezier(0.22, 1, 0.36, 1)" }}
          />
          {electrolyteFilled && (
            <ellipse
              cx="124"
              cy={liquidTopY}
              rx="84"
              ry="4.5"
              fill="rgba(125, 211, 252, 0.5)"
              style={{ transition: "cy 0.95s cubic-bezier(0.22, 1, 0.36, 1)" }}
            />
          )}
          {splashRipple && electrolyteFilled && (
            <>
              <ellipse
                cx="172"
                cy="54"
                rx="14"
                ry="3"
                fill="none"
                stroke="#bae6fd"
                strokeWidth="2"
                style={{ transformOrigin: "172px 54px", animation: "dipRipple 0.7s ease-out forwards" }}
              />
              <ellipse
                cx="172"
                cy="54"
                rx="14"
                ry="3"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1.5"
                style={{ transformOrigin: "172px 54px", animation: "dipRipple 0.7s ease-out 0.16s forwards" }}
              />
            </>
          )}
        </g>

        {/* Copper ANODE (+) */}
        <rect x="66" y="30" width={Math.max(11, 20 - anodeWear)} height="100" rx="2.5" fill="url(#voltCuPlate)" stroke="#fb923c" strokeWidth="1.1" />
        <text x="76" y="141" textAnchor="middle" fill="#fed7aa" fontSize="7.3" fontWeight="800">ANODE (+)</text>

        {/* Copper CATHODE (−) */}
        {hasCathode ? (
          <g>
            <rect x={162 - cathodeGain / 2} y="30" width={20 + cathodeGain} height="100" rx="2.5" fill="url(#voltCuPlate)" stroke="#fbbf24" strokeWidth="1.2" />
            {cathodeGain > 0.3 && (
              <rect x={162 - cathodeGain / 2} y="56" width={cathodeGain} height="74" rx="1.5" fill="#fbbf24" opacity="0.9" />
            )}
            <text x="172" y="141" textAnchor="middle" fill="#bae6fd" fontSize="7.3" fontWeight="800">CATHODE (−)</text>
          </g>
        ) : (
          <rect
            x="162"
            y="30"
            width="20"
            height="100"
            rx="2.5"
            fill="none"
            stroke="rgba(125, 211, 252, 0.22)"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />
        )}

        {isFlowing &&
          [0, 1, 2].map((i) => (
            <circle
              key={i}
              cx="92"
              cy={72 + i * 22}
              r="3.2"
              fill="#7dd3fc"
              style={{ animation: `miniIonPulse 1.4s linear ${(i * 0.42).toFixed(2)}s infinite` }}
            />
          ))}

        {!electrolyteFilled && (
          <text x="124" y="94" textAnchor="middle" fill="#64748b" fontSize="8.5" fontWeight="800" letterSpacing="0.06em">
            EMPTY BEAKER
          </text>
        )}

        <path d="M 45 36 L 51 36 L 51 134 L 45 134 Z" fill="rgba(255,255,255,0.08)" />
        {[64, 86, 108, 128].map((y) => (
          <line key={y} x1="40" y1={y} x2="48" y2={y} stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
        ))}

        <text x="124" y="161" textAnchor="middle" fill="#94a3b8" fontSize="9" fontWeight="800">
          Copper Voltameter (10% CuSO₄)
        </text>
      </svg>
    </div>
  );
}

function CathodeBalance({ massText, hasCathode, panBounce, highlight = false, progress }) {
  const glowColor = highlight ? "rgba(56, 189, 248, 0.72)" : "rgba(0, 0, 0, 0)";

  return (
    <div
      style={{
        width: "242px",
        height: "164px",
        filter: makeGlowFilter("0 16px 24px rgba(0, 0, 0, 0.48)", glowColor),
        transition: "filter 0.28s ease",
      }}
    >
      <svg width="242" height="164" viewBox="0 0 242 164">
        <defs>
          <linearGradient id="balPan3" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#64748b" />
            <stop offset="50%" stopColor="#f1f5f9" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
          <linearGradient id="balBase3" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id="cuFlat3" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#9a3412" />
            <stop offset="50%" stopColor="#f97316" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
        </defs>

        <rect x="42" y="4" width="158" height="6" rx="2.5" fill="#475569" />
        <rect
          x="46"
          y="10"
          width="150"
          height="72"
          fill="rgba(186,230,253,0.06)"
          stroke={highlight ? "#38bdf8" : "rgba(186,230,253,0.42)"}
          strokeWidth={highlight ? "1.8" : "1.2"}
        />
        <path d="M 58 12 L 86 12 L 68 80 L 54 80 Z" fill="rgba(255,255,255,0.05)" />

        <g style={panBounce ? { animation: "panSettle 0.42s cubic-bezier(0.22, 1, 0.36, 1)" } : undefined}>
          <rect x="116" y="71" width="10" height="11" fill="#94a3b8" />
          <ellipse cx="121" cy="71" rx="45" ry="5" fill="url(#balPan3)" stroke="#cbd5e1" strokeWidth="1.1" />

          {hasCathode && (
            <g>
              <rect
                x="82"
                y={58 - progress * 2.5}
                width="78"
                height={11 + progress * 2.5}
                rx="2.5"
                fill="url(#cuFlat3)"
                stroke="#fbbf24"
                strokeWidth="1.1"
              />
              {progress > 0.1 && (
                <rect
                  x="84"
                  y={58 - progress * 2.5}
                  width="74"
                  height={Math.max(2, progress * 3.5)}
                  rx="1.5"
                  fill="#fde047"
                  opacity="0.82"
                />
              )}
              <text x="121" y="45" textAnchor="middle" fill="#fed7aa" fontSize="8" fontWeight="800">
                Cu Cathode Plate
              </text>
            </g>
          )}
        </g>

        <path d="M 26 82 L 216 82 L 228 138 Q 229 143 223 143 L 19 143 Q 13 143 14 138 Z" fill="url(#balBase3)" stroke="#64748b" strokeWidth="1.4" />
        <rect x="38" y="94" width="122" height="35" rx="6" fill="#020617" stroke="rgba(56,189,248,0.5)" strokeWidth="1.2" />
        <text x="46" y="105" fill="#64748b" fontSize="6.8" fontWeight="800">ANALYTICAL ±0.0001g</text>
        <text x="153" y="122" textAnchor="end" fill="#38bdf8" fontSize="15" fontWeight="800" fontFamily="monospace">{massText}</text>

        <rect x="170" y="95" width="38" height="14" rx="3.5" fill="#1e293b" stroke="#475569" strokeWidth="0.9" />
        <text x="189" y="105" textAnchor="middle" fill="#cbd5e1" fontSize="7.5" fontWeight="800">TARE</text>
        <rect x="170" y="113" width="38" height="14" rx="3.5" fill="#1e293b" stroke="#475569" strokeWidth="0.9" />
        <text x="189" y="123" textAnchor="middle" fill="#94a3b8" fontSize="7.5" fontWeight="700">CAL</text>

        <text x="121" y="160" textAnchor="middle" fill="#94a3b8" fontSize="9" fontWeight="800">
          Digital Electronic Balance
        </text>
      </svg>
    </div>
  );
}

/* ==================== MAIN EXP-09 BENCH COMPONENT ==================== */

export default function ElectroplatingBench({
  exp09State,
  onChangeExp09State,
  onOpenViva,
  onReset,
}) {
  const [zoomMounted, setZoomMounted] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);

  const [plateTransfer, setPlateTransfer] = useState(null); // null | "to-voltameter" | "to-balance"
  const [splashRipple, setSplashRipple] = useState(false);
  const [panBounce, setPanBounce] = useState(false);

  const [warningMsg, setWarningMsg] = useState(null);
  const [dismissedBannerId, setDismissedBannerId] = useState(null);
  const [boardScale, setBoardScale] = useState(1);

  const stageWrapRef = useRef(null);
  const tickRef = useRef(null);
  const transferTimerRef = useRef(null);
  const zoomTimerRef = useRef(null);

  const isCircuitActive =
    exp09State.electrolyteFilled &&
    exp09State.powerOn &&
    exp09State.keyClosed &&
    exp09State.cathodeLocation === "voltameter" &&
    !plateTransfer &&
    !exp09State.completed;

  const progress = Math.min(1, exp09State.elapsedSimSec / SIM_DURATION_SEC);
  const liveCurrentA = isCircuitActive ? exp09State.selectedCurrentA : 0;
  const currentCathodeMass = Number(
    (exp09State.initialCathodeG + exp09State.depositedG).toFixed(4)
  );
  const chargeCoulombs = Number((exp09State.selectedCurrentA * exp09State.elapsedSimSec).toFixed(1));
  const results = computeExp09Results(exp09State);

  useEffect(() => {
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
      if (transferTimerRef.current) clearTimeout(transferTimerRef.current);
      if (zoomTimerRef.current) clearTimeout(zoomTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const el = stageWrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      const s = Math.min(1.02, (rect.width - 12) / 740, (rect.height - 24) / 392);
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
      requestAnimationFrame(() => {
        setZoomOpen(true);
      });
    });
  };

  const handleCloseZoom = () => {
    setZoomOpen(false);
    if (zoomTimerRef.current) clearTimeout(zoomTimerRef.current);
    zoomTimerRef.current = setTimeout(() => {
      setZoomMounted(false);
    }, 320);
  };

  useEffect(() => {
    if (!exp09State.pouringElectrolyte) return;
    const t = setTimeout(() => {
      onChangeExp09State((prev) => ({ ...prev, pouringElectrolyte: false }));
    }, 950);
    return () => clearTimeout(t);
  }, [exp09State.pouringElectrolyte, onChangeExp09State]);

  useEffect(() => {
    if (!isCircuitActive) {
      if (tickRef.current) {
        clearInterval(tickRef.current);
        tickRef.current = null;
      }
      return;
    }

    const TICK_MS = 100;
    const simStepSec = (SIM_DURATION_SEC / REAL_DURATION_MS) * TICK_MS;

    tickRef.current = setInterval(() => {
      onChangeExp09State((prev) => {
        if (!prev.powerOn || !prev.keyClosed || prev.completed) return prev;
        const nextSec = Math.min(SIM_DURATION_SEC, prev.elapsedSimSec + simStepSec);
        const depositedG = Number((prev.trueEce * prev.selectedCurrentA * nextSec).toFixed(5));
        const done = nextSec >= SIM_DURATION_SEC;
        return {
          ...prev,
          elapsedSimSec: nextSec,
          depositedG,
          completed: done,
          powerOn: done ? false : prev.powerOn,
          keyClosed: done ? false : prev.keyClosed,
          logged: done
            ? { ...prev.logged, currentA: prev.selectedCurrentA, timeSec: SIM_DURATION_SEC }
            : prev.logged,
        };
      });
    }, TICK_MS);

    return () => {
      if (tickRef.current) {
        clearInterval(tickRef.current);
        tickRef.current = null;
      }
    };
  }, [isCircuitActive, onChangeExp09State]);

  const handleFillElectrolyte = () => {
    onChangeExp09State((prev) => fillElectrolyteExp09(prev));
  };

  const handleAdjustCurrent = (deltaA) => {
    if (exp09State.elapsedSimSec > 0 && !exp09State.completed) {
      flashWarning("Keep current constant during the 15-minute electrolysis run.");
      return;
    }
    onChangeExp09State((prev) => {
      const nextA = Number(Math.max(0.5, Math.min(1.5, prev.selectedCurrentA + deltaA)).toFixed(2));
      const nextV = Number((nextA * 6.0).toFixed(1));
      return { ...prev, selectedCurrentA: nextA, voltageV: nextV };
    });
  };

  const handleTogglePower = () => {
    if (plateTransfer) return;
    if (exp09State.completed) {
      flashWarning("Electrolysis complete! Weigh the final cathode on the Balance for W₂.");
      return;
    }
    if (!exp09State.powerOn) {
      if (!exp09State.electrolyteFilled) {
        flashWarning("Pour acidified CuSO₄ electrolyte into the empty beaker first.");
        return;
      }
      if (exp09State.logged.w1 === null) {
        flashWarning("Log the initial cathode weight (W₁) on the Balance first.");
        return;
      }
      if (exp09State.cathodeLocation !== "voltameter") {
        flashWarning("Dip the Copper Cathode into the Voltameter first.");
        return;
      }
    }
    onChangeExp09State((prev) => ({ ...prev, powerOn: !prev.powerOn }));
  };

  const handleToggleKey = () => {
    if (plateTransfer) return;
    if (exp09State.completed) {
      flashWarning("15-minute run complete! Weigh the final cathode for W₂.");
      return;
    }
    if (!exp09State.keyClosed) {
      if (!exp09State.electrolyteFilled) {
        flashWarning("Pour CuSO₄ electrolyte into the empty beaker first.");
        return;
      }
      if (exp09State.logged.w1 === null) {
        flashWarning("Log initial cathode weight (W₁) first.");
        return;
      }
      if (exp09State.cathodeLocation !== "voltameter") {
        flashWarning("Dip the Copper Cathode into the Voltameter first.");
        return;
      }
    }
    onChangeExp09State((prev) => ({ ...prev, keyClosed: !prev.keyClosed }));
  };

  const handleMoveCathode = (target) => {
    if (plateTransfer) return;
    if (isCircuitActive) {
      flashWarning("Turn OFF the DC Power Supply before removing the cathode.");
      return;
    }
    if (target === "voltameter" && exp09State.logged.w1 === null) {
      flashWarning("Log initial cathode weight (W₁) first.");
      return;
    }

    const modeDir = target === "voltameter" ? "to-voltameter" : "to-balance";
    setPlateTransfer(modeDir);

    if (modeDir === "to-voltameter") {
      setTimeout(() => {
        setSplashRipple(true);
        setTimeout(() => setSplashRipple(false), 750);
      }, 740);
    } else {
      setSplashRipple(true);
      setTimeout(() => setSplashRipple(false), 720);
    }

    if (transferTimerRef.current) clearTimeout(transferTimerRef.current);
    transferTimerRef.current = setTimeout(() => {
      onChangeExp09State((prev) => ({ ...prev, cathodeLocation: target }));
      setPlateTransfer(null);
      if (target === "balance") {
        setPanBounce(true);
        setTimeout(() => setPanBounce(false), 450);
      }
    }, 1150);
  };

  const handleLogWeight = () => {
    if (plateTransfer) return;
    if (exp09State.cathodeLocation !== "balance") {
      flashWarning("Place the Copper Cathode onto the Digital Balance to log its weight.");
      return;
    }
    if (exp09State.logged.w1 === null) {
      onChangeExp09State((prev) => ({
        ...prev,
        logged: { ...prev.logged, w1: prev.initialCathodeG },
      }));
      return;
    }
    if (exp09State.completed && exp09State.logged.w2 === null) {
      onChangeExp09State((prev) => ({
        ...prev,
        logged: {
          ...prev.logged,
          w2: Number((prev.initialCathodeG + prev.depositedG).toFixed(4)),
          currentA: prev.selectedCurrentA,
          timeSec: SIM_DURATION_SEC,
        },
      }));
    }
  };

  const handleFullReset = () => {
    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
    if (transferTimerRef.current) clearTimeout(transferTimerRef.current);
    setPlateTransfer(null);
    setSplashRipple(false);
    setPanBounce(false);
    setDismissedBannerId(null);
    if (onReset) {
      onReset();
    } else {
      onChangeExp09State(createInitialExp09State());
    }
  };

  // Next-step guidance & active glow highlight
  let guideText = "";
  let nextTarget = null; // "voltameter" | "balance" | "psu" | "key" | null

  if (!exp09State.electrolyteFilled) {
    nextTarget = "voltameter";
    guideText = 'Step 1: Click "Fill CuSO₄ Electrolyte" below the empty Copper Voltameter.';
  } else if (exp09State.logged.w1 === null) {
    nextTarget = "balance";
    guideText = 'Step 2: Click "Log W₁" on the bottom bar to record the initial Copper Cathode mass.';
  } else if (exp09State.cathodeLocation !== "voltameter" && !exp09State.completed) {
    nextTarget = "voltameter";
    guideText = 'Step 3: Click "Dip Cathode in Voltameter" to immerse it in the CuSO₄ bath.';
  } else if (!exp09State.completed && !exp09State.powerOn) {
    nextTarget = "psu";
    guideText = `Step 4: Adjust DC Supply (${exp09State.selectedCurrentA.toFixed(2)} A) and switch Mains Power ON.`;
  } else if (!exp09State.completed && !exp09State.keyClosed) {
    nextTarget = "key";
    guideText = "Step 5: Click the Brass Plug Key to close the circuit and start electrolysis.";
  } else if (isCircuitActive) {
    guideText = "Electrolysis running (15 min = 20 s) — expand the Ion & e⁻ Zoom to watch Cu²⁺ plating!";
  } else if (exp09State.completed && exp09State.cathodeLocation !== "balance") {
    nextTarget = "voltameter";
    guideText = 'Step 6: 15:00 complete! Click "Weigh Final Cathode (W₂)" below the Balance.';
  } else if (exp09State.completed && exp09State.logged.w2 === null) {
    nextTarget = "balance";
    guideText = 'Step 7: Click "Log W₂" on the bottom bar to compute Copper ECE (Z).';
  } else {
    guideText = `Practical complete — Electrochemical Equivalent Z = ${results?.zValue?.toFixed(6)} g/C.`;
  }

  const simSecInt = Math.round(exp09State.elapsedSimSec);
  const mm = String(Math.floor(simSecInt / 60)).padStart(2, "0");
  const ss = String(simSecInt % 60).padStart(2, "0");

  const completionPopup =
    results?.zValue != null
      ? {
          id: "exp09-done",
          title: `Electrolysis Complete — Z = ${results.zValue.toFixed(6)} g/C`,
          subtitle: `Deposited W = ${results.depositedW.toFixed(4)} g at ${results.currentA.toFixed(2)} A for 900 s.`,
          ctaLabel: "Move to Lab Report",
          onCta: () => onOpenViva?.(),
        }
      : null;

  const activePopupId = completionPopup?.id || null;
  useEffect(() => {
    if (!activePopupId) setDismissedBannerId(null);
  }, [activePopupId]);

  const showCompletionPopup = Boolean(completionPopup);

  const showStaticOnBalance = exp09State.cathodeLocation === "balance" && !plateTransfer;
  const showStaticInVolt = exp09State.cathodeLocation === "voltameter" && !plateTransfer;

  const balanceDisplay = showStaticOnBalance ? `${currentCathodeMass.toFixed(4)} g` : "0.0000 g";
  const logLabel = exp09State.logged.w1 === null ? "Log W₁" : "Log W₂";
  const canLogNow =
    showStaticOnBalance &&
    ((exp09State.electrolyteFilled && exp09State.logged.w1 === null) ||
      (exp09State.completed && exp09State.logged.w2 === null));

  // Zero-Crossing Series Circuit Paths on 740 x 392 Stage
  const W1 = "M 56 126 L 56 206";
  const W2 = "M 132 206 L 132 172 L 280 172 L 280 199";
  const W3 = "M 376 199 L 376 165 L 704 165 L 704 82 L 654 82";
  const W4 = "M 542 82 L 490 82 L 490 102 L 454 102";
  const W5 = "M 276 102 L 244 102 L 244 157 L 104 157 L 104 126";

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
        @keyframes wireFlow {
          0%   { stroke-dashoffset: 24; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes zoomEFlow {
          0%   { stroke-dashoffset: 36; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes zoomCuDrift {
          0%   { transform: translateX(0px); opacity: 0; }
          14%  { opacity: 1; }
          86%  { opacity: 1; }
          100% { transform: translateX(196px); opacity: 0; }
        }
        @keyframes so4Bob {
          0%, 100% { transform: translateY(0px); }
          50%      { transform: translateY(-5px); }
        }
        @keyframes pourStreamAnim {
          0%   { stroke-dashoffset: 24; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes miniIonPulse {
          0%   { transform: translateX(0px); opacity: 0; }
          18%  { opacity: 0.95; }
          82%  { opacity: 0.95; }
          100% { transform: translateX(68px); opacity: 0; }
        }
        @keyframes valencePopupIn {
          0%   { opacity: 0; transform: translate(-50%, 8px) scale(0.97); }
          100% { opacity: 1; transform: translate(-50%, 0px) scale(1); }
        }
        @keyframes cathodeToVolt {
          0%   { transform: translate(593px, 200px) rotate(90deg) scale(0.84); }
          26%  { transform: translate(593px, 102px) rotate(42deg) scale(0.96); }
          62%  { transform: translate(366px, 102px) rotate(0deg) scale(1); }
          100% { transform: translate(366px, 216px) rotate(0deg) scale(1); }
        }
        @keyframes cathodeToBalance {
          0%   { transform: translate(366px, 216px) rotate(0deg) scale(1); }
          34%  { transform: translate(366px, 102px) rotate(0deg) scale(1); }
          70%  { transform: translate(593px, 102px) rotate(90deg) scale(0.92); }
          100% { transform: translate(593px, 200px) rotate(90deg) scale(0.84); }
        }
        @keyframes dipRipple {
          0%   { transform: scale(0.4); opacity: 0.95; }
          100% { transform: scale(2.6); opacity: 0; }
        }
        @keyframes panSettle {
          0%   { transform: translateY(0px); }
          35%  { transform: translateY(3px); }
          70%  { transform: translateY(-0.8px); }
          100% { transform: translateY(0px); }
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

      {/* TOP HUD ROW: Chronometer + Step Pill + Mini Zoom Card */}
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
            border: `1px solid ${isCircuitActive ? "rgba(56, 189, 248, 0.55)" : "var(--glass-border)"}`,
            background: "rgba(9, 16, 30, 0.86)",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            flexShrink: 0,
            boxShadow: "0 10px 24px rgba(0, 0, 0, 0.38)",
          }}
        >
          <svg width="52" height="52" viewBox="0 0 60 60">
            <circle cx="30" cy="30" r="25" fill="rgba(2,6,23,0.75)" stroke="rgba(148,163,184,0.18)" strokeWidth="3.5" />
            <circle
              cx="30"
              cy="30"
              r="25"
              fill="none"
              stroke={exp09State.completed ? "#22c55e" : "#38bdf8"}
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
            <circle cx="30" cy="30" r="2.6" fill="#38bdf8" />
          </svg>
          <div className="tabular-nums" style={{ lineHeight: 1.1 }}>
            <div style={{ fontSize: "8.5px", fontWeight: 800, letterSpacing: "0.1em", color: "var(--text-muted)" }}>
              TIMER (15 MIN)
            </div>
            <div style={{ fontSize: "24px", fontWeight: 800, color: exp09State.completed ? "#4ade80" : "#f8fafc", marginTop: "2px" }}>
              {mm}:{ss}
            </div>
            <div style={{ fontSize: "10px", color: "var(--accent)", fontWeight: 700, marginTop: "2px" }}>
              {simSecInt} / {SIM_DURATION_SEC} s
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
          <Zap size={14} color="var(--accent)" style={{ flexShrink: 0 }} />
          <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>{guideText}</span>
        </div>

        <div
          onClick={handleOpenZoom}
          className="apple-glass"
          title="Click to expand Microscopic Ion & Electron View"
          style={{
            width: "196px",
            padding: "7px 9px",
            borderRadius: "14px",
            border: `1px solid ${isCircuitActive ? "rgba(56, 189, 248, 0.55)" : "var(--glass-border)"}`,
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
              <Microscope size={12} color="var(--accent)" />
              <span style={{ fontSize: "9.5px", fontWeight: 800, color: "var(--accent)" }}>Ion &amp; e⁻ Zoom</span>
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
            <MicroscopicChamberSVG
              electrolyteFilled={exp09State.electrolyteFilled}
              isFlowing={isCircuitActive}
              currentA={exp09State.selectedCurrentA}
              progress={progress}
              compact
            />
          </div>
        </div>
      </div>

      {/* OPEN-BENCH AUTO-SCALING CIRCUIT STAGE (NO OUTER BOX) */}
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
            width: "740px",
            height: "392px",
            transform: `scale(${boardScale})`,
            transformOrigin: "center center",
            flexShrink: 0,
          }}
        >
          {/* 1. 12V DC Power Supply */}
          <div style={{ position: "absolute", left: "16px", top: "14px", zIndex: 2 }}>
            <DcPowerSupply
              powerOn={exp09State.powerOn}
              voltageV={exp09State.voltageV}
              currentA={exp09State.selectedCurrentA}
              highlight={nextTarget === "psu"}
              onTogglePower={handleTogglePower}
              onAdjustCurrent={handleAdjustCurrent}
            />
          </div>

          {/* 2. Series Rheostat */}
          <div style={{ position: "absolute", left: "258px", top: "24px", zIndex: 2 }}>
            <RheostatProp currentA={exp09State.selectedCurrentA} />
          </div>

          {/* 3. Brass Plug Key */}
          <div style={{ position: "absolute", left: "516px", top: "26px", zIndex: 2 }}>
            <PlugKey
              closed={exp09State.keyClosed}
              highlight={nextTarget === "key"}
              onToggle={handleToggleKey}
            />
          </div>

          {/* 4. DC Ammeter */}
          <div style={{ position: "absolute", left: "16px", top: "192px", zIndex: 2 }}>
            <DigitalAmmeter readingA={liveCurrentA} active={isCircuitActive} />
          </div>

          {/* 5. Copper Voltameter */}
          <div style={{ position: "absolute", left: "204px", top: "186px", zIndex: 2 }}>
            <CopperVoltameter
              electrolyteFilled={exp09State.electrolyteFilled}
              pouringElectrolyte={exp09State.pouringElectrolyte}
              hasCathode={showStaticInVolt}
              splashRipple={splashRipple}
              isFlowing={isCircuitActive}
              progress={progress}
              highlight={nextTarget === "voltameter"}
            />

            {!exp09State.electrolyteFilled && (
              <button
                onClick={handleFillElectrolyte}
                style={{
                  position: "absolute",
                  bottom: "-32px",
                  left: "50%",
                  transform: "translateX(-50%)",
                  zIndex: 5,
                  border: "none",
                  cursor: "pointer",
                  padding: "6px 13px",
                  borderRadius: "999px",
                  fontSize: "10.5px",
                  fontWeight: 800,
                  background: "var(--accent)",
                  color: "#0f172a",
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  boxShadow: "0 8px 18px rgba(0,0,0,0.5)",
                  whiteSpace: "nowrap",
                }}
              >
                <Droplets size={12} />
                <span>Fill CuSO₄ Electrolyte</span>
              </button>
            )}

            {exp09State.electrolyteFilled &&
              exp09State.logged.w1 !== null &&
              showStaticOnBalance &&
              !exp09State.completed && (
                <button
                  onClick={() => handleMoveCathode("voltameter")}
                  style={{
                    position: "absolute",
                    bottom: "-32px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    zIndex: 5,
                    border: "none",
                    cursor: "pointer",
                    padding: "6px 13px",
                    borderRadius: "999px",
                    fontSize: "10.5px",
                    fontWeight: 800,
                    background: "var(--accent)",
                    color: "#0f172a",
                    boxShadow: "0 8px 18px rgba(0,0,0,0.5)",
                    whiteSpace: "nowrap",
                  }}
                >
                  Dip Cathode in Voltameter →
                </button>
              )}
          </div>

          {/* 6. Digital Electronic Balance */}
          <div style={{ position: "absolute", left: "482px", top: "186px", zIndex: 2 }}>
            <CathodeBalance
              massText={balanceDisplay}
              hasCathode={showStaticOnBalance}
              panBounce={panBounce}
              highlight={nextTarget === "balance"}
              progress={progress}
            />

            {exp09State.completed && showStaticInVolt && (
              <button
                onClick={() => handleMoveCathode("balance")}
                style={{
                  position: "absolute",
                  bottom: "-32px",
                  left: "50%",
                  transform: "translateX(-50%)",
                  zIndex: 5,
                  border: "none",
                  cursor: "pointer",
                  padding: "6px 13px",
                  borderRadius: "999px",
                  fontSize: "10.5px",
                  fontWeight: 800,
                  background: "#22c55e",
                  color: "#052e16",
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  boxShadow: "0 8px 18px rgba(0,0,0,0.5)",
                  whiteSpace: "nowrap",
                }}
              >
                <Scale size={12} />
                <span>Weigh Final Cathode (W₂)</span>
              </button>
            )}
          </div>

          {/* Flying Copper Cathode Transfer Animation */}
          {plateTransfer && (
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                width: "22px",
                height: "100px",
                zIndex: 12,
                pointerEvents: "none",
                transformOrigin: "center center",
                animation:
                  plateTransfer === "to-voltameter"
                    ? "cathodeToVolt 1.15s cubic-bezier(0.32, 0.72, 0.25, 1) forwards"
                    : "cathodeToBalance 1.15s cubic-bezier(0.32, 0.72, 0.25, 1) forwards",
                filter: "drop-shadow(0 8px 14px rgba(0,0,0,0.55))",
              }}
            >
              <svg width="24" height="100" viewBox="0 0 24 100">
                <defs>
                  <linearGradient id="flyingCuGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#9a3412" />
                    <stop offset="50%" stopColor="#fb923c" />
                    <stop offset="100%" stopColor="#7c2d12" />
                  </linearGradient>
                </defs>
                <rect x="2" y="0" width="20" height="100" rx="2.5" fill="url(#flyingCuGrad)" stroke="#fbbf24" strokeWidth="1.2" />
                {progress > 0.1 && (
                  <rect x="2" y="24" width={Math.min(6, progress * 5.2)} height="74" rx="1.5" fill="#fde047" opacity="0.9" />
                )}
              </svg>
            </div>
          )}

          {/* Zero-Crossing Series Circuit Wires */}
          <svg
            width="740"
            height="392"
            viewBox="0 0 740 392"
            style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 3 }}
          >
            <path d={W1} fill="none" stroke="#ef4444" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" opacity="0.92" />
            <path d={W2} fill="none" stroke="#f97316" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" opacity="0.92" />
            <path d={W3} fill="none" stroke="#38bdf8" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" opacity="0.9" />
            <path d={W4} fill="none" stroke="#38bdf8" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" opacity="0.9" />
            <path d={W5} fill="none" stroke="#38bdf8" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" opacity="0.9" />

            {[
              { x: 56, y: 126, c: "#ef4444" },
              { x: 104, y: 126, c: "#38bdf8" },
              { x: 56, y: 206, c: "#ef4444" },
              { x: 132, y: 206, c: "#f97316" },
              { x: 280, y: 199, c: "#f97316" },
              { x: 376, y: 199, c: "#38bdf8" },
              { x: 654, y: 82, c: "#38bdf8" },
              { x: 542, y: 82, c: "#38bdf8" },
              { x: 454, y: 102, c: "#38bdf8" },
              { x: 276, y: 102, c: "#38bdf8" },
            ].map((pt, i) => (
              <circle key={i} cx={pt.x} cy={pt.y} r="4.2" fill={pt.c} stroke="#0f172a" strokeWidth="1.3" />
            ))}

            {isCircuitActive && (
              <>
                <path d={W1} fill="none" stroke="#fde047" strokeWidth="2.5" strokeLinejoin="round" strokeDasharray="6 18" style={{ animation: "wireFlow 0.9s linear infinite" }} />
                <path d={W2} fill="none" stroke="#fde047" strokeWidth="2.5" strokeLinejoin="round" strokeDasharray="6 18" style={{ animation: "wireFlow 0.9s linear infinite" }} />
                <path d={W3} fill="none" stroke="#bae6fd" strokeWidth="2.5" strokeLinejoin="round" strokeDasharray="6 18" style={{ animation: "wireFlow 0.9s linear infinite" }} />
                <path d={W4} fill="none" stroke="#bae6fd" strokeWidth="2.5" strokeLinejoin="round" strokeDasharray="6 18" style={{ animation: "wireFlow 0.9s linear infinite" }} />
                <path d={W5} fill="none" stroke="#bae6fd" strokeWidth="2.5" strokeLinejoin="round" strokeDasharray="6 18" style={{ animation: "wireFlow 0.9s linear infinite" }} />
              </>
            )}
          </svg>
        </div>
      </div>

      {/* Zoom-In Modal */}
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
              border: "1px solid rgba(56, 189, 248, 0.45)",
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
                    background: "rgba(56, 189, 248, 0.14)",
                    border: "1px solid rgba(56, 189, 248, 0.35)",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <Microscope size={15} color="var(--accent)" />
                </div>
                <div>
                  <div style={{ fontSize: "13px", fontWeight: 800, color: "var(--text-primary)" }}>
                    Microscopic Copper Electrolysis View
                  </div>
                  <div style={{ fontSize: "10.5px", color: "var(--text-muted)" }}>
                    Live Cu²⁺ migration, anode dissolution &amp; cathodic deposition
                  </div>
                </div>
              </div>
              <button
                onClick={handleCloseZoom}
                title="Minimize"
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

            <MicroscopicChamberSVG
              electrolyteFilled={exp09State.electrolyteFilled}
              isFlowing={isCircuitActive}
              currentA={exp09State.selectedCurrentA}
              progress={progress}
            />

            <div className="tabular-nums" style={{ marginTop: "10px", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "8px" }}>
              {[
                { label: "ANODE LOSS (−Δm)", val: `−${exp09State.depositedG.toFixed(4)} g`, color: "#fb923c" },
                { label: "CATHODE GAIN (+Δm)", val: `+${exp09State.depositedG.toFixed(4)} g`, color: "#4ade80" },
                { label: "LIVE CURRENT (I)", val: `${liveCurrentA.toFixed(2)} A`, color: "#38bdf8" },
                { label: "CHARGE (Q = I·t)", val: `${chargeCoulombs.toFixed(1)} C`, color: "#fde047" },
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
                  <div style={{ fontSize: "12.5px", fontWeight: 800, color: stat.color, marginTop: "2px" }}>
                    {stat.val}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Completion Notification */}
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
            {logLabel} ({balanceDisplay})
          </span>
        </button>

        <button
          onClick={handleFullReset}
          title="Reset EXP-09 circuit, electrolyte, and weights"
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