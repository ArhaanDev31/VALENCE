import React, { useId } from "react";

// Approximate inner half-width of the conical flask at a given SVG y coordinate
function getFlaskInnerBounds(y) {
  const centerX = 90;
  let halfW = 24;
  if (y <= 75) {
    halfW = 24;
  } else if (y >= 182) {
    const t = Math.min(1, (y - 182) / 20);
    halfW = 58 - t * 6;
  } else {
    const t = (y - 75) / (182 - 75);
    halfW = 24 + 34 * Math.pow(t, 0.88);
  }
  const pad = 6;
  return {
    left: centerX - halfW + pad,
    right: centerX + halfW - pad,
  };
}

export function getVesselMeniscusSvgY(type, fillRatio) {
  const clamped = Math.max(0, Math.min(0.96, fillRatio || 0));
  if (type === "beaker") {
    return 204 - 142 * Math.pow(clamped, 0.85);
  }
  return 202 - 126 * Math.pow(clamped, 0.72);
}

const VESSEL_ANIM_CSS = `
  @keyframes valenceFlaskSwirl {
    0%, 100% {
      transform: translate3d(0px, -13px, 0px) rotate(0deg);
    }
    25% {
      transform: translate3d(-4px, -14.5px, 0px) rotate(-2.2deg);
    }
    50% {
      transform: translate3d(0px, -13px, 0px) rotate(0deg);
    }
    75% {
      transform: translate3d(4px, -14.5px, 0px) rotate(2.2deg);
    }
  }

  @keyframes valenceBeakerSwirl {
    0%, 100% {
      transform: translate3d(0px, -13px, 0px) rotate(0deg);
    }
    25% {
      transform: translate3d(-3px, -14.5px, 0px) rotate(-1.7deg);
    }
    50% {
      transform: translate3d(0px, -13px, 0px) rotate(0deg);
    }
    75% {
      transform: translate3d(3px, -14.5px, 0px) rotate(1.7deg);
    }
  }

  @keyframes waterWaveForward {
    0% {
      transform: translateX(0px);
    }
    100% {
      transform: translateX(-140px);
    }
  }

  @keyframes waterWaveBackward {
    0% {
      transform: translateX(-140px);
    }
    100% {
      transform: translateX(0px);
    }
  }

  @keyframes valenceBubbleClimb {
    0% {
      transform: translate3d(0px, 6px, 0px) scale(0.75);
      opacity: 0;
    }
    30% {
      opacity: 0.72;
    }
    80% {
      opacity: 0.45;
    }
    100% {
      transform: translate3d(3px, -22px, 0px) scale(1.15);
      opacity: 0;
    }
  }

  .valence-swirl-flask {
    animation: valenceFlaskSwirl 1.1s ease-in-out infinite;
    transform-origin: 50% 34%;
    will-change: transform;
  }

  .valence-swirl-beaker {
    animation: valenceBeakerSwirl 1.1s ease-in-out infinite;
    transform-origin: 50% 34%;
    will-change: transform;
  }

  .water-wave-front {
    animation: waterWaveForward 3.2s linear infinite;
    will-change: transform;
  }

  .water-wave-back {
    animation: waterWaveBackward 4.6s linear infinite;
    will-change: transform;
  }

  .water-wave-front-swirl {
    animation: waterWaveForward 0.95s linear infinite;
    will-change: transform;
  }

  .water-wave-back-swirl {
    animation: waterWaveBackward 1.35s linear infinite;
    will-change: transform;
  }

  .valence-water-bubble {
    animation: valenceBubbleClimb 1.15s ease-in-out infinite;
  }
`;

export default function GlassVessel({
  type = "flask",
  fillRatio = 0.0,
  liquidRgba = "rgba(186, 230, 253, 0.25)",
  secondaryRgba = null,
  precipitate = false,
  precipitateRgba = "rgba(255,255,255,0.85)",
  precipitateAmount = 1.0,
  swirling = false,
  buretteReadingMl = 0.0,
  snapHighlight = false,
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const maxClamp = type === "burette" ? 1.0 : 0.96;
  const clamped = Math.max(0, Math.min(maxClamp, fillRatio));

  // ==================== 50 mL GRADUATED BURETTE ====================
  if (type === "burette") {
    const buretteGlassId = `burette-glass-thick-${uid}`;
    const buretteStopcockId = `burette-stopcock-metal-${uid}`;

    const tubeHeight = 250;
    const liquidH = tubeHeight * clamped;
    const liquidY = 24 + (tubeHeight - liquidH);

    const barrelX = 15;
    const barrelW = 24;
    const innerX = 16.4;
    const innerW = 21.2;
    const centerX = 27;

    return (
      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div
          className="apple-glass-pill tabular-nums"
          style={{
            position: "absolute",
            left: "72px",
            top: `${Math.max(12, Math.min(242, liquidY - 14))}px`,
            padding: "4px 10px",
            fontSize: "11px",
            fontWeight: 700,
            color: "var(--accent)",
            whiteSpace: "nowrap",
            transition: "top 0.22s ease",
            boxShadow: "0 4px 16px rgba(0,0,0,0.25)",
          }}
        >
          <div style={{ fontSize: "9px", color: "var(--text-muted)", fontWeight: 600 }}>MENISCUS</div>
          <div>{buretteReadingMl.toFixed(2)} mL</div>
        </div>

        <svg
          width="62"
          height="340"
          viewBox="0 0 62 340"
          style={{
            marginLeft: "10px",
            filter: snapHighlight ? "drop-shadow(0 0 12px var(--accent))" : "none",
            transition: "filter 0.2s ease",
          }}
        >
          <defs>
            <linearGradient id={buretteGlassId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(255,255,255,0.52)" />
              <stop offset="18%" stopColor="rgba(255,255,255,0.12)" />
              <stop offset="50%" stopColor="rgba(255,255,255,0.04)" />
              <stop offset="82%" stopColor="rgba(255,255,255,0.10)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.44)" />
            </linearGradient>
            <linearGradient id={buretteStopcockId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7dd3fc" />
              <stop offset="50%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>
          </defs>

          {/* Translucent flared upper end matching the barrel glass gradient */}
          <path
            d="M 11 9 Q 15 16 15 22 L 39 22 Q 39 16 43 9 Z"
            fill={`url(#${buretteGlassId})`}
          />
          {/* Left & right glass reflections on the flared mouth */}
          <path
            d="M 15.5 11 Q 18.5 16.5 19.5 22"
            fill="none"
            stroke="rgba(255,255,255,0.34)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M 38.5 11 Q 35.5 16.5 34.5 22"
            fill="none"
            stroke="rgba(255,255,255,0.2)"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          {/* Outer glass rim contour */}
          <path
            d="M 11 9 Q 15 16 15 22 L 39 22 Q 39 16 43 9"
            fill="none"
            stroke="rgba(255,255,255,0.78)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Translucent elliptical top opening */}
          <ellipse
            cx={centerX}
            cy="9"
            rx="16"
            ry="2.8"
            fill="rgba(255,255,255,0.12)"
            stroke="rgba(255,255,255,0.7)"
            strokeWidth="1.4"
          />

          <rect
            x={barrelX}
            y="22"
            width={barrelW}
            height="256"
            rx="2.5"
            fill={`url(#${buretteGlassId})`}
            stroke="rgba(255,255,255,0.68)"
            strokeWidth="2"
          />

          {clamped > 0.005 && (
            <g>
              <rect
                x={innerX}
                y={liquidY}
                width={innerW}
                height={liquidH}
                fill={liquidRgba}
                style={{ transition: "all 0.22s ease" }}
              />
              <rect x={innerX} y={liquidY} width="4" height={liquidH} fill="rgba(255,255,255,0.16)" />
              <path
                d={`M ${innerX} ${liquidY} Q ${centerX} ${liquidY + 3.8} ${innerX + innerW} ${liquidY}`}
                fill="none"
                stroke="rgba(255,255,255,0.9)"
                strokeWidth="1.6"
              />
            </g>
          )}

          <line
            x1="19.5"
            y1="26"
            x2="19.5"
            y2="274"
            stroke="rgba(255,255,255,0.34)"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {Array.from({ length: 26 }).map((_, idx) => {
            const ml = idx * 2;
            const y = 24 + (idx / 25) * 250;
            const isMajor = ml % 10 === 0;
            return (
              <g key={ml}>
                <line
                  x1={barrelX}
                  y1={y}
                  x2={isMajor ? barrelX + 10 : barrelX + 6}
                  y2={y}
                  stroke="rgba(255,255,255,0.72)"
                  strokeWidth={isMajor ? "1.4" : "0.9"}
                />
                {isMajor && (
                  <text x={barrelX + barrelW + 3} y={y + 3} fontSize="8" fill="rgba(255,255,255,0.82)" fontWeight="700">
                    {ml}
                  </text>
                )}
              </g>
            );
          })}

          <rect
            x="21.5"
            y="278"
            width="11"
            height="17"
            rx="1.5"
            fill="rgba(226,232,240,0.35)"
            stroke="rgba(255,255,255,0.7)"
            strokeWidth="1.4"
          />
          <rect
            x="8"
            y="283.5"
            width="38"
            height="6.5"
            rx="3.2"
            fill={`url(#${buretteStopcockId})`}
            stroke="#e0f2fe"
            strokeWidth="0.9"
          />
          <circle cx={centerX} cy="286.75" r="4.5" fill="#f0f9ff" stroke="#0369a1" strokeWidth="1.1" />

          <path
            d="M 22.5 295 L 25.5 328 L 28.5 328 L 31.5 295 Z"
            fill="rgba(226,232,240,0.28)"
            stroke="rgba(255,255,255,0.72)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    );
  }

  // ==================== 250 mL GLASS BEAKER ====================
  if (type === "beaker") {
    const beakerInteriorId = `beaker-interior-${uid}`;
    const beakerSheenId = `beaker-glass-sheen-${uid}`;
    const beakerBloomId = `beaker-merge-bloom-${uid}`;

    const liquidTopY = getVesselMeniscusSvgY("beaker", clamped);
    const liquidH = 204 - liquidTopY;

    const beakerTicks = [];
    for (let ml = 10; ml <= 240; ml += 10) {
      const y = Math.round(getVesselMeniscusSvgY("beaker", ml / 250));
      const isMajor = ml % 50 === 0;
      const isMid = ml % 25 === 0 && !isMajor;
      beakerTicks.push({ ml, y, isMajor, isMid });
    }

    return (
      <div
        className={swirling ? "valence-swirl-beaker" : ""}
        style={{
          position: "relative",
          filter: snapHighlight ? "drop-shadow(0 0 18px var(--accent))" : "drop-shadow(0 16px 28px rgba(0,0,0,0.28))",
          transition: "filter 0.25s ease",
        }}
      >
        <style>{VESSEL_ANIM_CSS}</style>
        <svg width="180" height="225" viewBox="0 0 180 225">
          <defs>
            <clipPath id={beakerInteriorId}>
              <path d="M 38 56 L 38 196 Q 38 206 48 206 L 132 206 Q 142 206 142 196 L 142 56 Z" />
            </clipPath>
            <linearGradient id={beakerSheenId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(255,255,255,0.42)" />
              <stop offset="18%" stopColor="rgba(255,255,255,0.08)" />
              <stop offset="82%" stopColor="rgba(255,255,255,0.04)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.34)" />
            </linearGradient>
            <radialGradient id={beakerBloomId} cx="50%" cy="22%" r="72%">
              <stop offset="0%" stopColor={secondaryRgba || liquidRgba} stopOpacity="0.96" />
              <stop offset="55%" stopColor={secondaryRgba || liquidRgba} stopOpacity="0.62" />
              <stop offset="100%" stopColor={secondaryRgba || liquidRgba} stopOpacity="0" />
            </radialGradient>
          </defs>

          <g clipPath={`url(#${beakerInteriorId})`}>
            {clamped > 0.004 && (
              <g>
                <rect
                  x="34"
                  y={liquidTopY}
                  width="112"
                  height={liquidH + 10}
                  fill={liquidRgba}
                  style={{ transition: "all 0.35s ease" }}
                />

                {secondaryRgba && (
                  <rect
                    key={secondaryRgba}
                    className="animate-color-merge"
                    x="34"
                    y={liquidTopY}
                    width="112"
                    height={liquidH + 10}
                    fill={`url(#${beakerBloomId})`}
                  />
                )}

                {swirling && liquidH > 10 && (
                  <g>
                    <circle className="valence-water-bubble" cx="62" cy={Math.min(195, liquidTopY + liquidH * 0.7)} r="1.7" fill="rgba(255,255,255,0.6)" style={{ animationDelay: "0s" }} />
                    <circle className="valence-water-bubble" cx="90" cy={Math.min(195, liquidTopY + liquidH * 0.8)} r="2.1" fill="rgba(255,255,255,0.48)" style={{ animationDelay: "0.35s" }} />
                    <circle className="valence-water-bubble" cx="118" cy={Math.min(195, liquidTopY + liquidH * 0.65)} r="1.6" fill="rgba(255,255,255,0.55)" style={{ animationDelay: "0.7s" }} />
                  </g>
                )}

                {/* Back Wave */}
                <path
                  className={swirling ? "water-wave-back-swirl" : "water-wave-back"}
                  d={
                    swirling
                      ? `M 0 ${liquidTopY} Q 35 ${liquidTopY - 7} 70 ${liquidTopY} T 140 ${liquidTopY} T 210 ${liquidTopY} T 280 ${liquidTopY} T 350 ${liquidTopY} L 350 ${liquidTopY + 18} L 0 ${liquidTopY + 18} Z`
                      : `M 0 ${liquidTopY} Q 35 ${liquidTopY - 2.5} 70 ${liquidTopY} T 140 ${liquidTopY} T 210 ${liquidTopY} T 280 ${liquidTopY} T 350 ${liquidTopY} L 350 ${liquidTopY + 12} L 0 ${liquidTopY + 12} Z`
                  }
                  fill={liquidRgba}
                  opacity="0.55"
                />

                {/* Front Wave Fill (no stroke, so no bottom line) */}
                <path
                  className={swirling ? "water-wave-front-swirl" : "water-wave-front"}
                  d={
                    swirling
                      ? `M 0 ${liquidTopY} Q 35 ${liquidTopY + 7} 70 ${liquidTopY} T 140 ${liquidTopY} T 210 ${liquidTopY} T 280 ${liquidTopY} T 350 ${liquidTopY} L 350 ${liquidTopY + 18} L 0 ${liquidTopY + 18} Z`
                      : `M 0 ${liquidTopY} Q 35 ${liquidTopY + 2} 70 ${liquidTopY} T 140 ${liquidTopY} T 210 ${liquidTopY} T 280 ${liquidTopY} T 350 ${liquidTopY} L 350 ${liquidTopY + 12} L 0 ${liquidTopY + 12} Z`
                  }
                  fill="rgba(255, 255, 255, 0.22)"
                />

                {/* Top Meniscus Rim Only (open path, no bottom edge) */}
                <path
                  className={swirling ? "water-wave-front-swirl" : "water-wave-front"}
                  d={
                    swirling
                      ? `M 0 ${liquidTopY} Q 35 ${liquidTopY + 7} 70 ${liquidTopY} T 140 ${liquidTopY} T 210 ${liquidTopY} T 280 ${liquidTopY} T 350 ${liquidTopY}`
                      : `M 0 ${liquidTopY} Q 35 ${liquidTopY + 2} 70 ${liquidTopY} T 140 ${liquidTopY} T 210 ${liquidTopY} T 280 ${liquidTopY} T 350 ${liquidTopY}`
                  }
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.9)"
                  strokeWidth="1.5"
                />

                {precipitate && precipitateAmount > 0.01 && (() => {
                  const amt = Math.max(0, Math.min(1, precipitateAmount));
                  const count = Math.max(1, Math.round(18 * amt));
                  return (
                    <g opacity={0.35 + 0.55 * amt} style={{ transition: "opacity 0.4s ease" }}>
                      {Array.from({ length: count }).map((_, i) => (
                        <circle
                          key={i}
                          cx={46 + ((i * 19) % 88)}
                          cy={186 + ((i * 7) % 16)}
                          r={1.6 + (i % 3) * 0.6}
                          fill={precipitateRgba}
                        />
                      ))}
                    </g>
                  );
                })()}
              </g>
            )}
          </g>

          <path
            d="M 31 48 Q 36 50 37 56 L 37 196 Q 37 207 48 207 L 132 207 Q 143 207 143 196 L 143 56 Q 144 50 148 48"
            fill={`url(#${beakerSheenId})`}
            stroke="rgba(255,255,255,0.74)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          <ellipse cx="90" cy="49" rx="54" ry="4" fill="none" stroke="rgba(255,255,255,0.52)" strokeWidth="1.3" />

          <line
            x1="45"
            y1="62"
            x2="45"
            y2="192"
            stroke="rgba(255,255,255,0.42)"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {beakerTicks.map((t) => {
            const tickLen = t.isMajor ? 11 : t.isMid ? 7 : 4.5;
            return (
              <g key={t.ml}>
                <line
                  x1="78"
                  y1={t.y}
                  x2={78 + tickLen}
                  y2={t.y}
                  stroke={t.isMajor ? "rgba(255,255,255,0.72)" : "rgba(255,255,255,0.38)"}
                  strokeWidth={t.isMajor ? "1.3" : "0.85"}
                />
                {t.isMajor && (
                  <text
                    x="92"
                    y={t.y + 2.5}
                    fontSize="6.8"
                    fill="rgba(255,255,255,0.78)"
                    fontWeight="700"
                  >
                    {t.ml} mL
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  // ==================== CRYSTAL-CLEAR BOROSILICATE CONICAL FLASK ====================
  const flaskInteriorId = `flask-interior-glassy-${uid}`;
  const flaskFresnelId = `flask-fresnel-x-${uid}`;
  const flaskVerticalSheenId = `flask-vertical-sheen-${uid}`;
  const flaskLiquidShadingId = `flask-liquid-shading-${uid}`;
  const flaskBloomId = `flask-merge-bloom-${uid}`;
  const precipBlurId = `precip-soft-blur-${uid}`;
  const precipHazeGradId = `precip-haze-grad-${uid}`;

  const liquidTopY = getVesselMeniscusSvgY("flask", clamped);
  const liquidH = 202 - liquidTopY;

  const flaskTicks = [];
  for (let ml = 20; ml <= 220; ml += 10) {
    const y = Math.round(getVesselMeniscusSvgY("flask", ml / 250));
    const isMajor = ml % 50 === 0;
    const isMid = ml % 25 === 0 && !isMajor;
    const bounds = getFlaskInnerBounds(y);
    flaskTicks.push({ ml, y, isMajor, isMid, bounds });
  }

  const interiorPath =
    "M 74 28 L 74 75 C 74 88 53 106 24 182 Q 19 196 34 202 L 146 202 Q 161 196 156 182 C 127 106 106 88 106 75 L 106 28 Z";

  const outerWallPath =
    "M 74 28 L 74 75 C 74 88 53 106 24 182 Q 19 196 34 202 L 146 202 Q 161 196 156 182 C 127 106 106 88 106 75 L 106 28";

  const innerGlassWallPath =
    "M 76.5 30 L 76.5 76 C 76.5 90 56 108 28 182 Q 24 193 36 199 L 144 199 Q 156 193 152 182 C 124 108 103.5 90 103.5 76 L 103.5 30";

  return (
    <div
      className={swirling ? "valence-swirl-flask" : ""}
      style={{
        position: "relative",
        filter: snapHighlight
          ? "drop-shadow(0 0 18px var(--accent))"
          : "drop-shadow(0 20px 34px rgba(2, 10, 24, 0.45))",
        transition: "filter 0.25s ease",
      }}
    >
      <style>{VESSEL_ANIM_CSS}</style>
      <svg width="180" height="225" viewBox="0 0 180 225">
        <defs>
          <clipPath id={flaskInteriorId}>
            <path d={interiorPath} />
          </clipPath>

          <linearGradient id={flaskFresnelId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(224, 242, 254, 0.62)" />
            <stop offset="9%" stopColor="rgba(255, 255, 255, 0.14)" />
            <stop offset="22%" stopColor="rgba(186, 230, 253, 0.04)" />
            <stop offset="50%" stopColor="rgba(255, 255, 255, 0.01)" />
            <stop offset="78%" stopColor="rgba(186, 230, 253, 0.05)" />
            <stop offset="91%" stopColor="rgba(255, 255, 255, 0.16)" />
            <stop offset="100%" stopColor="rgba(224, 242, 254, 0.52)" />
          </linearGradient>

          <linearGradient id={flaskVerticalSheenId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(255, 255, 255, 0.22)" />
            <stop offset="35%" stopColor="rgba(255, 255, 255, 0.05)" />
            <stop offset="85%" stopColor="rgba(186, 230, 253, 0.04)" />
            <stop offset="100%" stopColor="rgba(255, 255, 255, 0.24)" />
          </linearGradient>

          <linearGradient id={flaskLiquidShadingId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(255, 255, 255, 0.26)" />
            <stop offset="22%" stopColor="rgba(255, 255, 255, 0.03)" />
            <stop offset="78%" stopColor="rgba(2, 6, 23, 0.14)" />
            <stop offset="100%" stopColor="rgba(255, 255, 255, 0.18)" />
          </linearGradient>

          <radialGradient id={flaskBloomId} cx="50%" cy="22%" r="72%">
            <stop offset="0%" stopColor={secondaryRgba || liquidRgba} stopOpacity="0.96" />
            <stop offset="55%" stopColor={secondaryRgba || liquidRgba} stopOpacity="0.62" />
            <stop offset="100%" stopColor={secondaryRgba || liquidRgba} stopOpacity="0" />
          </radialGradient>

          <filter id={precipBlurId} x="-15%" y="-30%" width="130%" height="160%">
            <feGaussianBlur stdDeviation="2.4" />
          </filter>

          <linearGradient id={precipHazeGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={precipitateRgba} stopOpacity="0" />
            <stop offset="55%" stopColor={precipitateRgba} stopOpacity="0.32" />
            <stop offset="100%" stopColor={precipitateRgba} stopOpacity="0.88" />
          </linearGradient>
        </defs>

        <path d={interiorPath} fill={`url(#${flaskVerticalSheenId})`} />
        <path d={interiorPath} fill={`url(#${flaskFresnelId})`} />

        <g clipPath={`url(#${flaskInteriorId})`}>
          {clamped > 0.004 && (
            <g>
              <rect
                x="16"
                y={liquidTopY}
                width="148"
                height={liquidH + 12}
                fill={liquidRgba}
                style={{ transition: "all 0.35s ease" }}
              />
              <rect
                x="16"
                y={liquidTopY}
                width="148"
                height={liquidH + 12}
                fill={`url(#${flaskLiquidShadingId})`}
              />

              {secondaryRgba && (
                <rect
                  key={secondaryRgba}
                  className="animate-color-merge"
                  x="16"
                  y={liquidTopY}
                  width="148"
                  height={liquidH + 12}
                  fill={`url(#${flaskBloomId})`}
                />
              )}

              {swirling && liquidH > 10 && (
                <g>
                  <circle className="valence-water-bubble" cx="64" cy={Math.min(194, liquidTopY + liquidH * 0.7)} r="1.7" fill="rgba(255,255,255,0.6)" style={{ animationDelay: "0s" }} />
                  <circle className="valence-water-bubble" cx="90" cy={Math.min(194, liquidTopY + liquidH * 0.8)} r="2.1" fill="rgba(255,255,255,0.48)" style={{ animationDelay: "0.35s" }} />
                  <circle className="valence-water-bubble" cx="116" cy={Math.min(194, liquidTopY + liquidH * 0.7)} r="1.6" fill="rgba(255,255,255,0.55)" style={{ animationDelay: "0.7s" }} />
                </g>
              )}

              {/* Back Wave */}
              <path
                className={swirling ? "water-wave-back-swirl" : "water-wave-back"}
                d={
                  swirling
                    ? `M 0 ${liquidTopY} Q 35 ${liquidTopY - 7} 70 ${liquidTopY} T 140 ${liquidTopY} T 210 ${liquidTopY} T 280 ${liquidTopY} T 350 ${liquidTopY} L 350 ${liquidTopY + 18} L 0 ${liquidTopY + 18} Z`
                    : `M 0 ${liquidTopY} Q 35 ${liquidTopY - 2.5} 70 ${liquidTopY} T 140 ${liquidTopY} T 210 ${liquidTopY} T 280 ${liquidTopY} T 350 ${liquidTopY} L 350 ${liquidTopY + 12} L 0 ${liquidTopY + 12} Z`
                }
                fill={liquidRgba}
                opacity="0.55"
              />

              {/* Front Wave Fill (no stroke, so no bottom line) */}
              <path
                className={swirling ? "water-wave-front-swirl" : "water-wave-front"}
                d={
                  swirling
                    ? `M 0 ${liquidTopY} Q 35 ${liquidTopY + 7} 70 ${liquidTopY} T 140 ${liquidTopY} T 210 ${liquidTopY} T 280 ${liquidTopY} T 350 ${liquidTopY} L 350 ${liquidTopY + 18} L 0 ${liquidTopY + 18} Z`
                    : `M 0 ${liquidTopY} Q 35 ${liquidTopY + 2} 70 ${liquidTopY} T 140 ${liquidTopY} T 210 ${liquidTopY} T 280 ${liquidTopY} T 350 ${liquidTopY} L 350 ${liquidTopY + 12} L 0 ${liquidTopY + 12} Z`
                }
                fill="rgba(255, 255, 255, 0.22)"
              />

              {/* Top Meniscus Rim Only (open path, no bottom edge) */}
              <path
                className={swirling ? "water-wave-front-swirl" : "water-wave-front"}
                d={
                  swirling
                    ? `M 0 ${liquidTopY} Q 35 ${liquidTopY + 7} 70 ${liquidTopY} T 140 ${liquidTopY} T 210 ${liquidTopY} T 280 ${liquidTopY} T 350 ${liquidTopY}`
                    : `M 0 ${liquidTopY} Q 35 ${liquidTopY + 2} 70 ${liquidTopY} T 140 ${liquidTopY} T 210 ${liquidTopY} T 280 ${liquidTopY} T 350 ${liquidTopY}`
                }
                fill="none"
                stroke="rgba(255, 255, 255, 0.9)"
                strokeWidth="1.5"
              />

              {precipitate && precipitateAmount > 0.01 && (() => {
                const amt = Math.max(0, Math.min(1, precipitateAmount));
                const hazeHeight = 16 + 24 * amt;
                const specks = [
                  [50, 191, 1.8], [63, 187, 1.5], [76, 189, 2.0], [89, 186, 1.7],
                  [102, 190, 1.9], [116, 187, 1.6], [129, 192, 1.7],
                  [68, 179, 1.3], [95, 180, 1.4], [110, 178, 1.3],
                ];
                const visibleSpecks = Math.max(2, Math.round(specks.length * amt));

                return (
                  <g style={{ transition: "all 0.35s ease", pointerEvents: "none" }}>
                    {/* Soft rising cloudy suspension */}
                    <rect
                      x="18"
                      y={202 - hazeHeight}
                      width="144"
                      height={hazeHeight + 2}
                      fill={`url(#${precipHazeGradId})`}
                      opacity={0.28 + 0.42 * amt}
                    />

                    {/* Soft blurred overlapping sediment clouds (no hard triangle edges) */}
                    <ellipse
                      cx="90"
                      cy="200"
                      rx={44 + 26 * amt}
                      ry={7 + 6 * amt}
                      fill={precipitateRgba}
                      opacity={0.55 + 0.32 * amt}
                      filter={`url(#${precipBlurId})`}
                    />
                    <ellipse
                      cx="64"
                      cy="201"
                      rx={22 + 12 * amt}
                      ry={4.5 + 3.5 * amt}
                      fill={precipitateRgba}
                      opacity={0.5 + 0.35 * amt}
                      filter={`url(#${precipBlurId})`}
                    />
                    <ellipse
                      cx="116"
                      cy="201"
                      rx={22 + 12 * amt}
                      ry={4.5 + 3.5 * amt}
                      fill={precipitateRgba}
                      opacity={0.5 + 0.35 * amt}
                      filter={`url(#${precipBlurId})`}
                    />

                    {/* Subtle soft floating particles */}
                    {specks.slice(0, visibleSpecks).map(([cx, cy, r], i) => (
                      <circle
                        key={i}
                        cx={cx}
                        cy={cy - (swirling ? (i % 3) * 6 : 0)}
                        r={r}
                        fill={precipitateRgba}
                        opacity={0.62}
                        filter={`url(#${precipBlurId})`}
                      />
                    ))}
                  </g>
                );
              })()}
            </g>
          )}

          <path
            d={innerGlassWallPath}
            fill="none"
            stroke="rgba(224, 242, 254, 0.24)"
            strokeWidth="1"
          />

          {flaskTicks.map((t) => {
            const tickW = t.isMajor ? 10 : t.isMid ? 6.5 : 4;
            const tickStartX = 80;
            const tickEndX = Math.min(t.bounds.right - 2, tickStartX + tickW);
            const labelX = tickEndX + 2.5;
            const fitsInside = t.isMajor && labelX + 18 < t.bounds.right;

            return (
              <g key={t.ml}>
                <line
                  x1={tickStartX}
                  y1={t.y}
                  x2={tickEndX}
                  y2={t.y}
                  stroke={t.isMajor ? "rgba(255, 255, 255, 0.78)" : "rgba(255, 255, 255, 0.36)"}
                  strokeWidth={t.isMajor ? "1.35" : "0.85"}
                />
                {fitsInside && (
                  <text
                    x={labelX}
                    y={t.y + 2.4}
                    fontSize="6.4"
                    fill="rgba(255, 255, 255, 0.82)"
                    fontWeight="700"
                  >
                    {t.ml} mL
                  </text>
                )}
              </g>
            );
          })}
        </g>

        <path
          d={outerWallPath}
          fill="none"
          stroke="rgba(240, 249, 255, 0.86)"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <ellipse
          cx="90"
          cy="25"
          rx="21.5"
          ry="4"
          fill="rgba(224, 242, 254, 0.16)"
          stroke="rgba(255, 255, 255, 0.92)"
          strokeWidth="1.9"
        />
        <ellipse
          cx="90"
          cy="25.8"
          rx="16.5"
          ry="2.2"
          fill="rgba(15, 23, 42, 0.28)"
          stroke="rgba(255, 255, 255, 0.45)"
          strokeWidth="1"
        />

        <path
          d="M 33 200 Q 90 205 147 200"
          fill="none"
          stroke="rgba(255, 255, 255, 0.72)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Straight Neck Highlight */}
        <line
          x1="79"
          y1="33"
          x2="79"
          y2="73"
          stroke="rgba(255, 255, 255, 0.55)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}