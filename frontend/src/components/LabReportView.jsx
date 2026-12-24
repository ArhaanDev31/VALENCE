import React, { useState } from "react";
import {
  ArrowLeft,
  Download,
  CheckCircle2,
  FileText,
} from "lucide-react";
import ExperimentCalculations from "./ExperimentCalculations.jsx";
import { computeBeerCalibration } from "./ColorimetryBench.jsx";
import {
  computePhEquivalence,
  computeCondEquivalence,
  computePotentiometryEquivalence,
} from "./StudioView.jsx";

const EXP05_MANUAL_QUESTIONS = [
  "What is the statement of Beer's law and Lambert's law?",
  "KMnO₄ solution reflects purple color. What is the color of absorbed radiation?",
  "What is the source of radiation used in the colorimeter?",
  "In UV spectroscopy, quartz cuvettes are used and not glass cuvettes. Why?",
  "Give any three applications of Colorimetry.",
  "Give main components of Colorimeter.",
  "Which skills are acquired by student through this experiment?",
];

const EXP06_CLEAN_STEPS = [
  { step_no: 1, instruction: "Calibrate the potentiometer." },
  { step_no: 2, instruction: "Connect Calomel electrode to (−) black and Pt electrode to (+) red terminal." },
  { step_no: 3, instruction: "Add 25 mL unknown Fe²⁺ solution and 10 mL 2N H₂SO₄ to a 250 mL beaker." },
  { step_no: 4, instruction: "Dip both electrodes in the solution and log the initial EMF (0.00 mL)." },
  { step_no: 5, instruction: "Fill the burette with standard 0.1 N K₂Cr₂O₇ solution." },
  { step_no: 6, instruction: "Add 0.5 mL K₂Cr₂O₇, swirl, and log E (mV) after each addition." },
  { step_no: 7, instruction: "Continue until after the sharp jump in EMF levels off." },
  { step_no: 8, instruction: "Plot E vs. V and ΔE/ΔV vs. V to find the equivalence point." },
];

const EXP06_MANUAL_QUESTIONS = [
  "What are the advantages of potentiometric titration over the conventional titration method?",
  "Write the balanced redox reaction for the above titration.",
  "What are the various parameters which are responsible for observed potential?",
  "How does the temperature affect the observed EMF?",
];

const EXP07_CLEAN_STEPS = [
  { step_no: 1, instruction: "Fill burette with standard 0.02 N AgNO₃ solution up to 0 mL." },
  { step_no: 2, instruction: "Back titration: take 50 mL water sample + 5 drops K₂CrO₄ indicator (yellow)." },
  { step_no: 3, instruction: "Titrate against AgNO₃ until reddish-brown Ag₂CrO₄ ppt appears; log X mL." },
  { step_no: 4, instruction: "Blank titration: repeat with 50 mL distilled water + indicator; log Y mL." },
  { step_no: 5, instruction: "Calculate Cl⁻ content using Z = X − Y and Cl⁻ (ppm) = (1000 × A) / 50." },
];

const EXP07_MANUAL_QUESTIONS = [
  "What is the type of titration used to determine the chloride content?",
  "Name the salts that contribute for the chloride content in water.",
  "What are the ill effects of chloride in water?",
  "Name the indicator used in the above method.",
  "What is a precipitation reaction?",
];

const EXP08_CLEAN_STEPS = [
  { step_no: 1, instruction: "Part A (Moisture): Weigh known powdered coal sample in a silica crucible (W₁, W₂). Heat in electric oven at 100–110°C for ~1 hour, cool in desiccator, and weigh to constant weight (W₃)." },
  { step_no: 2, instruction: "Part B (Volatile Matter): Weigh powdered coal in silica crucible (X₁, X₂). Heat in muffle furnace at 950 ± 20°C for exactly 7 minutes, cool, and weigh (X₃)." },
  { step_no: 3, instruction: "Part C (Ash): Take the moisture-free, VM-free residual coal in a silica crucible (Y₁, Y₂). Ignite openly at 700–800°C for 30 minutes, cool, and weigh (Y₃)." },
  { step_no: 4, instruction: "Part D (Fixed Carbon): Calculate % Fixed Carbon = 100 − (% Moisture + % Volatile Matter + % Ash)." },
];

const EXP08_MANUAL_QUESTIONS = [
  "What is proximate analysis?",
  "What is heating temperature and heating time for moisture determination?",
  "What is heating temperature and heating time for volatile matter determination?",
  "What is heating temperature and heating time for ash determination?",
  "What happens in case a student forgets to heat coal in oven for 1 h instead burns coal in muffle furnace at 925°C for 7 minutes followed by heating at 700°C for 30 minutes.",
  "What is significance of proximate analysis.",
  "Why, desiccator is used for cooling of crucible and coal?",
  "What is difference between proximate analysis and ultimate analysis?",
];

const EXP09_CLEAN_STEPS = [
  { step_no: 1, instruction: "Clean the copper cathode using polish paper, dilute HCl, and wash with water." },
  { step_no: 2, instruction: "Dry the copper cathode in an oven." },
  { step_no: 3, instruction: "Weigh the clean, dry copper cathode accurately (W₁)." },
  { step_no: 4, instruction: "Set up the apparatus as indicated in the circuit diagram." },
  { step_no: 5, instruction: "Connect the circuit as shown in the diagram (12V DC Eliminator, Ammeter, Rheostat, Key, Copper Voltameter)." },
  { step_no: 6, instruction: "Adjust the current between 0.5 to 1.5 amperes and pass the current for 15 minutes (900 s)." },
  { step_no: 7, instruction: "Remove the plated copper cathode and dry it." },
  { step_no: 8, instruction: "Weigh the copper cathode accurately (W₂)." },
  { step_no: 9, instruction: "Tabulate the observations and calculate Z = W / (I × t)." },
];

const EXP09_MANUAL_QUESTIONS = [
  "State Faraday's First Law of Electrolysis.",
  "Define electrochemical equivalent.",
  "What is the relation between chemical equivalent and electrochemical equivalent?",
  "If the same amount of current is passed for more time, what will be the effect on the value of E.C.E.",
  "State unit of electrochemical equivalent.",
  "What is the change in the weight of copper cathode and copper anode during electrolysis?",
];

const EXP10_CLEAN_STEPS = [
  { step_no: 1, instruction: "Clean all the glassware with the help of distilled water." },
  { step_no: 2, instruction: "Measure 5 mL of phenol in a 100 mL beaker wrapped with paper." },
  { step_no: 3, instruction: "Add 5 mL of glacial acetic acid & 2.5 mL of 40% formaldehyde into the beaker." },
  { step_no: 4, instruction: "Introduce a few mL of concentrated HCl very slowly, allowing it to slide down the wall of the beaker." },
  { step_no: 5, instruction: "Stir the mixture continuously (since the reaction is vigorous, add carefully)." },
  { step_no: 6, instruction: "Observe the large pink mass of phenol-formaldehyde resin formed within five minutes." },
];

const EXP10_MANUAL_QUESTIONS = [
  "Define monomer, polymer, polymerization.",
  "What are applications of phenol formaldehyde resin.",
  "What is an addition and condensation polymer?",
  "What are plastics?",
  "Thermosetting plastics cannot be reused and reshaped. Give reason.",
  "PVC is soft whereas Bakelite is hard and brittle.",
  "What is functionality? What is functionality of phenol?",
  "What is difference between thermosoftening and thermosetting polymers?",
];

const EXP11A_CLEAN_STEPS = [
  { step_no: 1, instruction: "Take 1 mL of aniline in a beaker and add it to 50 mL of 1 M HCl. Stir well to form an acidic aniline solution." },
  { step_no: 2, instruction: "In another beaker, dissolve 2.5 g of ammonium persulfate (APS) in 50 mL of distilled water." },
  { step_no: 3, instruction: "Cool both solutions in an ice bath at 0–5°C." },
  { step_no: 4, instruction: "Add the APS solution slowly and dropwise to the aniline-HCl solution with continuous stirring." },
  { step_no: 5, instruction: "Continue stirring for about 2–4 hours at low temperature until the solution changes to dark green (emeraldine salt form)." },
  { step_no: 6, instruction: "Allow the mixture to stand for some time so that the polymer settles." },
  { step_no: 7, instruction: "Filter the dark green polymer using filter paper." },
  { step_no: 8, instruction: "Wash the polymer several times with distilled water to remove impurities and excess acid/oxidant." },
  { step_no: 9, instruction: "Wash with a small amount of acetone or ethanol, if required." },
  { step_no: 10, instruction: "Dry the obtained polyaniline powder in an oven at about 60–80°C until a constant weight is obtained." },
];

const EXP11A_MANUAL_QUESTIONS = [
  "What is polyaniline (PANI)?",
  "What is chemical oxidative polymerization?",
  "What is the role of ammonium persulfate in the synthesis of polyaniline?",
  "Why is hydrochloric acid used in the preparation of polyaniline?",
  "What is the significance of maintaining low temperature during the reaction?",
  "What is the colour of the polyaniline formed?",
  "What is the conducting form of polyaniline obtained in this experiment?",
  "Why is the polymer washed with distilled water?",
  "Why is the polymer dried in an oven?",
  "Write the simplified reaction for the synthesis of polyaniline.",
];

const EXP11B_CLEAN_STEPS = [
  { step_no: 1, instruction: "Cut the natural fibers (banana fiber or coconut coir) into 5–8 cm lengths, wash thoroughly with water, and dry in sunlight or in a hot air oven at 60°C for ~30 minutes." },
  { step_no: 2, instruction: "Clean the mold properly and apply a thin layer of petroleum jelly or mold release wax for easy removal." },
  { step_no: 3, instruction: "Measure the required quantity of epoxy resin and add the hardener in the recommended ratio (e.g., 10:1), then mix gently for 2–3 minutes." },
  { step_no: 4, instruction: "Apply a thin layer of resin in the mold using a brush, arrange the dried fibers uniformly, apply another resin layer to wet them, and remove trapped air bubbles with a roller or spatula." },
  { step_no: 5, instruction: "Cure the composite undisturbed at room temperature for 24 hours or in a hot air oven at 60°C for 1–2 hours." },
  { step_no: 6, instruction: "Carefully demold the cured composite sheet, trim the edges, and observe its appearance, rigidity, and surface finish." },
];

const EXP11B_MANUAL_QUESTIONS = [
  "What is a composite material?",
  "What is the function of reinforcement in a composite?",
  "Why are natural fibers preferred over synthetic fibers?",
  "What is the role of epoxy resin?",
  "Why is a hardener added to epoxy resin?",
  "Name two engineering applications of natural fiber composites.",
  "What are the advantages of natural fiber composites over conventional materials?",
];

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
    m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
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

function computeNiceStep(range, targetCells = 8) {
  if (!range || range <= 0) return 1;
  const rough = range / targetCells;
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const frac = rough / pow;
  let niceFrac = 1;
  if (frac <= 1) niceFrac = 1;
  else if (frac <= 2) niceFrac = 2;
  else if (frac <= 2.5) niceFrac = 2.5;
  else if (frac <= 5) niceFrac = 5;
  else niceFrac = 10;
  return niceFrac * pow;
}

function formatTick(val) {
  if (Math.abs(val) < 1e-9) return "0";
  if (Number.isInteger(val)) return String(val);
  return Number(val.toFixed(2)).toString();
}

function ReportGraphSVG({
  title,
  xLabel,
  yLabel,
  points,
  minMaxX = null,
  minMaxY = null,
  fixedStepX = null,
  fixedStepY = null,
  stepX: stepXProp = null,
  stepY: stepYProp = null,
  xTicks,
  yTicks,
  accent = "#065f46",
  color = null,
  smooth = true,
  extraLines = null,
  unknownPoint = null,
}) {
  if (!points || points.length < 2) return null;

  const strokeColor = color || accent;

  const sorted = [...points]
    .map((p) => ({ x: Number(p.x), y: Number(p.y) }))
    .filter((p) => !Number.isNaN(p.x) && !Number.isNaN(p.y))
    .sort((a, b) => a.x - b.x);

  if (sorted.length < 2) return null;

  const rawMinX = Math.min(0, ...sorted.map((p) => p.x));
  const rawMaxX = Math.max(minMaxX ?? 0, ...sorted.map((p) => p.x));
  const rawMinY = Math.min(0, ...sorted.map((p) => p.y));
  const rawMaxY = Math.max(minMaxY ?? 0, ...sorted.map((p) => p.y));

  const stepX = fixedStepX ?? stepXProp ?? computeNiceStep(rawMaxX - rawMinX || 1, 10);
  const stepY = fixedStepY ?? stepYProp ?? computeNiceStep(rawMaxY - rawMinY || 1, 7);

  const minX = Math.floor(rawMinX / stepX) * stepX;
  const maxX = minMaxX
    ? Math.ceil(rawMaxX / stepX) * stepX
    : Math.ceil((rawMaxX + stepX * 0.15) / stepX) * stepX;
  const minY = Math.floor(rawMinY / stepY) * stepY;
  const maxY = minMaxY
    ? Math.ceil(rawMaxY / stepY) * stepY
    : Math.ceil((rawMaxY + stepY * 0.15) / stepY) * stepY;

  const cols = Math.max(4, Math.round((maxX - minX) / stepX));
  const rows = Math.max(4, Math.round((maxY - minY) / stepY));

  const cellPx = 38;
  const subDivs = 5;
  const pad = { l: 56, r: 20, t: 24, b: 46 };
  const plotW = cols * cellPx;
  const plotH = rows * cellPx;
  const W = pad.l + plotW + pad.r;
  const H = pad.t + plotH + pad.b;

  const toX = (x) => pad.l + ((x - minX) / (maxX - minX || 1)) * plotW;
  const toY = (y) => pad.t + plotH - ((y - minY) / (maxY - minY || 1)) * plotH;

  const mappedPts = sorted.map((p) => ({ rawY: p.y, x: toX(p.x), y: toY(p.y) }));
  const smoothPath = smooth ? buildMonotoneSplinePath(mappedPts) : "";
  const poly = mappedPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  const xUnitMatch = xLabel.match(/\(([^)]+)\)/);
  const yUnitMatch = yLabel.match(/\(([^)]+)\)/);
  const xUnit = xUnitMatch ? ` ${xUnitMatch[1]}` : "";
  const yUnit = yUnitMatch ? ` ${yUnitMatch[1]}` : " pH";

  const majorX = Array.from({ length: cols + 1 }, (_, i) => minX + i * stepX);
  const majorY = Array.from({ length: rows + 1 }, (_, i) => minY + i * stepY);
  const minorXCount = cols * subDivs;
  const minorYCount = rows * subDivs;

  const showPointLabels = sorted.length <= 12;

  const unkCoords =
    unknownPoint &&
    Number.isFinite(Number(unknownPoint.x)) &&
    Number.isFinite(Number(unknownPoint.y))
      ? {
          x: toX(Number(unknownPoint.x)),
          y: toY(Number(unknownPoint.y)),
          label: unknownPoint.label || "Unknown",
        }
      : null;

  return (
    <div
      className="report-card"
      style={{
        border: "1px solid #cbd5e1",
        borderRadius: "10px",
        padding: "12px 14px",
        background: "#ffffff",
        breakInside: "avoid",
      }}
    >
      {/* Title & Scale Box Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          marginBottom: "8px",
          flexWrap: "wrap",
        }}
      >
        <div style={{ fontSize: "12px", fontWeight: 800, color: "#0f172a" }}>{title}</div>
        <div
          className="tabular-nums"
          style={{
            fontSize: "9.5px",
            fontWeight: 700,
            color: "#0f172a",
            background: "#f8fafc",
            border: "1px solid #94a3b8",
            borderRadius: "6px",
            padding: "3px 8px",
            lineHeight: 1.35,
            whiteSpace: "nowrap",
          }}
        >
          <strong>Scale:</strong> X-axis: 1 cm = {formatTick(stepX)}{xUnit} &nbsp;|&nbsp; Y-axis: 1 cm = {formatTick(stepY)}{yUnit}
        </div>
      </div>

      <svg
        width="100%"
        viewBox={`0 0 ${W} ${H}`}
        style={{ display: "block", maxHeight: "340px", background: "#ffffff" }}
      >
        {/* Minor gridlines */}
        {Array.from({ length: minorXCount + 1 }, (_, i) => {
          const x = pad.l + (i / minorXCount) * plotW;
          return (
            <line
              key={`mx-${i}`}
              x1={x}
              y1={pad.t}
              x2={x}
              y2={pad.t + plotH}
              stroke="#e6f4ea"
              strokeWidth="0.7"
            />
          );
        })}
        {Array.from({ length: minorYCount + 1 }, (_, i) => {
          const y = pad.t + (i / minorYCount) * plotH;
          return (
            <line
              key={`my-${i}`}
              x1={pad.l}
              y1={y}
              x2={pad.l + plotW}
              y2={y}
              stroke="#e6f4ea"
              strokeWidth="0.7"
            />
          );
        })}

        {/* Major gridlines & X ticks */}
        {(xTicks || majorX).map((t, i) => {
          const x = toX(t);
          return (
            <g key={`x-${i}`}>
              <line
                x1={x}
                y1={pad.t}
                x2={x}
                y2={pad.t + plotH}
                stroke="#86efac"
                strokeWidth="0.85"
              />
              <text
                x={x}
                y={pad.t + plotH + 15}
                textAnchor="middle"
                fontSize="9"
                fill="#065f46"
                fontWeight="700"
              >
                {formatTick(t)}
              </text>
            </g>
          );
        })}

        {/* Major gridlines & Y ticks */}
        {(yTicks || majorY).map((t, i) => {
          const y = toY(t);
          return (
            <g key={`y-${i}`}>
              <line
                x1={pad.l}
                y1={y}
                x2={pad.l + plotW}
                y2={y}
                stroke="#86efac"
                strokeWidth="0.85"
              />
              <text
                x={pad.l - 7}
                y={y + 3}
                textAnchor="end"
                fontSize="9"
                fill="#065f46"
                fontWeight="700"
              >
                {formatTick(t)}
              </text>
            </g>
          );
        })}

        {/* Axes */}
        <line x1={pad.l} y1={pad.t} x2={pad.l} y2={pad.t + plotH} stroke="#064e3b" strokeWidth="1.4" />
        <line x1={pad.l} y1={pad.t + plotH} x2={pad.l + plotW} y2={pad.t + plotH} stroke="#064e3b" strokeWidth="1.4" />

        {/* Optional reference/intersection lines */}
        {extraLines}

        {/* Curve */}
        <path
          d={smoothPath || `M ${poly}`}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Data points */}
        {mappedPts.map((pt, idx) => (
          <g key={`pt-${idx}`}>
            <circle cx={pt.x} cy={pt.y} r="3.8" fill={strokeColor} stroke="#ffffff" strokeWidth="1.1" />
            {showPointLabels && (
              <text
                x={pt.x}
                y={pt.y - 7}
                textAnchor="middle"
                fontSize="7.5"
                fill="#065f46"
                fontWeight="700"
              >
                {formatTick(pt.rawY)}
              </text>
            )}
          </g>
        ))}

        {/* Highlighted point / drop-lines (EXP-05 Unknown & EXP-06 Veq) */}
        {unkCoords &&
          Number.isFinite(unkCoords.x) &&
          Number.isFinite(unkCoords.y) && (
            <g>
              <line
                x1={pad.l}
                y1={unkCoords.y}
                x2={unkCoords.x}
                y2={unkCoords.y}
                stroke="#b45309"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <line
                x1={unkCoords.x}
                y1={unkCoords.y}
                x2={unkCoords.x}
                y2={pad.t + plotH}
                stroke="#b45309"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <circle
                cx={unkCoords.x}
                cy={unkCoords.y}
                r="5"
                fill="#f59e0b"
                stroke="#0f172a"
                strokeWidth="1.2"
              />
              <text
                x={Math.min(pad.l + plotW - 62, Math.max(pad.l + 62, unkCoords.x))}
                y={Math.max(pad.t + 12, unkCoords.y - 9)}
                textAnchor="middle"
                fontSize="9"
                fontWeight="800"
                fill="#92400e"
              >
                {unkCoords.label}
              </text>
            </g>
          )}

        {/* Axis titles */}
        <text
          x={pad.l + plotW / 2}
          y={H - 8}
          textAnchor="middle"
          fontSize="10.5"
          fill="#064e3b"
          fontWeight="800"
        >
          {xLabel}
        </text>
        <text
          x={14}
          y={pad.t + plotH / 2}
          textAnchor="middle"
          fontSize="10.5"
          fill="#064e3b"
          fontWeight="800"
          transform={`rotate(-90, 14, ${pad.t + plotH / 2})`}
        >
          {yLabel}
        </text>
      </svg>
    </div>
  );
}

export default function LabReportView({
  experiment,
  session,
  studentId = "Student",
  observations = [],
  curvePoints = [],
  exp05State = null,
  exp08State = null,
  exp09State = null,
  exp10State = null,
  exp11aState = null,
  exp11bState = null,
  onClose,
}) {
  const [saving, setSaving] = useState(false);

  const todayStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const graphs = [];
  const expId = experiment?.id || "";
  const isExp02Report = expId.startsWith("exp_02") || expId.includes("alkalinity");
  const isExp05Report = expId === "exp_05_kmno4_beers_law" || expId.startsWith("exp_05");
  const isExp06Report = expId === "exp_06_potentiometry_fe2" || expId.startsWith("exp_06");
  const isExp07Report = expId === "exp_07_chloride" || expId.startsWith("exp_07");

  const safeBeerLogs = Array.isArray(exp05State?.beerLogs) ? exp05State.beerLogs : [];
  const exp05Calib = isExp05Report ? computeBeerCalibration(safeBeerLogs) : null;
  const exp05UnknownPoint =
    exp05Calib &&
    exp05Calib.estUnknownConc != null &&
    Number.isFinite(Number(exp05Calib.estUnknownConc)) &&
    exp05Calib.unkAbs != null &&
    Number.isFinite(Number(exp05Calib.unkAbs))
      ? {
          x: Number(exp05Calib.estUnknownConc) * 1000,
          y: Number(exp05Calib.unkAbs),
          label: `Unknown (${Number(exp05Calib.estUnknownConc).toFixed(4)} M)`,
        }
      : null;

  if (expId === "exp_03_acetic_ph") {
    const pts = observations
      .filter((o) => o && typeof o === "object" && o.ph != null)
      .map((o) => ({ x: Number(o.vol), y: Number(o.ph) }));
    const eqInfo = computePhEquivalence(observations);
    if (pts.length >= 2) {
      graphs.push({
        title: "pH-Metric Titration Curve (pH vs Vol NaOH)",
        xLabel: "Volume of 0.1 N NaOH (mL)",
        yLabel: "pH",
        points: pts,
        accent: "#065f46",
        fixedStepX: 3,
        fixedStepY: 1,
        minMaxX: 45,
        minMaxY: 14,
        smooth: true,
        vEq: eqInfo?.vEq ?? null,
      });
    }
  } else if (expId === "exp_04_conductometry") {
    const pts = observations
      .filter((o) => o && typeof o === "object" && o.cond != null)
      .map((o) => ({ x: Number(o.vol), y: Number(o.cond) }));
    const eqInfo = computeCondEquivalence(observations);
    if (pts.length >= 2) {
      graphs.push({
        title: "Conductometric Titration Curve (Conductance vs Vol NaOH)",
        xLabel: "Volume of 0.1 N NaOH (mL)",
        yLabel: "Conductance (mS)",
        points: pts,
        accent: "#065f46",
        fixedStepX: 3,
        fixedStepY: 3,
        minMaxX: 45,
        minMaxY: 42,
        smooth: false,
        vEq: eqInfo?.vEq ?? null,
      });
    }
  } else if (isExp05Report && exp05State) {
    if (exp05State.lambdaLogs?.length >= 2) {
      graphs.push({
        title: "Absorption Spectrum (Selection of λmax)",
        xLabel: "Wavelength λ (nm)",
        yLabel: "Absorbance (A)",
        points: exp05State.lambdaLogs.map((r) => ({ x: r.wavelength, y: r.absorbance })),
        accent: "#065f46",
        fixedStepX: 50,
        fixedStepY: 0.1,
        minMaxX: 700,
        minMaxY: 1.0,
        smooth: true,
      });
    }
    const stdPts = safeBeerLogs
      .filter((r) => !r.isUnknown && r.conc != null)
      .map((r) => ({ x: r.conc * 1000, y: r.absorbance }));
    if (stdPts.length >= 2) {
      graphs.push({
        title: "Beer–Lambert Calibration Curve (530 nm)",
        xLabel: "Concentration (mM)",
        yLabel: "Absorbance (A)",
        points: stdPts,
        accent: "#065f46",
        fixedStepX: 1,
        fixedStepY: 0.1,
        minMaxX: 10,
        minMaxY: 1.0,
        smooth: false,
        unknownPoint: exp05UnknownPoint,
      });
    }
  } else if (isExp06Report) {
    const sortedPot = (observations || [])
      .filter((o) => o && typeof o === "object" && o.emf != null)
      .map((o) => ({ vol: Number(o.vol), emf: Number(o.emf) }))
      .sort((a, b) => a.vol - b.vol);

    const eqInfo = computePotentiometryEquivalence(sortedPot);
    const emfPts = sortedPot.map((o) => ({ x: o.vol, y: o.emf }));
    const derivPts = (eqInfo?.derivPoints || []).map((d) => ({ x: d.vol, y: d.deriv }));

    // Center Veq when two derivative points tie at the peak (e.g., 4.75 & 5.25 -> 5.00 mL)
    let peakVeq = eqInfo?.vEq ?? null;
    let peakDeriv = eqInfo?.maxDeriv ?? null;
    if (derivPts.length >= 2 && peakDeriv != null) {
      const topPts = derivPts.filter((p) => Math.abs(p.y - peakDeriv) <= peakDeriv * 0.02);
      if (topPts.length >= 2) {
        peakVeq = topPts.reduce((sum, p) => sum + p.x, 0) / topPts.length;
        peakDeriv = topPts.reduce((sum, p) => sum + p.y, 0) / topPts.length;
      }
    }

    // Linearly interpolate E at peakVeq so the Graph 1 marker sits right on the curve
    const interpolateY = (pts, targetX) => {
      if (!pts.length || targetX == null) return null;
      const rightIdx = pts.findIndex((p) => p.x >= targetX);
      if (rightIdx <= 0) return pts[0].y;
      if (rightIdx === -1) return pts[pts.length - 1].y;
      const p1 = pts[rightIdx - 1];
      const p2 = pts[rightIdx];
      const t = (targetX - p1.x) / (p2.x - p1.x || 1);
      return p1.y + t * (p2.y - p1.y);
    };

    const veqEmf = peakVeq != null ? interpolateY(emfPts, peakVeq) : null;

    if (emfPts.length >= 2) {
      graphs.push({
        title: "Graph 1: Potentiometric Titration Curve (E vs. Volume of K₂Cr₂O₇)",
        xLabel: "Volume of 0.1 N K₂Cr₂O₇ (mL)",
        yLabel: "Potential E (mV)",
        points: emfPts,
        accent: "#065f46",
        fixedStepX: 1,
        fixedStepY: 100,
        minMaxX: Math.max(10, Math.ceil(Math.max(...emfPts.map((p) => p.x)))),
        minMaxY: Math.max(1200, Math.ceil(Math.max(...emfPts.map((p) => p.y)) / 100) * 100),
        smooth: true,
        unknownPoint:
          peakVeq != null && veqEmf != null
            ? {
                x: peakVeq,
                y: veqEmf,
                label: `Veq = ${peakVeq.toFixed(2)} mL`,
              }
            : null,
      });
    }

    if (derivPts.length >= 2) {
      graphs.push({
        title: "Graph 2: First Derivative Curve (ΔE/ΔV vs. Volume of K₂Cr₂O₇)",
        xLabel: "Volume of 0.1 N K₂Cr₂O₇ (mL)",
        yLabel: "ΔE / ΔV (mV/mL)",
        points: derivPts,
        accent: "#065f46",
        fixedStepX: 1,
        fixedStepY: 50,
        minMaxX: Math.max(10, Math.ceil(Math.max(...derivPts.map((p) => p.x)))),
        minMaxY: Math.max(400, Math.ceil(Math.max(...derivPts.map((p) => p.y)) / 50) * 50),
        smooth: true,
        unknownPoint:
          peakVeq != null && peakDeriv != null
            ? {
                x: peakVeq,
                y: peakDeriv,
                label: `Peak Veq = ${peakVeq.toFixed(2)} mL`,
              }
            : null,
      });
    }
  }  

  const dispensedReagents = Object.entries(session?.flask?.volumes_ml || {}).filter(([, vol]) => vol > 0);

  const isExp08Report =
    expId === "exp_08_coal_proximate" || expId.startsWith("exp_08");

  const isExp09Report =
    expId === "exp_09_copper_ece" || expId.startsWith("exp_09");  

  const isExp10Report =
    expId === "exp_10_bakelite" ||
    expId.startsWith("exp_10") ||
    expId.includes("phenol") ||
    expId.includes("bakelite");

    const isExp11aReport =
    expId === "exp_11a_pani" ||
    expId.startsWith("exp_11a") ||
    expId.includes("polyaniline") ||
    expId.includes("pani");

    const isExp11bReport =
    expId === "exp_11b_composite" ||
    expId.startsWith("exp_11b") ||
    expId.includes("composite") ||
    expId.includes("fiber");

  const reportSteps = isExp06Report
    ? EXP06_CLEAN_STEPS
    : isExp07Report
    ? EXP07_CLEAN_STEPS
    : isExp08Report
    ? EXP08_CLEAN_STEPS
    : isExp09Report
    ? EXP09_CLEAN_STEPS
    : isExp10Report
    ? EXP10_CLEAN_STEPS
    : isExp11aReport
    ? EXP11A_CLEAN_STEPS
    : isExp11bReport
    ? EXP11B_CLEAN_STEPS
    : Array.isArray(experiment?.steps)
    ? experiment.steps
    : [];

  const rawReportQuestions =
    Array.isArray(experiment?.report_questions) && experiment.report_questions.length > 0
      ? experiment.report_questions
      : Array.isArray(experiment?.lab_report_questions) && experiment.lab_report_questions.length > 0
      ? experiment.lab_report_questions
      : Array.isArray(session?.experiment?.report_questions) && session.experiment.report_questions.length > 0
      ? session.experiment.report_questions
      : Array.isArray(experiment?.questions) && experiment.questions.length > 0
      ? experiment.questions
      : Array.isArray(session?.experiment?.questions) && session.experiment.questions.length > 0
      ? session.experiment.questions
      : isExp05Report
      ? EXP05_MANUAL_QUESTIONS
      : isExp06Report
      ? EXP06_MANUAL_QUESTIONS
      : isExp07Report
      ? EXP07_MANUAL_QUESTIONS
      : isExp08Report
      ? EXP08_MANUAL_QUESTIONS
      : isExp09Report
      ? EXP09_MANUAL_QUESTIONS
      : isExp10Report
      ? EXP10_MANUAL_QUESTIONS
      : isExp11aReport
      ? EXP11A_MANUAL_QUESTIONS
      : isExp11bReport
      ? EXP11B_MANUAL_QUESTIONS
      : [];

  const manualQuestions = rawReportQuestions
    .map((q) => (typeof q === "string" ? q : q?.question || q?.text || q?.prompt || ""))
    .filter((q) => q.trim().length > 0);

      

  const handleSavePdf = async () => {
    setSaving(true);
    try {
      window.print();
    } finally {
      setSaving(false);
    }
  };

  

  return (
    <div
      className="valence-report-backdrop"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 120,
        background: "rgba(2, 6, 23, 0.88)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <style>{`
        .valence-report-sheet {
          --text-primary: #0f172a;
          --text-secondary: #334155;
          --text-muted: #64748b;
          --glass-border: #cbd5e1;
          --accent: #0284c7;
          --pill-bg: #f1f5f9;
        }
        .valence-report-sheet [style*="rgba(15, 23, 42"],
        .valence-report-sheet [style*="rgba(2, 6, 23"] {
          background: #f8fafc !important;
          border-color: #cbd5e1 !important;
        }
        .print-layout-table {
          width: 100%;
          border-collapse: collapse;
        }
        .print-spacer {
          display: none;
        }
        .report-content-flow {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        @media print {
          @page {
            size: A4 portrait;
            margin: 0;
          }
          html,
          body,
          #root {
            height: auto !important;
            min-height: 0 !important;
            overflow: visible !important;
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #root > *:not(.valence-report-backdrop):not(:has(.valence-report-backdrop)) {
            display: none !important;
          }
          body * {
            visibility: hidden !important;
          }
          .valence-report-backdrop,
          .valence-report-scroll,
          .valence-report-sheet,
          .valence-report-sheet * {
            visibility: visible !important;
          }
          .valence-report-backdrop {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            display: block !important;
            height: auto !important;
            overflow: visible !important;
            background: #ffffff !important;
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
          }
          .valence-report-toolbar {
            display: none !important;
          }
          .valence-report-scroll {
            display: block !important;
            height: auto !important;
            overflow: visible !important;
            padding: 0 !important;
          }
          .valence-report-sheet {
            position: static !important;
            display: block !important;
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 0 12mm !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            background: #ffffff !important;
            box-sizing: border-box !important;
          }
          .print-spacer {
            display: table-row !important;
          }
          .print-spacer td {
            height: 14mm !important;
            padding: 0 !important;
            border: none !important;
          }
          .report-content-flow {
            display: block !important;
          }
          .report-content-flow > * {
            margin-bottom: 18px !important;
          }
          .report-content-flow > *:last-child {
            margin-bottom: 0 !important;
          }
          .report-card,
          .qa-item {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
        }

        .valence-report-sheet [style*="#22c55e"],
        .valence-report-sheet [style*="rgb(34, 197, 94)"],
        .valence-report-sheet [style*="#16a34a"],
        .valence-report-sheet [style*="#059669"],
        .valence-report-sheet [style*="#34d399"] {
          color: #14532d !important;
        }
        .valence-report-sheet [style*="#94a3b8"],
        .valence-report-sheet [style*="#64748b"],
        .valence-report-sheet [style*="#475569"],
        .valence-report-sheet [style*="var(--text-muted)"],
        .valence-report-sheet [style*="var(--text-secondary)"] {
          color: #1e293b !important;
        }
        .valence-report-sheet [style*="rgba(34, 197, 94"] {
          color: #14532d !important;
          border-color: #166534 !important;
        }
      `}</style>

      {/* Top Action Bar (Hidden in PDF) */}
      <div
        className="valence-report-toolbar"
        style={{
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 22px",
          borderBottom: "1px solid rgba(148, 163, 184, 0.2)",
          background: "rgba(9, 16, 30, 0.94)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <button
            onClick={onClose}
            style={{
              border: "1px solid rgba(148, 163, 184, 0.3)",
              background: "rgba(30, 41, 59, 0.8)",
              color: "#f8fafc",
              padding: "7px 12px",
              borderRadius: "10px",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <ArrowLeft size={14} />
            <span>Back to Bench</span>
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: "7px", color: "#f8fafc", fontWeight: 800, fontSize: "13.5px" }}>
            <FileText size={16} color="#38bdf8" />
            <span>VALENCE - Virtual Chemistry Lab — {experiment?.code}</span>
          </div>
        </div>

        <button
          onClick={handleSavePdf}
          disabled={saving}
          style={{
            border: "none",
            background: "#38bdf8",
            color: "#0f172a",
            padding: "8px 15px",
            borderRadius: "10px",
            fontSize: "12px",
            fontWeight: 800,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            boxShadow: "0 6px 20px rgba(56, 189, 248, 0.32)",
          }}
        >
          <Download size={14} />
          <span>{saving ? "Preparing PDF..." : "Save Report (PDF)"}</span>
        </button>
      </div>

      {/* Scrollable A4 Paper Report Container */}
      <div
        className="valence-report-scroll"
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "24px 16px 40px",
          display: "flex",
          justifyContent: "center",
        }}
      >
        <article
          className="valence-report-sheet"
          style={{
            width: "100%",
            maxWidth: "820px",
            background: "#ffffff",
            color: "#0f172a",
            borderRadius: "16px",
            padding: "28px 34px",
            boxShadow: "0 24px 60px rgba(0, 0, 0, 0.55)",
            height: "fit-content",
          }}
        >
          <table className="print-layout-table">
            <thead>
              <tr className="print-spacer">
                <td />
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ padding: 0 }}>
                  <div className="report-content-flow">
                    {/* Report Header */}
                    <header
                      style={{
                        borderBottom: "2px solid #0f172a",
                        paddingBottom: "12px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-end",
                        gap: "12px",
                      }}
                    >
                      <div>
                        <div style={{ fontSize: "11px", fontWeight: 800, color: "#0284c7", letterSpacing: "0.08em" }}>
                          VALENCE - Virtual Chemistry Lab
                        </div>
                        <h1 style={{ margin: "4px 0 0", fontSize: "18px", fontWeight: 900, color: "#0f172a", lineHeight: 1.25 }}>
                          {experiment?.code}: {experiment?.title}
                        </h1>
                      </div>
                      <div style={{ textAlign: "right", fontSize: "11px", color: "#334155", flexShrink: 0, lineHeight: 1.5 }}>
                        <div>
                          <strong>Student ID:</strong> {studentId}
                        </div>
                        <div>
                          <strong>Date:</strong> {todayStr}
                        </div>
                      </div>
                    </header>

                    {/* 1. Aim */}
                    {experiment?.aim && (
                      <section>
                        <h2
                          style={{
                            margin: "0 0 4px",
                            fontSize: "12.5px",
                            fontWeight: 800,
                            color: "#0f172a",
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                          }}
                        >
                          1. Aim
                        </h2>
                        <p style={{ margin: 0, fontSize: "12px", color: "#334155", lineHeight: 1.55 }}>{experiment.aim}</p>
                      </section>
                    )}

                    {/* 2. What Was Performed */}
                    <section className="report-card">
                      <h2
                        style={{
                          margin: "0 0 8px",
                          fontSize: "12.5px",
                          fontWeight: 800,
                          color: "#0f172a",
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                        }}
                      >
                        2. Procedure Performed &amp; Reagents Used
                      </h2>

                      {reportSteps.length > 0 && (
                        <div style={{ display: "flex", flexDirection: "column", gap: "5px", marginBottom: dispensedReagents.length ? "10px" : 0 }}>
                          {reportSteps.map((st) => (
                            <div
                              key={st.step_no}
                              style={{
                                display: "flex",
                                alignItems: "flex-start",
                                gap: "7px",
                                fontSize: "11.5px",
                                color: "#1e293b",
                                lineHeight: 1.4,
                              }}
                            >
                              <CheckCircle2 size={13} color="#16a34a" style={{ flexShrink: 0, marginTop: "2px" }} />
                              <span>
                                <strong>Step {st.step_no}:</strong> {st.instruction}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {dispensedReagents.length > 0 && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", paddingTop: "6px", borderTop: "1px dashed #cbd5e1" }}>
                          {dispensedReagents.map(([id, vol]) => (
                            <span
                              key={id}
                              style={{
                                fontSize: "10.5px",
                                fontWeight: 700,
                                padding: "3px 8px",
                                borderRadius: "6px",
                                background: "#f1f5f9",
                                border: "1px solid #cbd5e1",
                                color: "#0f172a",
                              }}
                            >
                              {id}: {Number(vol).toFixed(2)} mL
                            </span>
                          ))}
                        </div>
                      )}
                    </section>

                    {/* 3. Recorded Observations */}
                    {isExp05Report && exp05State ? (
                      <section className="report-card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                        <h2
                          style={{
                            margin: "0 0 2px",
                            fontSize: "12.5px",
                            fontWeight: 800,
                            color: "#0f172a",
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                          }}
                        >
                          3. Observation Tables
                        </h2>

                        {/* Part A: Dilution Table */}
                        <div>
                          <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#0f172a", marginBottom: "5px" }}>
                            Part A — Preparation of Standard KMnO₄ Solutions
                          </div>
                          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px", border: "1px solid #cbd5e1" }}>
                            <thead>
                              <tr style={{ background: "#f1f5f9", color: "#0f172a" }}>
                                <th style={{ padding: "5px 8px", textAlign: "center", borderBottom: "1px solid #cbd5e1" }}>Flask No.</th>
                                <th style={{ padding: "5px 8px", textAlign: "right", borderBottom: "1px solid #cbd5e1" }}>0.01 M KMnO₄ (mL)</th>
                                <th style={{ padding: "5px 8px", textAlign: "right", borderBottom: "1px solid #cbd5e1" }}>Distilled Water (mL)</th>
                                <th style={{ padding: "5px 8px", textAlign: "right", borderBottom: "1px solid #cbd5e1" }}>Total Vol (mL)</th>
                                <th style={{ padding: "5px 8px", textAlign: "right", borderBottom: "1px solid #cbd5e1" }}>Conc. (M)</th>
                              </tr>
                            </thead>
                            <tbody className="tabular-nums">
                              {(exp05State.beakers || []).map((b) => (
                                <tr key={b.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                                  <td style={{ padding: "5px 8px", textAlign: "center", fontWeight: 700 }}>{b.id}</td>
                                  <td style={{ padding: "5px 8px", textAlign: "right" }}>{b.kmno4Ml}</td>
                                  <td style={{ padding: "5px 8px", textAlign: "right" }}>{b.waterMl}</td>
                                  <td style={{ padding: "5px 8px", textAlign: "right" }}>{b.kmno4Ml + b.waterMl}</td>
                                  <td style={{ padding: "5px 8px", textAlign: "right", fontWeight: 700 }}>{Number(b.targetConc).toFixed(3)}</td>
                                </tr>
                              ))}
                              <tr>
                                <td style={{ padding: "5px 8px", textAlign: "center", fontWeight: 700 }}>6</td>
                                <td colSpan={2} style={{ padding: "5px 8px", textAlign: "center" }}>Unknown KMnO₄ Sample</td>
                                <td style={{ padding: "5px 8px", textAlign: "right" }}>10</td>
                                <td style={{ padding: "5px 8px", textAlign: "right", fontWeight: 700, color: "#065f46" }}>
                                  {exp05Calib?.estUnknownConc != null
                                    ? `${Number(exp05Calib.estUnknownConc).toFixed(4)} M`
                                    : "Unknown"}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        {/* Part B: Selection of λmax */}
                        <div>
                          <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#0f172a", marginBottom: "5px" }}>
                            Part B — Selection of λmax (0.006 M KMnO₄)
                          </div>
                          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px", border: "1px solid #cbd5e1" }}>
                            <thead>
                              <tr style={{ background: "#f1f5f9", color: "#0f172a" }}>
                                <th style={{ padding: "5px 8px", textAlign: "center", borderBottom: "1px solid #cbd5e1" }}>Wavelength (nm)</th>
                                <th style={{ padding: "5px 8px", textAlign: "right", borderBottom: "1px solid #cbd5e1" }}>Absorbance (O.D.)</th>
                                <th style={{ padding: "5px 8px", textAlign: "right", borderBottom: "1px solid #cbd5e1" }}>Transmittance (%T)</th>
                              </tr>
                            </thead>
                            <tbody className="tabular-nums">
                              {[400, 420, 470, 500, 530, 620, 660, 700].map((wl) => {
                                const row = (exp05State.lambdaLogs || []).find((r) => r.wavelength === wl);
                                return (
                                  <tr key={wl} style={{ borderBottom: "1px solid #e2e8f0" }}>
                                    <td style={{ padding: "5px 8px", textAlign: "center", fontWeight: 700 }}>{wl}</td>
                                    <td style={{ padding: "5px 8px", textAlign: "right", fontWeight: 700, color: "#065f46" }}>
                                      {row ? Number(row.absorbance).toFixed(3) : "—"}
                                    </td>
                                    <td style={{ padding: "5px 8px", textAlign: "right" }}>
                                      {row ? `${Number(row.transmittance).toFixed(1)}%` : "—"}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        {/* Part C: Beer-Lambert Observation Table */}
                        <div>
                          <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#0f172a", marginBottom: "5px" }}>
                            Part C — Observation Table (Beer&apos;s Law &amp; Unknown)
                          </div>
                          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px", border: "1px solid #cbd5e1" }}>
                            <thead>
                              <tr style={{ background: "#f1f5f9", color: "#0f172a" }}>
                                <th style={{ padding: "5px 8px", textAlign: "center", borderBottom: "1px solid #cbd5e1" }}>Sr. No.</th>
                                <th style={{ padding: "5px 8px", textAlign: "left", borderBottom: "1px solid #cbd5e1" }}>Conc. of Solution (C, M)</th>
                                <th style={{ padding: "5px 8px", textAlign: "right", borderBottom: "1px solid #cbd5e1" }}>Absorbance (A)</th>
                                <th style={{ padding: "5px 8px", textAlign: "right", borderBottom: "1px solid #cbd5e1" }}>%T</th>
                              </tr>
                            </thead>
                            <tbody className="tabular-nums">
                              {[0.002, 0.004, 0.006, 0.008, 0.01].map((c, idx) => {
                                const key = c.toFixed(3);
                                const row = safeBeerLogs.find((r) => r.sampleKey === key);
                                return (
                                  <tr key={key} style={{ borderBottom: "1px solid #e2e8f0" }}>
                                    <td style={{ padding: "5px 8px", textAlign: "center" }}>{idx + 1}</td>
                                    <td style={{ padding: "5px 8px", fontWeight: 600 }}>{key}</td>
                                    <td style={{ padding: "5px 8px", textAlign: "right", fontWeight: 700, color: "#065f46" }}>
                                      {row ? Number(row.absorbance).toFixed(3) : "—"}
                                    </td>
                                    <td style={{ padding: "5px 8px", textAlign: "right" }}>
                                      {row ? `${Number(row.transmittance).toFixed(1)}%` : "—"}
                                    </td>
                                  </tr>
                                );
                              })}
                              {(() => {
                                const unkRow = safeBeerLogs.find((r) => r.isUnknown);
                                return (
                                  <tr>
                                    <td style={{ padding: "5px 8px", textAlign: "center", fontWeight: 700 }}>6</td>
                                    <td style={{ padding: "5px 8px", fontWeight: 700, color: "#92400e" }}>
                                      Unknown
                                      {exp05Calib?.estUnknownConc != null
                                        ? ` (${Number(exp05Calib.estUnknownConc).toFixed(4)} M)`
                                        : ""}
                                    </td>
                                    <td style={{ padding: "5px 8px", textAlign: "right", fontWeight: 800, color: "#92400e" }}>
                                      {unkRow ? Number(unkRow.absorbance).toFixed(3) : "—"}
                                    </td>
                                    <td style={{ padding: "5px 8px", textAlign: "right" }}>
                                      {unkRow ? `${Number(unkRow.transmittance).toFixed(1)}%` : "—"}
                                    </td>
                                  </tr>
                                );
                              })()}
                            </tbody>
                          </table>
                        </div>
                      </section>
                    ) : (
                      observations.length > 0 && (
                        <section className="report-card">
                          <h2
                            style={{
                              margin: "0 0 8px",
                              fontSize: "12.5px",
                              fontWeight: 800,
                              color: "#0f172a",
                              textTransform: "uppercase",
                              letterSpacing: "0.04em",
                            }}
                          >
                            3. Recorded Observations
                          </h2>

                          {isExp09Report ? (() => {
  const { w1 = null, w2 = null, currentA = null, timeSec = null } = exp09State?.logged || {};
  const depW = w1 != null && w2 != null ? Math.max(0, w2 - w1) : null;
  const zVal = depW != null && currentA > 0 && timeSec > 0 ? depW / (currentA * timeSec) : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px", border: "1px solid #cbd5e1" }}>
        <thead>
          <tr style={{ background: "#f1f5f9", color: "#0f172a" }}>
            <th style={{ padding: "5px 8px", textAlign: "left", borderBottom: "1px solid #cbd5e1", width: "42px" }}>Sr.</th>
             <th style={{ padding: "5px 8px", textAlign: "left", borderBottom: "1px solid #cbd5e1" }}>Observation</th>
            <th style={{ padding: "5px 8px", textAlign: "center", borderBottom: "1px solid #cbd5e1", width: "90px" }}>Symbol</th>
            <th style={{ padding: "5px 8px", textAlign: "right", borderBottom: "1px solid #cbd5e1" }}>Value</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {[
            [1, "Weight of copper cathode before deposition", "W₁", w1 != null ? `${w1.toFixed(4)} g` : "—"],
            [2, "Weight of copper cathode after deposition", "W₂", w2 != null ? `${w2.toFixed(4)} g` : "—"],
            [3, "Weight of copper deposited", "W = W₂ − W₁", depW != null ? `${depW.toFixed(4)} g` : "—"],
            [4, "Current in ampere", "I", currentA != null ? `${currentA.toFixed(2)} A` : "—"],
            [5, "Time in seconds", "t", timeSec != null ? `${timeSec} s` : "—"],
          ].map(([sr, desc, sym, val]) => (
            <tr key={sr} style={{ borderBottom: "1px solid #e2e8f0" }}>
              <td style={{ padding: "5px 8px", color: "#64748b" }}>{sr}</td>
              <td style={{ padding: "5px 8px", fontWeight: 600 }}>{desc}</td>
              <td style={{ padding: "5px 8px", textAlign: "center", fontWeight: 700 }}>{sym}</td>
              <td style={{ padding: "5px 8px", textAlign: "right", fontWeight: 700 }}>{val}</td>
            </tr>
          ))}
          <tr style={{ background: "#f8fafc" }}>
            <td colSpan={3} style={{ padding: "6px 8px", fontWeight: 800, color: "#0f172a" }}>
              Electrochemical Equivalent (Z = W / (I × t))
            </td>
            <td style={{ padding: "6px 8px", textAlign: "right", fontWeight: 800, color: "#065f46" }}>
              {zVal != null ? `${zVal.toFixed(6)} g/C` : "—"}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
})() : isExp08Report ? (() => {
  const parts = exp08State?.parts || {};
  const A = parts.A?.logged || {};
  const B = parts.B?.logged || {};
  const C = parts.C?.logged || {};

  const getObsPart = (p) =>
    [...(observations || [])]
      .reverse()
      .find((o) => o && typeof o === "object" && Number(o.part) === p) || {};

  const pA = getObsPart(1);
  const pB = getObsPart(2);
  const pC = getObsPart(3);

  const fmt = (v) =>
    v != null && !Number.isNaN(Number(v)) ? Number(v).toFixed(3) : null;

  const w1 = A.w1 ?? pA.w1 ?? null;
  const w2 = A.w2 ?? pA.w2 ?? null;
  const w3 = A.w3 ?? pA.w3 ?? null;

  const x1 = B.w1 ?? pB.x1 ?? pB.w1 ?? null;
  const x2 = B.w2 ?? pB.x2 ?? pB.w2 ?? null;
  const x3 = B.w3 ?? pB.x3 ?? pB.w3 ?? null;

  const y1 = C.w1 ?? pC.y1 ?? pC.w1 ?? null;
  const y2 = C.w2 ?? pC.y2 ?? pC.w2 ?? null;
  const y3 = C.w3 ?? pC.y3 ?? pC.w3 ?? null;

  const mCoal = w1 != null && w2 != null ? w2 - w1 : null;
  const mLoss = w2 != null && w3 != null ? w2 - w3 : null;
  const pctM =
    mCoal && mLoss != null ? (mLoss / mCoal) * 100 : pA.moisture_pct ?? null;

  const vmCoal = x1 != null && x2 != null ? x2 - x1 : null;
  const vmLoss = x2 != null && x3 != null ? x2 - x3 : null;
  const pctVM =
    vmCoal && vmLoss != null ? (vmLoss / vmCoal) * 100 : pB.vm_pct ?? null;

  const ashCoal = y1 != null && y2 != null ? y2 - y1 : null;
  const ashWt = y3 != null && y1 != null ? y3 - y1 : null;
  const pctAsh =
    ashCoal && ashWt != null ? (ashWt / ashCoal) * 100 : pC.ash_pct ?? null;

  const pctFC =
    pctM != null && pctVM != null && pctAsh != null
      ? Math.max(0, 100 - (Number(pctM) + Number(pctVM) + Number(pctAsh)))
      : null;

  const renderWeightTable = (title, rows, formulaLabel, pctVal) => (
    <div>
      <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#0f172a", marginBottom: "4px" }}>
        {title}
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px", border: "1px solid #cbd5e1" }}>
        <thead>
          <tr style={{ background: "#f1f5f9", color: "#0f172a" }}>
            <th style={{ padding: "5px 8px", textAlign: "left", borderBottom: "1px solid #cbd5e1", width: "42px" }}>Sr</th>
            <th style={{ padding: "5px 8px", textAlign: "left", borderBottom: "1px solid #cbd5e1" }}>Description</th>
            <th style={{ padding: "5px 8px", textAlign: "right", borderBottom: "1px solid #cbd5e1" }}>Value (g)</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {rows.map(([sr, desc, val]) => (
            <tr key={sr} style={{ borderBottom: "1px solid #e2e8f0" }}>
              <td style={{ padding: "4px 8px", color: "#64748b" }}>{sr}</td>
              <td style={{ padding: "4px 8px", fontWeight: 600 }}>{desc}</td>
              <td style={{ padding: "4px 8px", textAlign: "right", fontWeight: 700 }}>
                {val != null ? `${fmt(val)} g` : "—"}
              </td>
            </tr>
          ))}
          <tr style={{ background: "#f8fafc" }}>
            <td colSpan={2} style={{ padding: "5px 8px", fontWeight: 700, color: "#0f172a" }}>
              {formulaLabel}
            </td>
            <td style={{ padding: "5px 8px", textAlign: "right", fontWeight: 800, color: "#065f46" }}>
              {pctVal != null ? `${Number(pctVal).toFixed(2)}%` : "—"}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      {renderWeightTable(
        "Part A: Moisture Content (100–110°C, 1 hr)",
        [
          [1, "Weight of empty crucible (W₁)", w1],
          [2, "Weight of crucible + coal (W₂)", w2],
          [3, "Weight of coal (W₂ − W₁)", mCoal],
          [4, "Weight of crucible + coal after heating (W₃)", w3],
          [5, "Loss in weight of coal (W₂ − W₃)", mLoss],
        ],
        "% Moisture = [(W₂ − W₃) / (W₂ − W₁)] × 100",
        pctM
      )}
      {renderWeightTable(
        "Part B: Volatile Matter Content (950 ± 20°C, 7 min)",
        [
          [1, "Weight of empty crucible (X₁)", x1],
          [2, "Weight of crucible + coal (X₂)", x2],
          [3, "Weight of coal (X₂ − X₁)", vmCoal],
          [4, "Weight of crucible + coal after heating (X₃)", x3],
          [5, "Loss in weight of coal (X₂ − X₃)", vmLoss],
        ],
        "% Volatile Matter = [(X₂ − X₃) / (X₂ − X₁)] × 100",
        pctVM
      )}
      {renderWeightTable(
        "Part C: Ash Content (700–800°C, 30 min)",
        [
          [1, "Weight of empty crucible (Y₁)", y1],
          [2, "Weight of crucible + coal (Y₂)", y2],
          [3, "Weight of coal (Y₂ − Y₁)", ashCoal],
          [4, "Weight of crucible + ash (Y₃)", y3],
          [5, "Weight of ash (Y₃ − Y₁)", ashWt],
        ],
        "% Ash = [(Y₃ − Y₁) / (Y₂ − Y₁)] × 100",
        pctAsh
      )}

      <div>
        <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#0f172a", marginBottom: "4px" }}>
          Result — Proximate Analysis Summary
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px", border: "1px solid #cbd5e1" }}>
          <thead>
            <tr style={{ background: "#f1f5f9", color: "#0f172a" }}>
              <th style={{ padding: "5px 8px", textAlign: "left", borderBottom: "1px solid #cbd5e1", width: "42px" }}>Sr</th>
              <th style={{ padding: "5px 8px", textAlign: "left", borderBottom: "1px solid #cbd5e1" }}>Constituent</th>
              <th style={{ padding: "5px 8px", textAlign: "right", borderBottom: "1px solid #cbd5e1" }}>Percentage</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {[
              [1, "Moisture", pctM],
              [2, "Volatile matter", pctVM],
              [3, "Ash", pctAsh],
              [4, "Fixed carbon = 100 − (%M + %VM + %Ash)", pctFC],
            ].map(([sr, name, val]) => (
              <tr key={sr} style={{ borderBottom: "1px solid #e2e8f0" }}>
                <td style={{ padding: "5px 8px", color: "#64748b" }}>{sr}</td>
                <td style={{ padding: "5px 8px", fontWeight: sr === 4 ? 800 : 600 }}>{name}</td>
                <td style={{ padding: "5px 8px", textAlign: "right", fontWeight: 800, color: sr === 4 ? "#065f46" : "#0284c7" }}>
                  {val != null ? `${Number(val).toFixed(2)}%` : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
})() : isExp07Report ? (() => {
  const backRow = observations.find((o) => o && typeof o === "object" && Number(o.part) === 1);
  const blankRow = observations.find((o) => o && typeof o === "object" && Number(o.part) === 2);
  const xVal = backRow ? Number(backRow.vol ?? backRow.fbr ?? backRow.diff_ml ?? 0) : null;
  const yVal = blankRow ? Number(blankRow.vol ?? blankRow.fbr ?? blankRow.diff_ml ?? 0) : null;

  const renderMohrTable = (title, cbrLabel, val) => (
    <div>
      <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#0f172a", marginBottom: "5px" }}>{title}</div>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px", border: "1px solid #cbd5e1" }}>
        <thead>
          <tr style={{ background: "#f1f5f9", color: "#0f172a" }}>
            <th style={{ padding: "5px 8px", textAlign: "left", borderBottom: "1px solid #cbd5e1" }}>Reading in mL</th>
            <th style={{ padding: "5px 8px", textAlign: "center", borderBottom: "1px solid #cbd5e1" }}>Reading</th>
            <th style={{ padding: "5px 8px", textAlign: "right", borderBottom: "1px solid #cbd5e1" }}>
              Burette Reading ({cbrLabel})
            </th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
            <td style={{ padding: "5px 8px", fontWeight: 600 }}>Initial</td>
            <td style={{ padding: "5px 8px", textAlign: "center" }}>0.00</td>
            <td rowSpan={3} style={{ padding: "5px 8px", textAlign: "right", fontWeight: 800, color: "#065f46" }}>
              {val != null ? `${val.toFixed(2)} mL` : "—"}
            </td>
          </tr>
          <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
            <td style={{ padding: "5px 8px", fontWeight: 600 }}>Final</td>
            <td style={{ padding: "5px 8px", textAlign: "center" }}>{val != null ? val.toFixed(2) : "—"}</td>
          </tr>
          <tr>
            <td style={{ padding: "5px 8px", fontWeight: 700 }}>Difference</td>
            <td style={{ padding: "5px 8px", textAlign: "center", fontWeight: 700 }}>{val != null ? val.toFixed(2) : "—"}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      {renderMohrTable("Back Titration (Water Sample — 50 mL)", "X", xVal)}
      {renderMohrTable("Blank Titration (Distilled Water — 50 mL)", "Y", yVal)}
    </div>
  );
})() : isExp06Report ? (
  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px", border: "1px solid #cbd5e1" }}>
                              <thead>
                                <tr style={{ background: "#f1f5f9", color: "#0f172a" }}>
                                  <th style={{ padding: "5px 8px", textAlign: "right", borderBottom: "1px solid #cbd5e1" }}>Vol. K₂Cr₂O₇ (mL)</th>
                                  <th style={{ padding: "5px 8px", textAlign: "right", borderBottom: "1px solid #cbd5e1" }}>Potential E (mV)</th>
                                  <th style={{ padding: "5px 8px", textAlign: "right", borderBottom: "1px solid #cbd5e1" }}>ΔE = E₂−E₁ (mV)</th>
                                  <th style={{ padding: "5px 8px", textAlign: "right", borderBottom: "1px solid #cbd5e1" }}>ΔV = V₂−V₁ (mL)</th>
                                  <th style={{ padding: "5px 8px", textAlign: "right", borderBottom: "1px solid #cbd5e1" }}>ΔE/ΔV (mV/mL)</th>
                                </tr>
                              </thead>
                              <tbody className="tabular-nums">
                                {[...observations]
                                  .filter((o) => o && typeof o === "object" && o.emf != null)
                                  .sort((a, b) => Number(a.vol) - Number(b.vol))
                                  .map((obs, idx, arr) => {
                                    const prev = idx > 0 ? arr[idx - 1] : null;
                                    const dE = prev ? Number(obs.emf) - Number(prev.emf) : null;
                                    const dV = prev ? Number(obs.vol) - Number(prev.vol) : null;
                                    const deriv = dV && dV > 0 ? dE / dV : null;
                                    return (
                                      <tr key={idx} style={{ borderBottom: "1px solid #e2e8f0" }}>
                                        <td style={{ padding: "5px 8px", textAlign: "right", fontWeight: 700 }}>{Number(obs.vol).toFixed(2)}</td>
                                        <td style={{ padding: "5px 8px", textAlign: "right", fontWeight: 700, color: "#065f46" }}>{Number(obs.emf).toFixed(0)}</td>
                                        <td style={{ padding: "5px 8px", textAlign: "right" }}>{dE != null ? dE.toFixed(1) : "—"}</td>
                                        <td style={{ padding: "5px 8px", textAlign: "right" }}>{dV != null ? dV.toFixed(2) : "—"}</td>
                                        <td style={{ padding: "5px 8px", textAlign: "right", fontWeight: 700 }}>{deriv != null ? deriv.toFixed(1) : "—"}</td>
                                      </tr>
                                    );
                                  })}
                              </tbody>
                            </table>
                          ) : isExp02Report ? (
                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11.5px", border: "1px solid #cbd5e1" }}>
                              <thead>
                                <tr style={{ background: "#f1f5f9", color: "#0f172a" }}>
                                  <th style={{ padding: "6px 10px", textAlign: "left", borderBottom: "1px solid #cbd5e1" }}>#</th>
                                  <th style={{ padding: "6px 10px", textAlign: "left", borderBottom: "1px solid #cbd5e1" }}>Water Sample</th>
                                  <th style={{ padding: "6px 10px", textAlign: "right", borderBottom: "1px solid #cbd5e1" }}>P End Point [V₁]</th>
                                  <th style={{ padding: "6px 10px", textAlign: "right", borderBottom: "1px solid #cbd5e1" }}>M End Point [V₂]</th>
                                </tr>
                              </thead>
                              <tbody className="tabular-nums">
                                {[1, 2, 3].map((partNo) => {
                                  const obs = observations.find(
                                    (o) => o && typeof o === "object" && Number(o.part) === partNo
                                  );
                                  const v1 = obs?.v1 ?? obs?.p_ml ?? obs?.p_endpoint ?? null;
                                  const v2 = obs?.v2 ?? obs?.m_ml ?? obs?.m_endpoint ?? null;
                                  return (
                                    <tr key={partNo} style={{ borderBottom: "1px solid #e2e8f0" }}>
                                      <td style={{ padding: "6px 10px", color: "#64748b" }}>{partNo}</td>
                                      <td style={{ padding: "6px 10px", fontWeight: 600 }}>Sample {partNo} (Part {partNo})</td>
                                      <td style={{ padding: "6px 10px", textAlign: "right", fontWeight: 800, color: "#db2777" }}>
                                        {v1 != null ? `${Number(v1).toFixed(2)} mL` : "—"}
                                      </td>
                                      <td style={{ padding: "6px 10px", textAlign: "right", fontWeight: 800, color: "#dc2626" }}>
                                        {v2 != null ? `${Number(v2).toFixed(2)} mL` : "—"}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          ) : (
                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11.5px", border: "1px solid #cbd5e1" }}>
                              <thead>
                                <tr style={{ background: "#f1f5f9", color: "#0f172a" }}>
                                  <th style={{ padding: "6px 10px", textAlign: "left", borderBottom: "1px solid #cbd5e1" }}>#</th>
                                  <th style={{ padding: "6px 10px", textAlign: "left", borderBottom: "1px solid #cbd5e1" }}>Stage / Metric</th>
                                  <th style={{ padding: "6px 10px", textAlign: "right", borderBottom: "1px solid #cbd5e1" }}>Reading</th>
                                </tr>
                              </thead>
                              <tbody className="tabular-nums">
                                {observations.map((obs, idx) => {
                                  const isObj = typeof obs === "object" && obs !== null;
                                  const label = isObj
                                    ? obs.part
                                      ? `Part ${obs.part}`
                                      : obs.ph != null
                                      ? `Vol ${Number(obs.vol).toFixed(2)} mL`
                                      : obs.cond != null
                                      ? `Vol ${Number(obs.vol).toFixed(2)} mL`
                                      : obs.emf != null
                                      ? `Vol ${Number(obs.vol).toFixed(2)} mL`
                                      : `Trial ${idx + 1}`
                                    : `Trial ${idx + 1}`;
                                  const value = isObj
                                    ? obs.ph != null
                                      ? `pH ${Number(obs.ph).toFixed(2)}`
                                      : obs.cond != null
                                      ? `${Number(obs.cond).toFixed(2)} mS`
                                      : obs.emf != null
                                      ? `${Number(obs.emf).toFixed(0)} mV`
                                      : `${Number(obs.vol ?? obs.diff_ml ?? 0).toFixed(2)} mL`
                                    : `${Number(obs).toFixed(2)} mL`;
                                  return (
                                    <tr key={idx} style={{ borderBottom: "1px solid #e2e8f0" }}>
                                      <td style={{ padding: "6px 10px", color: "#64748b" }}>{idx + 1}</td>
                                      <td style={{ padding: "6px 10px", fontWeight: 600 }}>{label}</td>
                                      <td style={{ padding: "6px 10px", textAlign: "right", fontWeight: 800, color: "#0284c7" }}>{value}</td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          )}
                        </section>
                      )
                    )}

                    {/* 4. Plotted Graphs */}
                    {graphs.length > 0 && (
                      <section className="report-card">
                        <h2
                          style={{
                            margin: "0 0 8px",
                            fontSize: "12.5px",
                            fontWeight: 800,
                            color: "#0f172a",
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                          }}
                        >
                          4. Plotted Graphs
                        </h2>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "14px" }}>
                          {graphs.map((g, idx) => (
                            <ReportGraphSVG key={idx} {...g} />
                          ))}
                        </div>
                      </section>
                    )}

                    {/* Calculations & Result */}
                    <section className="report-card">
                      <h2
                        style={{
                          margin: "0 0 6px",
                          fontSize: "12.5px",
                          fontWeight: 800,
                          color: "#0f172a",
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                        }}
                      >
                        {graphs.length > 0 ? "5." : "4."} Calculations &amp; Final Result
                      </h2>
                      <ExperimentCalculations
                        experimentId={experiment?.id}
                        observations={observations}
                        curvePoints={curvePoints}
                        exp05State={exp05State}
                        exp08State={exp08State}
                        exp09State={exp09State}
                        exp10State={exp10State}
                        exp11aState={exp11aState}
                        exp11bState={exp11bState}
                      />
                    </section>

                    {/* Questions & Answers */}
                    {manualQuestions.length > 0 && (
                      <section
                        style={{
                          marginTop: "6px",
                          paddingTop: "14px",
                          borderTop: "1.5px solid #cbd5e1",
                        }}
                      >
                        <h2
                          style={{
                            fontSize: "12.5px",
                            fontWeight: 800,
                            color: "#0f172a",
                            margin: "0 0 12px 0",
                            letterSpacing: "0.04em",
                            textTransform: "uppercase",
                          }}
                        >
                          {graphs.length > 0 ? "6." : "5."} Questions &amp; Answers
                        </h2>

                        {manualQuestions.map((question, idx) => (
                          <div key={idx} className="qa-item" style={{ marginBottom: "18px", breakInside: "avoid" }}>
                            <div
                              style={{
                                fontSize: "12.5px",
                                fontWeight: 700,
                                color: "#0f172a",
                                marginBottom: "8px",
                                lineHeight: 1.4,
                              }}
                            >
                              Q{idx + 1}. {question}
                            </div>

                            <div style={{ display: "flex", flexDirection: "column" }}>
                              {Array.from({ length: 6 }).map((_, lineIdx) => (
                                <div
                                  key={lineIdx}
                                  style={{
                                    height: "24px",
                                    borderBottom: "1px solid #94a3b8",
                                    width: "100%",
                                  }}
                                />
                              ))}
                            </div>
                          </div>
                        ))}
                      </section>
                    )}

                    {/* Footer Signature Line */}
                    <footer
                      style={{
                        marginTop: "12px",
                        paddingTop: "12px",
                        borderTop: "1px solid #cbd5e1",
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "11px",
                        fontWeight: 600,
                        color: "#475569",
                      }}
                    >
                      <span>Date: _______________</span>
                      <span>Generated by VALENCE - Virtual Chemistry Lab</span>
                      <span>Faculty Remark / Signature: ______________________</span>
                    </footer>
                  </div>
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="print-spacer">
                <td />
              </tr>
            </tfoot>
          </table>
        </article>
      </div>
    </div>
  );
}