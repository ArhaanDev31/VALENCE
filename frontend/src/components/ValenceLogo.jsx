import React from "react";

export default function ValenceLogo({ size = 20, strokeColor = "#f8fafc", accentColor = "#4ea8c4" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: "block", flexShrink: 0 }}
    >
      {/* Inner inverted liquid outline + graduation ticks */}
      <path
        d="M 18 22 L 46 22 L 36 45 L 28 45 Z"
        stroke={accentColor}
        strokeWidth="3.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <line x1="20.8" y1="28.5" x2="27" y2="28.5" stroke={accentColor} strokeWidth="2.8" strokeLinecap="round" />
      <line x1="23.2" y1="34" x2="28.5" y2="34" stroke={accentColor} strokeWidth="2.8" strokeLinecap="round" />
      <line x1="25.6" y1="39.5" x2="30" y2="39.5" stroke={accentColor} strokeWidth="2.8" strokeLinecap="round" />

      {/* Outer inverted conical flask ('V' shape) */}
      <path
        d="M 11 10 L 53 10 Q 56 10 54.5 14 L 38 47 L 38 52 L 40 53 Q 41 55 39 56 L 25 56 Q 23 55 24 53 L 26 52 L 26 47 L 9.5 14 Q 8 10 11 10 Z"
        stroke={strokeColor}
        strokeWidth="3.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}