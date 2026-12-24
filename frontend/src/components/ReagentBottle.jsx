import React from "react";

export default function ReagentBottle({ chemical, size = "sm", tilted = false }) {
  const isAmber = chemical?.bottle_glass === "amber";
  const liquidRgba = chemical?.rgba || "rgba(186, 230, 253, 0.45)";
  const uid = `bottle-${chemical?.id || "default"}-${size}`;

  const dims = size === "sm" ? { w: 46, h: 62 } : { w: 58, h: 78 };

  const glassBodyFill = isAmber
    ? "rgba(180, 83, 9, 0.30)"
    : "rgba(255, 255, 255, 0.24)";

  const glassStroke = isAmber
    ? "rgba(245, 158, 11, 0.78)"
    : "rgba(148, 163, 184, 0.55)";

  return (
    <div
      style={{
        width: `${dims.w}px`,
        height: `${dims.h}px`,
        flexShrink: 0,
        display: "grid",
        placeItems: "center",
      }}
    >
      <svg
        width={dims.w}
        height={dims.h}
        viewBox="0 0 60 82"
        style={{
          width: `${dims.w}px`,
          height: `${dims.h}px`,
          overflow: "visible",
          transform: tilted ? "rotate(-52deg)" : "rotate(0deg)",
          transition: "transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)",
          filter: "drop-shadow(0 6px 10px rgba(15, 23, 42, 0.14))",
        }}
      >
        <defs>
          <clipPath id={`${uid}-clip`}>
            <path d="M 14 31 Q 14 25 22 23 L 38 23 Q 46 25 46 31 L 46 72 Q 46 76 41 76 L 19 76 Q 14 76 14 72 Z" />
          </clipPath>
          <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgba(255,255,255,0.95)" />
            <stop offset="50%" stopColor={glassStroke} />
            <stop offset="100%" stopColor="rgba(255,255,255,0.82)" />
          </linearGradient>
        </defs>

        {/* Stopper Cap */}
        <rect
          x="22"
          y="4"
          width="16"
          height="9"
          rx="2.5"
          fill={isAmber ? "#78350f" : "#334155"}
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="0.9"
        />
        {/* Bottle Neck */}
        <rect
          x="24"
          y="13"
          width="12"
          height="10"
          fill={glassBodyFill}
          stroke={`url(#${uid}-rim)`}
          strokeWidth="1.3"
        />

        {/* Layer 1: Optical Borosilicate Body */}
        <path
          d="M 13 31 Q 13 24 22 22 L 38 22 Q 47 24 47 31 L 47 73 Q 47 77 41 77 L 19 77 Q 13 77 13 73 Z"
          fill={glassBodyFill}
          stroke={`url(#${uid}-rim)`}
          strokeWidth="1.6"
        />

        {/* Layer 2: Solution Liquid & Concave Meniscus */}
        <g clipPath={`url(#${uid}-clip)`}>
          <rect x="13" y="37" width="34" height="40" fill={liquidRgba} />
          <path
            d="M 14 37 Q 30 41 46 37"
            fill="none"
            stroke="rgba(255,255,255,0.9)"
            strokeWidth="1.6"
          />
        </g>

        {/* Layer 3: Specular Glass Highlight */}
        <rect x="17" y="29" width="3.2" height="42" rx="1.6" fill="rgba(255, 255, 255, 0.52)" />

        {/* Layer 4: Frosted Reagent Label Badge */}
        <rect
          x="16.5"
          y="46"
          width="27"
          height="19"
          rx="4"
          fill="rgba(255, 255, 255, 0.86)"
          stroke="rgba(15, 23, 42, 0.14)"
          strokeWidth="0.7"
        />
        <text x="30" y="55" textAnchor="middle" fontSize="6.4" fontWeight="800" fill="#0f172a">
          {(chemical?.formula || "").slice(0, 7)}
        </text>
        <text
          x="30"
          y="62"
          textAnchor="middle"
          fontSize="5.2"
          fontWeight="700"
          fill="#475569"
          className="tabular-nums"
        >
          {chemical?.default_concentration ? `${chemical.default_concentration}${chemical.unit}` : "Sample"}
        </text>
      </svg>
    </div>
  );
}