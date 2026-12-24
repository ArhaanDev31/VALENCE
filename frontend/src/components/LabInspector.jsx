import React, { useState } from "react";
import { CheckCircle2, Circle, Sparkles, ChevronRight, ChevronLeft, BookOpen, FileText, ExternalLink } from "lucide-react";
import { computePhEquivalence, computeCondEquivalence, computePotentiometryEquivalence } from "./StudioView.jsx";
import { isBeakerPrepared, computeBeerCalibration } from "./ColorimetryBench.jsx";
import { computeExp08Results } from "./CoalAnalysisBench.jsx";
import { computeExp09Results } from "./ElectroplatingBench.jsx";
import { EXPERIMENT_MANUAL_MANIFEST, resolveExperimentManuals } from "../data/manualManifest.js";

function LivePlot({ points, metricKey, label, color }) {
  const validPoints = (points || []).filter(
    (p) => p[metricKey] !== null && p[metricKey] !== undefined && !Number.isNaN(Number(p[metricKey]))
  );

  if (validPoints.length < 2) {
    return (
      <div style={{ fontSize: "10.5px", color: "var(--text-muted)", padding: "8px 0" }}>
        Titrate from burette to plot live {label} curve...
      </div>
    );
  }
  const maxVol = Math.max(10, ...validPoints.map((p) => p.vol));
  const vals = validPoints.map((p) => Number(p[metricKey]));
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals, minVal + 0.5);

  const svgPts = validPoints
    .map((p) => {
      const x = 10 + (p.vol / maxVol) * 200;
      const y = 66 - ((Number(p[metricKey]) - minVal) / (maxVal - minVal)) * 54;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg width="100%" height="76" viewBox="0 0 220 76" style={{ overflow: "visible" }}>
      <line x1="10" y1="66" x2="212" y2="66" stroke="var(--glass-border)" strokeWidth="1" />
      <line x1="10" y1="10" x2="10" y2="66" stroke="var(--glass-border)" strokeWidth="1" />
      <polyline fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" points={svgPts} />
      {validPoints.map((p, idx) => {
        const x = 10 + (p.vol / maxVol) * 200;
        const y = 66 - ((Number(p[metricKey]) - minVal) / (maxVal - minVal)) * 54;
        return <circle key={idx} cx={x} cy={y} r="2.2" fill={color} />;
      })}
    </svg>
  );
}

function extractExp01Trials(obsList, targetPart) {
  return (obsList || [])
    .filter((o) => {
      if (o && typeof o === "object") {
        return Number(o.part ?? 1) === targetPart;
      }
      return targetPart === 1;
    })
    .map((o) => {
      if (typeof o === "number") {
        return { ibr: 0, fbr: o, diff: o };
      }
      const ibr = o?.ibr != null ? Number(o.ibr) : 0;
      const rawDiff =
        o?.diff_ml ?? o?.volume_ml ?? o?.vol ?? (o?.fbr != null ? Number(o.fbr) - ibr : null);
      const diff = rawDiff != null && !Number.isNaN(Number(rawDiff)) ? Number(rawDiff) : null;
      const fbr =
        o?.fbr != null && !Number.isNaN(Number(o.fbr))
          ? Number(o.fbr)
          : diff != null
          ? ibr + diff
          : null;
      return { ibr, fbr, diff };
    });
}

function computeExp01Cbr(trials) {
  const vals = trials.map((t) => t.diff).filter((v) => typeof v === "number" && v > 0);
  if (!vals.length) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function extractExp02ByPart(obsList) {
  const map = {
    1: { v1: null, v2: null },
    2: { v1: null, v2: null },
    3: { v1: null, v2: null },
  };
  (obsList || []).forEach((o) => {
    if (!o || typeof o !== "object") return;
    const part = Number(o.part);
    if (part === 1 || part === 2 || part === 3) {
      map[part] = {
        v1: o.v1 ?? o.p_ml ?? o.p_endpoint ?? null,
        v2: o.v2 ?? o.m_ml ?? o.m_endpoint ?? null,
      };
    }
  });
  return map;
}

export default function LabInspector({
  mode,
  experiment,
  session,
  observations,
  curvePoints,
  phMeterState = { calibrated: false, washed: false, dipped: false },
  condMeterState = { calibrated: false, washed: false, dipped: false },
  exp05State = null,
  onChangeExp05State,
  exp08State = null,
  onChangeExp08State,
  exp09State = null,
  exp10State = null,
  exp11aState = null,
  exp11bState = null,
  potMeterState = { calibrated: false, connected: false, dipped: false },
  onOpenViva,
  onOpenReport,
  onSwitchPart,
}) {
  const [collapsed, setCollapsed] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 900 : false
  );

  if (!session) return null;
  const flask = session.flask;

  const isStepDone = (step) => {
    if (!step.required_chemical) return flask.current_volume_ml > 0;
    if (step.required_chemical === session.burette_chemical_id && session.burette_remaining_ml > 0 && step.step_no === 1) {
      return true;
    }
    const vol = flask.volumes_ml?.[step.required_chemical] || 0;
    return vol >= step.min_volume_ml;
  };

  const isExp01 =
    mode === "syllabus" &&
    Boolean(
      experiment?.id === "exp_01_edta_hardness" ||
        experiment?.id?.startsWith("exp_01") ||
        experiment?.code?.replace(/\s+/g, "").toUpperCase() === "EXP-01"
    );
  const isExp02 =
    mode === "syllabus" &&
    Boolean(
      experiment?.id?.startsWith("exp_02") ||
        experiment?.id?.includes("alkalinity") ||
        experiment?.code?.replace(/\s+/g, "").toUpperCase() === "EXP-02"
    );
  const isEdtaTwoPart = isExp01;
  const isPhAceticExp = mode === "syllabus" && experiment?.id === "exp_03_acetic_ph";
  const isCondHclExp = mode === "syllabus" && experiment?.id === "exp_04_conductometry";
  const isExp04StepDone = (stepNo) => {
  const obs = (observations || []).filter(
    (o) => o && typeof o === "object" && typeof o.vol === "number"
  );
  const hasZeroLog = obs.some((o) => Math.abs(o.vol) < 0.05);
  const hasTitrationLogs = obs.some((o) => o.vol >= 3.0);
  const eqDetected = Boolean(computeCondEquivalence(obs));

  if (stepNo === 1) return Boolean(condMeterState?.washed);
  if (stepNo === 2) return Boolean(condMeterState?.calibrated);
  if (stepNo === 3) return Boolean(session?.burette_chemical_id);
  if (stepNo === 4) return (session?.flask?.volumes_ml?.hcl_unk || 0) >= 25;
  if (stepNo === 5) return Boolean(condMeterState?.dipped);
  if (stepNo === 6) return hasZeroLog;
  if (stepNo === 7) return hasTitrationLogs && eqDetected;
  if (stepNo === 8) return eqDetected;
  if (stepNo === 9) return eqDetected; // ticks once ready to view report
  return false;
};
  const isExp05 = mode === "syllabus" && experiment?.id === "exp_05_kmno4_beers_law";
  const calib = computeBeerCalibration(exp05State?.beerLogs || []);
const unknownPoint =
  calib && calib.estUnknownConc != null && calib.unkAbs != null
    ? { x: calib.estUnknownConc, y: calib.unkAbs, label: `Unknown (${calib.estUnknownConc.toFixed(4)} M)` }
    : null;
  const isPotFeExp = mode === "syllabus" && experiment?.id === "exp_06_potentiometry_fe2";
  const isChlorideTwoPart =
    mode === "syllabus" &&
    (experiment?.id === "exp_07_chloride_mohr" || experiment?.id?.startsWith("exp_07"));
  const isExp08 = mode === "syllabus" && Boolean(experiment?.id?.startsWith("exp_08"));
  const isExp09 = mode === "syllabus" && Boolean(experiment?.id?.startsWith("exp_09"));
  const isExp10 = mode === "syllabus" && Boolean(experiment?.id?.startsWith("exp_10") || experiment?.code === "EXP-10");
  const isExp11A =
    mode === "syllabus" &&
    Boolean(
      experiment?.id?.startsWith("exp_11a") ||
        experiment?.id?.includes("polyaniline") ||
        experiment?.id?.includes("pani") ||
        experiment?.code?.replace(/\s+/g, "").toUpperCase() === "EXP-11A"
    );
  const isExp11B =
    mode === "syllabus" &&
    Boolean(
      experiment?.id?.startsWith("exp_11b") ||
        experiment?.id?.includes("composite") ||
        experiment?.id?.includes("fiber") ||
        experiment?.code?.replace(/\s+/g, "").toUpperCase() === "EXP-11B"
    );

  const currentPart = session.part || 1;
  const buretteFilledEdta = session.burette_chemical_id === "edta_std" && session.burette_remaining_ml > 0;
  const reachedSkyBlue = flask.liquid_rgba?.includes("14, 165, 233");

  // EXP-01 helpers
  const exp01Part1Trials = isExp01 ? extractExp01Trials(observations, 1) : [];
  const exp01Part2Trials = isExp01 ? extractExp01Trials(observations, 2) : [];
  const exp01CurrentTrials = currentPart === 1 ? exp01Part1Trials : exp01Part2Trials;
  const exp01Cbr1 = computeExp01Cbr(exp01Part1Trials);
  const exp01Cbr2 = computeExp01Cbr(exp01Part2Trials);
  const exp01CurrentCbr = currentPart === 1 ? exp01Cbr1 : exp01Cbr2;

  // EXP-02 helpers (3 separate parts: Sample 1 P=M, Sample 2 P=0, Sample 3 P>1/2M)
  const exp02ByPart = isExp02 ? extractExp02ByPart(observations) : {};
  const exp02CurrentRow = exp02ByPart[currentPart] || { v1: null, v2: null };
  const buretteFilledHcl =
    (session.burette_chemical_id === "hcl_n50" || session.burette_chemical_id === "hcl_std") &&
    session.burette_remaining_ml >= 49.99;
  const hasAlkalineWater =
    (flask.volumes_ml?.alkaline_water || 0) >= 100.0 ||
    (flask.volumes_ml?.water_sample || 0) >= 100.0;
  const hasPhenolphthalein = (flask.volumes_ml?.phenolphthalein || 0) >= 0.1;
  const hasMethylOrange = (flask.volumes_ml?.methyl_orange || 0) >= 0.1;

  // Strict chronological step completion for the active EXP-02 part
  const step1Hcl =
    buretteFilledHcl ||
    hasAlkalineWater ||
    hasPhenolphthalein ||
    exp02CurrentRow.v1 !== null ||
    exp02CurrentRow.v2 !== null;
  const step2Sample = step1Hcl && (hasAlkalineWater || exp02CurrentRow.v1 !== null || exp02CurrentRow.v2 !== null);
  const step3Ph = step2Sample && (hasPhenolphthalein || exp02CurrentRow.v1 !== null || exp02CurrentRow.v2 !== null);
  const step4PEndpoint = step3Ph && exp02CurrentRow.v1 !== null;
  const step5MeO = step4PEndpoint && (hasMethylOrange || exp02CurrentRow.v2 !== null);
  const step6MEndpoint = step5MeO && exp02CurrentRow.v2 !== null;

  const exp02SampleMeta = {
    1: { tab: "Part I: P = M", heading: "PART I: WATER SAMPLE 1 (P = M)", short: "Sample 1 (P = M)" },
    2: { tab: "Part II: P = 0", heading: "PART II: WATER SAMPLE 2 (P = 0)", short: "Sample 2 (P = 0)" },
    3: { tab: "Part III: P > ½M", heading: "PART III: WATER SAMPLE 3 (P > ½M)", short: "Sample 3 (P > ½M)" },
  };

  const exp02CurrP = exp02CurrentRow.v1 != null ? (Number(exp02CurrentRow.v1) * 0.02 * 50000) / 100 : null;
  const exp02CurrM = exp02CurrentRow.v2 != null ? (Number(exp02CurrentRow.v2) * 0.02 * 50000) / 100 : null;

  const buretteFilledAgno3 =
    Boolean(session.burette_chemical_id?.toLowerCase().includes("agno3")) &&
    session.burette_remaining_ml > 0;
  const hasWaterSampleExp07 = Object.entries(flask.volumes_ml || {}).some(
    ([k, v]) => (k.includes("water_sample") || k.includes("chloride") || k.includes("sample")) && v >= 50.0
  );
  const hasDistilledWaterExp07 = (flask.volumes_ml?.distilled_water || 0) >= 50.0;
  const hasChromateInd = Object.entries(flask.volumes_ml || {}).some(
    ([k, v]) => (k.includes("chromate") || k.includes("k2cro4")) && v >= 0.1
  );
  const loggedCurrentChloridePart = observations.some(
    (o) => typeof o === "object" && o.part === currentPart
  );
  const isReddishBrownRgba = (rgbaStr) => {
    const m = String(rgbaStr || "").match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (!m) return false;
    const [, r, g, b] = m.map(Number);
    return r >= 140 && r > g + 35 && r > b + 45;
  };
  const hasEndpointText = [
    ...(flask.warnings || []),
    ...(flask.reaction_log || []),
  ].some((msg) => /ag2cro4|reddish-brown|brick-red|endpoint/i.test(String(msg)));

  const reachedReddishBrown =
    loggedCurrentChloridePart ||
    hasEndpointText ||
    isReddishBrownRgba(flask.liquid_rgba) ||
    isReddishBrownRgba(flask.precipitate_rgba);

  const phEqInfo = isPhAceticExp ? computePhEquivalence(observations) : null;
  const condEqInfo = isCondHclExp ? computeCondEquivalence(observations) : null;
  const potEqInfo = isPotFeExp ? computePotentiometryEquivalence(observations) : null;
  const exp05PreparedCount = exp05State ? exp05State.beakers.filter(isBeakerPrepared).length : 0;
  const exp05Calib = exp05State ? computeBeerCalibration(exp05State.beerLogs) : null;

  // EXP-08 helpers
  const exp08PartKey = exp08State?.part || "A";
  const exp08Part = isExp08 ? exp08State?.parts?.[exp08PartKey] || null : null;
  const exp08Logged = exp08Part?.logged || { w1: null, w2: null, w3: null };
  const exp08Prefix = exp08PartKey === "A" ? "W" : exp08PartKey === "B" ? "X" : "Y";
  const exp08WeightsDone = [exp08Logged.w1, exp08Logged.w2, exp08Logged.w3].filter(
    (v) => v !== null && v !== undefined
  ).length;
  const exp08SampleWt = exp08Logged.w1 != null && exp08Logged.w2 != null ? exp08Logged.w2 - exp08Logged.w1 : null;
  const exp08DiffWt =
    exp08PartKey === "C"
      ? exp08Logged.w3 != null && exp08Logged.w1 != null ? exp08Logged.w3 - exp08Logged.w1 : null
      : exp08Logged.w2 != null && exp08Logged.w3 != null ? exp08Logged.w2 - exp08Logged.w3 : null;
  const fmtG = (v, d = 3) => (v !== null && v !== undefined ? `${Number(v).toFixed(d)} g` : "—");

  // EXP-09 helpers
  const exp09Res = isExp09 && exp09State ? computeExp09Results(exp09State) : null;
  const exp09Flowing = Boolean(
    isExp09 &&
      exp09State?.electrolyteFilled &&
      exp09State?.powerOn &&
      exp09State?.keyClosed &&
      exp09State?.cathodeLocation === "voltameter" &&
      !exp09State?.completed
  );

  const activeSteps = isEdtaTwoPart
    ? currentPart === 1
      ? [
          { step_no: 1, instruction: "Fill burette with Na₂EDTA solution up to the 0 mL mark.", done: buretteFilledEdta },
          { step_no: 2, instruction: "Pipette 10.0 mL 0.01 M ZnSO₄ into conical flask.", done: (flask.volumes_ml?.znso4_std || 0) >= 10.0 },
          { step_no: 3, instruction: "Add 5.0 mL Buffer solution (pH 10).", done: (flask.volumes_ml?.nh4_buffer || 0) >= 5.0 },
          { step_no: 4, instruction: "Add 3 drops of Eriochrome Black T (wine-red).", done: (flask.volumes_ml?.ebt || 0) >= 0.15 },
          { step_no: 5, instruction: "Titrate with EDTA until wine-red changes to sky-blue & log CBR.", done: reachedSkyBlue },
        ]
      : [
          { step_no: 1, instruction: "Ensure Na₂EDTA solution is filled in burette up to 0 mL.", done: buretteFilledEdta },
          { step_no: 2, instruction: "Pipette 10.0 mL Hard Water sample into conical flask.", done: (flask.volumes_ml?.hard_water || 0) >= 10.0 },
          { step_no: 3, instruction: "Add 5.0 mL Buffer solution (pH 10).", done: (flask.volumes_ml?.nh4_buffer || 0) >= 5.0 },
          { step_no: 4, instruction: "Add 3 drops of Eriochrome Black T (wine-red).", done: (flask.volumes_ml?.ebt || 0) >= 0.15 },
          { step_no: 5, instruction: "Titrate with EDTA until wine-red changes to sky-blue & log CBR.", done: reachedSkyBlue },
        ]
    : isExp02
    ? [
        { step_no: 1, instruction: "Rinse and fill the burette with standard N/50 (0.02 N) HCl up to 0 mL.", done: step1Hcl },
        { step_no: 2, instruction: `Measure 100 mL of Water Sample ${currentPart} into the conical flask.`, done: step2Sample },
        { step_no: 3, instruction: "Add 3 drops of Phenolphthalein indicator (turns pink if P > 0).", done: step3Ph },
        { step_no: 4, instruction: "Titrate against N/50 HCl until pink turns colorless. Record V₁ (P end point).", done: step4PEndpoint },
        { step_no: 5, instruction: "After P end point, add 3 drops of Methyl Orange indicator (turns yellow).", done: step5MeO },
        { step_no: 6, instruction: "Continue titrating until yellow turns orange-red. Record total reading V₂ (M end point).", done: step6MEndpoint },
      ]
    : isChlorideTwoPart
    ? currentPart === 1
      ? [
          { step_no: 1, instruction: "Fill burette with 0.02 N AgNO₃ (0 mL).", done: buretteFilledAgno3 },
          { step_no: 2, instruction: "Add 50 mL water sample to conical flask.", done: hasWaterSampleExp07 },
          { step_no: 3, instruction: "Add 5 drops K₂CrO₄ indicator (yellow).", done: hasChromateInd },
          { step_no: 4, instruction: "Titrate to reddish-brown Ag₂CrO₄ ppt & log X.", done: reachedReddishBrown },
        ]
      : [
          { step_no: 1, instruction: "Ensure 0.02 N AgNO₃ is in burette (0 mL).", done: buretteFilledAgno3 },
          { step_no: 2, instruction: "Add 50 mL distilled water to clean flask.", done: hasDistilledWaterExp07 },
          { step_no: 3, instruction: "Add 5 drops K₂CrO₄ indicator (yellow).", done: hasChromateInd },
          { step_no: 4, instruction: "Titrate to reddish-brown Ag₂CrO₄ ppt & log Y.", done: reachedReddishBrown },
        ]
    : isExp08 && exp08Part
    ? exp08PartKey === "A"
      ? [
          { step_no: 1, instruction: "Place empty silica crucible on balance & log W₁.", done: exp08Logged.w1 !== null },
          { step_no: 2, instruction: "Add 1.0 g powdered coal sample & log W₂ on balance.", done: exp08Logged.w2 !== null },
          { step_no: 3, instruction: "Heat in Electric Oven at 100–110°C for 1 hour.", done: Boolean(exp08Part.heated) },
          { step_no: 4, instruction: "Cool crucible in Desiccator to room temperature (25°C).", done: Boolean(exp08Part.cooled) },
          { step_no: 5, instruction: "Weigh cooled crucible on balance & log W₃.", done: exp08Logged.w3 !== null },
        ]
      : exp08PartKey === "B"
      ? [
          { step_no: 1, instruction: "Place empty silica crucible on balance & log X₁.", done: exp08Logged.w1 !== null },
          { step_no: 2, instruction: "Add 1.0 g powdered coal (lid closed) & log X₂.", done: exp08Logged.w2 !== null },
          { step_no: 3, instruction: "Heat covered crucible in Muffle Furnace at 950 ± 20°C for 7 min.", done: Boolean(exp08Part.heated) },
          { step_no: 4, instruction: "Cool crucible in Desiccator to room temperature (25°C).", done: Boolean(exp08Part.cooled) },
          { step_no: 5, instruction: "Weigh cooled crucible on balance & log X₃.", done: exp08Logged.w3 !== null },
        ]
      : [
          { step_no: 1, instruction: "Place empty silica crucible on balance & log Y₁.", done: exp08Logged.w1 !== null },
          { step_no: 2, instruction: "Add 1.0 g residual coal (open crucible) & log Y₂.", done: exp08Logged.w2 !== null },
          { step_no: 3, instruction: "Ignite openly in Muffle Furnace at 700–800°C for 30 min.", done: Boolean(exp08Part.heated) },
          { step_no: 4, instruction: "Cool crucible in Desiccator to room temperature (25°C).", done: Boolean(exp08Part.cooled) },
          { step_no: 5, instruction: "Weigh cooled crucible & ash on balance, then log Y₃.", done: exp08Logged.w3 !== null },
        ]
    : isExp09 && exp09State
    ? [
        {
          step_no: 1,
          instruction: "Pour acidified 10% CuSO₄ electrolyte into the empty Copper Voltameter.",
          done: Boolean(exp09State.electrolyteFilled),
        },
        {
          step_no: 2,
          instruction: "Weigh clean, dry Copper Cathode on the Digital Balance & log W₁.",
          done: exp09State.logged.w1 !== null,
        },
        {
          step_no: 3,
          instruction: "Place Copper Cathode into the Copper Voltameter.",
          done: exp09State.cathodeLocation === "voltameter" || Boolean(exp09State.completed),
        },
        {
          step_no: 4,
          instruction: "Set DC Power Supply (0.5–1.5 A) and switch Mains Power ON.",
          done: Boolean(exp09State.powerOn) || Boolean(exp09State.completed),
        },
        {
          step_no: 5,
          instruction: "Insert the Brass Plug Key to close the circuit and start electrolysis.",
          done: (Boolean(exp09State.powerOn) && Boolean(exp09State.keyClosed)) || Boolean(exp09State.completed),
        },
        {
          step_no: 6,
          instruction: "Pass current for 15 minutes (900 s) and observe Cu²⁺ deposition.",
          done: Boolean(exp09State.completed),
        },
        {
          step_no: 7,
          instruction: "Move plated Copper Cathode to the Balance & log W₂ to compute Z.",
          done: exp09State.logged.w2 !== null,
        },
      ]
    : isExp10 && exp10State
    ? [
        { step_no: 1, instruction: "Wrap 100 mL beaker with paper/cloth for thermal insulation.", done: Boolean(exp10State.beakerWrapped) },
        { step_no: 2, instruction: "Add 5.0 mL Phenol from Stockroom into the 100 mL beaker.", done: Boolean(exp10State.added?.phenol) },
        { step_no: 3, instruction: "Add 5.0 mL Glacial Acetic Acid from Stockroom.", done: Boolean(exp10State.added?.acetic) },
        { step_no: 4, instruction: "Add 2.5 mL of 40% Formaldehyde from Stockroom.", done: Boolean(exp10State.added?.formaldehyde) },
        { step_no: 5, instruction: "Add 2.0 mL Conc. HCl slowly down the wall with continuous stirring.", done: Boolean(exp10State.added?.hcl) },
        { step_no: 6, instruction: "Complete 5-min exothermic condensation until pink Bakelite forms.", done: Boolean(exp10State.completed) },
        { step_no: 7, instruction: "Inspect thermoset properties & log Pink Bakelite Resin result.", done: Boolean(exp10State.loggedResult) },
      ]
    : isExp11A && exp11aState
    ? [
        { step_no: 1, instruction: "Add 50 mL of 1 M HCl from Stockroom into the beaker.", done: Boolean(exp11aState.added?.hcl) },
        { step_no: 2, instruction: "Add 1.0 mL Aniline to form the acidic aniline solution.", done: Boolean(exp11aState.added?.aniline) },
        { step_no: 3, instruction: "Cool the reaction beaker in an Ice Bath at 0–5°C.", done: Boolean(exp11aState.iceBathActive) },
        { step_no: 4, instruction: "Add APS oxidizer (2.5 g / 50 mL) slowly dropwise with stirring.", done: Boolean(exp11aState.added?.aps) },
        { step_no: 5, instruction: "Stir 2–4 hrs at 0–5°C until dark green PANI precipitate forms.", done: Boolean(exp11aState.polymerized) },
        { step_no: 6, instruction: "Filter the dark green polymer using filter paper.", done: Boolean(exp11aState.filtered) },
        { step_no: 7, instruction: "Wash thoroughly with distilled water & ethanol.", done: Boolean(exp11aState.washed) },
        { step_no: 8, instruction: "Dry PANI powder in oven (60–80°C) & log final result.", done: Boolean(exp11aState.dried && exp11aState.loggedResult) },
      ]
    : isExp11B && exp11bState
    ? [
        { step_no: 1, instruction: "Cut natural fibers (5–8 cm), wash & dry at 60°C.", done: Boolean(exp11bState.fiberPrepared) },
        { step_no: 2, instruction: "Measure & mix Epoxy Resin + Hardener (10:1) for 2–3 min.", done: Boolean(exp11bState.resinMixed) },
        { step_no: 3, instruction: "Clean silicone mold & apply thin layer of Mold Release Wax.", done: Boolean(exp11bState.added?.wax) },
        { step_no: 4, instruction: "Perform hand lay-up (resin → fibers → resin) & roll out air bubbles.", done: Boolean(exp11bState.rolled) },
        { step_no: 5, instruction: "Cure composite laminate in oven at 60°C for 1–2 hours.", done: Boolean(exp11bState.cured) },
        { step_no: 6, instruction: "Demold, trim edges, inspect properties & log final result.", done: Boolean(exp11bState.demolded && exp11bState.loggedResult) },
      ]
: isPhAceticExp
  ? [
      {
        step_no: 1,
        instruction: "Calibrate the pH meter with known pH buffer.",
        done: Boolean(phMeterState?.calibrated),
      },
      {
        step_no: 2,
        instruction: "Wash the glass electrode with distilled water.",
        done: Boolean(phMeterState?.washed),
      },
      {
        step_no: 3,
        instruction: "Fill the burette with standard 0.1 N NaOH solution.",
        done: Boolean(session?.burette_chemical_id),
      },
      {
        step_no: 4,
        instruction: "Take 30.0 mL of unknown Acetic Acid in the beaker.",
        done:
          (session?.flask?.volumes_ml?.acetic_acid ||
            session?.flask?.volumes_ml?.acetic_acid_unk ||
            0) >= 30,
      },
      {
        step_no: 5,
        instruction: "Dip the glass electrode probe into the Acetic Acid solution.",
        done: Boolean(phMeterState?.dipped),
      },
      {
        step_no: 6,
        instruction: "Log the initial pH reading at 0.00 mL.",
        done: (observations || []).some(
          (o) => o && typeof o === "object" && typeof o.vol === "number" && Math.abs(o.vol) < 0.05
        ),
      },
      {
        step_no: 7,
        instruction: "Add +3.0 mL NaOH steps, swirl, and log pH after each addition.",
        done:
          (observations || []).some((o) => o && typeof o === "object" && Number(o.vol) >= 3.0) &&
          Boolean(computePhEquivalence(observations)),
      },
      {
        step_no: 8,
        instruction: "Continue past the sharp pH jump until readings stabilize to detect Veq.",
        done: Boolean(computePhEquivalence(observations)),
      },
      {
        step_no: 9,
        instruction: "Open the Lab Report to view the curve, pKa, and Ka.",
        done: Boolean(computePhEquivalence(observations)),
      },
    ]
: isCondHclExp
  ? [
      {
        step_no: 1,
        instruction: "Wash the conductivity cell with distilled water.",
        done: Boolean(condMeterState?.washed),
      },
      {
        step_no: 2,
        instruction: "Calibrate the conductivity meter.",
        done: Boolean(condMeterState?.calibrated),
      },
      {
        step_no: 3,
        instruction: "Fill the burette with standard 0.1 N NaOH solution.",
        done: Boolean(session?.burette_chemical_id),
      },
      {
        step_no: 4,
        instruction: "Take 25.0 mL of unknown HCl in the 100 mL beaker.",
        done: (session?.flask?.volumes_ml?.hcl_unk || 0) >= 25,
      },
      {
        step_no: 5,
        instruction: "Dip the conductivity cell into the HCl solution.",
        done: Boolean(condMeterState?.dipped),
      },
      {
        step_no: 6,
        instruction: "Log the initial conductance reading at 0.00 mL.",
        done: (observations || []).some(
          (o) => o && typeof o === "object" && typeof o.vol === "number" && Math.abs(o.vol) < 0.05
        ),
      },
      {
        step_no: 7,
        instruction: "Add +3.0 mL NaOH steps, swirl, and log conductance after each addition.",
        done:
          (observations || []).some((o) => o && typeof o === "object" && Number(o.vol) >= 3.0) &&
          Boolean(computeCondEquivalence(observations)),
      },
      {
        step_no: 8,
        instruction: "Continue past the V-minimum until conductance rises steadily to detect Veq.",
        done: Boolean(computeCondEquivalence(observations)),
      },
      {
        step_no: 9,
        instruction: "Open the Lab Report to view the graph and calculated HCl strength.",
        done: Boolean(computeCondEquivalence(observations)),
      },
    ]
: isExp05 && exp05State
  ? exp05State.part === "A"
    ? [
        {
          step_no: 1,
          instruction: "Fill Burette 1 with 0.01 M KMnO4 stock solution.",
          done: Boolean(exp05State.kmno4BuretteFilled),
        },
        {
          step_no: 2,
          instruction: "Fill Burette 2 with Distilled Water.",
          done: Boolean(exp05State.waterBuretteFilled),
        },
        ...[0, 1, 2, 3, 4].map((idx) => {
          const b = exp05State.beakers?.[idx];
          const done = Boolean(b && isBeakerPrepared(b));
          return {
            step_no: idx + 3,
            instruction: `Prepare Flask ${idx + 1} (${(idx + 1) * 2} mL KMnO4 + ${8 - idx * 2} mL H2O = ${((idx + 1) * 0.002).toFixed(3)} M).`,
            done,
          };
        }),
      ]
    : exp05State.part === "B"
    ? [
        {
          step_no: 1,
          instruction: "Switch ON the colorimeter & allow warm-up.",
          done: Boolean(exp05State.powerOn),
        },
        {
          step_no: 2,
          instruction: "Set 0% T baseline using the Shutter knob.",
          done: Boolean(exp05State.powerOn),
        },
        {
          step_no: 3,
          instruction: "Insert Blank (H2O) cuvette & press SET 100% T.",
          done: Object.values(exp05State.zeroedWavelengths || {}).some(Boolean),
        },
        {
          step_no: 4,
          instruction: "Insert 0.006 M cuvette & log A across 400–700 nm.",
          done: (exp05State.lambdaLogs?.length || 0) >= 8,
        },
        {
          step_no: 5,
          instruction: "Identify the filter with peak absorbance (λmax).",
          done: (exp05State.lambdaLogs?.length || 0) >= 4,
        },
      ]
    : [
        {
          step_no: 1,
          instruction: "Lock filter to λmax (530 nm) & re-zero 100% T with Blank.",
          done: Boolean(exp05State.zeroedWavelengths?.[530]),
        },
        {
          step_no: 2,
          instruction: "Log A and %T for Flasks 1–5.",
          done: (exp05State.beerLogs || []).filter((r) => !r.isUnknown).length >= 5,
        },
        {
          step_no: 3,
          instruction: "Fill & measure A and %T for Unknown sample (Flask 6).",
          done: (exp05State.beerLogs || []).some((r) => r.isUnknown),
        },
        {
          step_no: 4,
          instruction: "Open Lab Report to verify Beer's Law & unknown concentration.",
          done: (exp05State.beerLogs || []).some((r) => r.isUnknown),
        },
      ]
  : isPotFeExp
  ? (() => {
      const vols = flask.volumes_ml || {};
      const hasFe2 = (vols.fe2_sample || 0) >= 25;
      const hasH2so4 = (vols.h2so4_dil || 0) >= 10;
      const buretteFilled =
        Boolean(session?.burette_chemical_id) && session.burette_remaining_ml > 0;
      const loggedPts = (observations || []).filter(
        (o) => o && typeof o === "object" && o.emf != null
      );
      const hasZeroLog = loggedPts.some((o) => Math.abs(Number(o.vol)) < 0.05);
      const hasTitrationLogs = loggedPts.some((o) => Number(o.vol) >= 0.5);
      const hasEq = Boolean(potEqInfo?.vEq);

      return [
        {
          step_no: 1,
          instruction: "Calibrate the potentiometer.",
          done: Boolean(potMeterState?.calibrated),
        },
        {
          step_no: 2,
          instruction: "Connect Calomel electrode to (−) black and Pt electrode to (+) red terminal.",
          done: Boolean(potMeterState?.connected),
        },
        {
          step_no: 3,
          instruction: "Add 25 mL unknown Fe²⁺ solution and 10 mL 2N H₂SO₄ to a 250 mL beaker.",
          done: hasFe2 && hasH2so4,
        },
        {
          step_no: 4,
          instruction: "Dip both electrodes in the solution and log the initial EMF (0.00 mL).",
          done: Boolean(potMeterState?.dipped) && hasZeroLog,
        },
        {
          step_no: 5,
          instruction: "Fill the burette with standard 0.1 N K₂Cr₂O₇ solution.",
          done: buretteFilled,
        },
        {
          step_no: 6,
          instruction: "Add 0.5 mL K₂Cr₂O₇, swirl, and log E (mV) after each addition.",
          done: hasTitrationLogs && hasEq,
        },
        {
          step_no: 7,
          instruction: "Continue until after the sharp jump in EMF levels off.",
          done: hasEq,
        },
        {
          step_no: 8,
          instruction: "Plot E vs. V and ΔE/ΔV vs. V to find the equivalence point.",
          done: hasEq && loggedPts.length >= 2,
        },
      ];
    })()
  : (experiment?.steps || []).map((st) => ({ ...st, done: isStepDone(st) }));

  const calcMedta = exp01Cbr1 && exp01Cbr1 > 0 ? (10 * 0.01) / exp01Cbr1 : null;
  const calcHardness = calcMedta && exp01Cbr2 ? (exp01Cbr2 * calcMedta * 100 * 1000) / 10 : null;

  const phDisplay =
    flask.current_volume_ml <= 0 || flask.ph === null || flask.ph === undefined || (isPhAceticExp && !phMeterState.dipped)
      ? "-"
      : Number(flask.ph).toFixed(2);
  const condDisplay =
    isCondHclExp && (!condMeterState.dipped || flask.current_volume_ml <= 0) ? "-" : `${flask.conductance_ms.toFixed(1)} mS`;
  const emfDisplay =
    isPotFeExp && (!potMeterState.connected || !potMeterState.dipped || flask.current_volume_ml <= 0) ? "-" : `${flask.emf_mv.toFixed(0)} mV`;

  const thirdMetric = isPotFeExp
    ? { label: "EMF", val: emfDisplay }
    : isExp05 && exp05State
    ? { label: "Filter", val: `${exp05State.wavelength} nm` }
    : { label: "Cond", val: condDisplay };
  const fourthMetric = isExp05
    ? { label: "Beakers", val: `${exp05PreparedCount}/5` }
    : { label: "Vol", val: `${flask.current_volume_ml.toFixed(1)} mL` };

  const pillMetrics =
    isExp08 && exp08Part
      ? [
          { label: "Part", val: `Part ${exp08PartKey}` },
          { label: "Temp", val: exp08Part.hot ? (exp08PartKey === "A" ? "105°C" : exp08PartKey === "B" ? "950°C" : "750°C") : "25°C" },
          { label: "Mass", val: `${exp08Part.currentMass.toFixed(3)}g` },
          { label: "Logged", val: `${exp08WeightsDone}/3` },
        ]
      : isExp09 && exp09State
      ? [
          { label: "Supply", val: exp09State.powerOn ? `${exp09State.voltageV.toFixed(1)}V` : "OFF" },
          { label: "Current", val: `${(exp09Flowing ? exp09State.selectedCurrentA : 0).toFixed(2)}A` },
          { label: "Time", val: `${Math.round(exp09State.elapsedSimSec)}s` },
          { label: "Gain", val: `+${exp09State.depositedG.toFixed(3)}g` },
        ]
      : isExp10 && exp10State
      ? [
          { label: "Temp", val: `${exp10State.temperatureC.toFixed(0)}°C` },
          { label: "Vol", val: `${exp10State.totalVolMl.toFixed(1)}mL` },
          { label: "Time", val: `${Math.round(exp10State.elapsedSimSec)}s` },
          { label: "State", val: exp10State.completed ? "Resin" : exp10State.stirring ? "Gel" : "Liquid" },
        ]
      : isExp11A && exp11aState
      ? [
          { label: "Temp", val: exp11aState.stage === "workup" ? `${exp11aState.ovenTempC.toFixed(0)}°C` : `${exp11aState.temperatureC.toFixed(1)}°C` },
          { label: "Vol", val: `${exp11aState.totalVolMl.toFixed(0)}mL` },
          { label: "Stir", val: `${(exp11aState.elapsedSimMin / 60).toFixed(1)}h` },
          { label: "Form", val: exp11aState.dried ? "Powder" : exp11aState.polymerized ? "PANI" : "Soln" },
        ]
      : isExp11B && exp11bState
      ? [
          { label: "Fiber", val: exp11bState.fiberType === "banana" ? "Banana" : "Coir" },
          { label: "Mix", val: `${exp11bState.cupMassG.toFixed(0)}g` },
          { label: "Oven", val: `${exp11bState.ovenTempC.toFixed(0)}°C` },
          { label: "State", val: exp11bState.demolded ? "Cured" : exp11bState.rolled ? "Wet" : "Prep" },
        ]
      : [
          { label: "pH", val: phDisplay },
          { label: "Temp", val: `${flask.temperature_c}°C` },
          thirdMetric,
          fourthMetric,
        ];

  const resolvedManifest = resolveExperimentManuals(experiment);
  const manualList =
    resolvedManifest.length > 0
      ? resolvedManifest
      : EXPERIMENT_MANUAL_MANIFEST[experiment?.id] ?? experiment?.manual_photos ?? [];

  if (collapsed) {
    return (
      <button
        onClick={() => setCollapsed(false)}
        className="apple-glass-pill"
        style={{
          position: "fixed",
          right: "10px",
          top: typeof window !== "undefined" && window.innerWidth < 900 ? "104px" : "66px",
          zIndex: 40,
          padding: "8px 13px",
          display: "flex",
          alignItems: "center",
          gap: "7px",
          cursor: "pointer",
          color: "var(--text-primary)",
          fontWeight: 700,
          fontSize: "11.5px",
        }}
      >
        <ChevronLeft size={13} />
        <span>{mode === "syllabus" ? "Procedure & Log" : "Live Sensors"}</span>
      </button>
    );
  }

  return (
    <aside className="apple-glass valence-drawer-right">
      {/* Pinned Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "8px", flexShrink: 0 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: "12px", fontWeight: 800, color: "var(--accent)" }}>
            {mode === "syllabus" ? `${experiment?.code} • Procedure` : "Live Reaction Telemetry"}
          </div>
          <div
            style={{
              fontSize: "11px",
              color: "var(--text-secondary)",
              marginTop: "2px",
              lineHeight: 1.3,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {mode === "syllabus" ? experiment?.title : "Unconstrained Chemical Sandbox"}
          </div>
        </div>
        <button
          onClick={() => setCollapsed(true)}
          style={{
            border: "none",
            background: "var(--pill-bg)",
            color: "var(--text-primary)",
            width: "26px",
            height: "26px",
            borderRadius: "50%",
            display: "grid",
            placeItems: "center",
            cursor: "pointer",
            flexShrink: 0,
          }}
        >
          <ChevronRight size={14} />
        </button>
      </div>

      {/* Pinned Telemetry Pills */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "5px", flexShrink: 0 }}>
        {pillMetrics.map((m) => (
          <div
            key={m.label}
            style={{
              background: "var(--pill-bg)",
              borderRadius: "10px",
              padding: "5px 3px",
              textAlign: "center",
              border: "1px solid var(--glass-border)",
              minWidth: 0,
            }}
          >
            <div style={{ fontSize: "9px", color: "var(--text-muted)", fontWeight: 700 }}>{m.label}</div>
            <div className="tabular-nums" style={{ fontSize: "10px", fontWeight: 800, marginTop: "1px", whiteSpace: "nowrap" }}>
              {m.val}
            </div>
          </div>
        ))}
      </div>

      {mode === "syllabus" ? (
        <>
          <div style={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", gap: "8px", paddingRight: "2px" }}>
            {isEdtaTwoPart && (
              <div style={{ display: "flex", background: "var(--pill-bg)", borderRadius: "10px", padding: "3px", gap: "4px", flexShrink: 0 }}>
                {[{ p: 1, label: "Part I: Std (ZnSO4)" }, { p: 2, label: "Part II: Hard Water" }].map((tabItem) => (
                  <button
                    key={tabItem.p}
                    onClick={() => onSwitchPart?.(tabItem.p)}
                    style={{
                      flex: 1, border: "none", cursor: "pointer", padding: "5px 4px", borderRadius: "7px",
                      fontSize: "10px", fontWeight: 700, whiteSpace: "nowrap",
                      background: currentPart === tabItem.p ? "var(--accent)" : "transparent",
                      color: currentPart === tabItem.p ? "#0f172a" : "var(--text-secondary)",
                    }}
                  >
                    {tabItem.label}
                  </button>
                ))}
              </div>
            )}

            {isExp02 && (
              <div style={{ display: "flex", background: "var(--pill-bg)", borderRadius: "10px", padding: "3px", gap: "3px", flexShrink: 0 }}>
                {[
                  { p: 1, label: "Part I: P=M" },
                  { p: 2, label: "Part II: P=0" },
                  { p: 3, label: "Part III: P>½M" },
                ].map((tabItem) => {
                  const done = exp02ByPart[tabItem.p]?.v2 != null;
                  return (
                    <button
                      key={tabItem.p}
                      onClick={() => onSwitchPart?.(tabItem.p)}
                      style={{
                        flex: 1,
                        border: "none",
                        cursor: "pointer",
                        padding: "5px 3px",
                        borderRadius: "7px",
                        fontSize: "9.5px",
                        fontWeight: 700,
                        whiteSpace: "nowrap",
                        background: currentPart === tabItem.p ? "var(--accent)" : "transparent",
                        color:
                          currentPart === tabItem.p
                            ? "#0f172a"
                            : done
                            ? "#4ade80"
                            : "var(--text-secondary)",
                      }}
                    >
                      {done && currentPart !== tabItem.p ? "✓ " : ""}
                      {tabItem.label}
                    </button>
                  );
                })}
              </div>
            )}

            {isChlorideTwoPart && (
              <div style={{ display: "flex", background: "var(--pill-bg)", borderRadius: "10px", padding: "3px", gap: "4px", flexShrink: 0 }}>
                {[{ p: 1, label: "Part I: Back (X)" }, { p: 2, label: "Part II: Blank (Y)" }].map((tabItem) => (
                  <button
                    key={tabItem.p}
                    onClick={() => onSwitchPart?.(tabItem.p)}
                    style={{
                      flex: 1, border: "none", cursor: "pointer", padding: "5px 4px", borderRadius: "7px",
                      fontSize: "10px", fontWeight: 700, whiteSpace: "nowrap",
                      background: currentPart === tabItem.p ? "var(--accent)" : "transparent",
                      color: currentPart === tabItem.p ? "#0f172a" : "var(--text-secondary)",
                    }}
                  >
                    {tabItem.label}
                  </button>
                ))}
              </div>
            )}

            {isExp05 && exp05State && (
              <div style={{ display: "flex", background: "var(--pill-bg)", borderRadius: "10px", padding: "3px", gap: "3px", flexShrink: 0 }}>
                {[{ id: "A", label: "Part A: Dilute" }, { id: "B", label: "Part B: λmax" }, { id: "C", label: "Part C: Beer's" }].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => onChangeExp05State?.((p) => ({ ...p, part: t.id, ...(t.id === "C" ? { wavelength: 530 } : {}) }))}
                    style={{
                      flex: 1, border: "none", cursor: "pointer", padding: "5px 3px", borderRadius: "7px",
                      fontSize: "9.5px", fontWeight: 700, whiteSpace: "nowrap",
                      background: exp05State.part === t.id ? "var(--accent)" : "transparent",
                      color: exp05State.part === t.id ? "#0f172a" : "var(--text-secondary)",
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            )}

            {isExp08 && exp08State && (
              <div style={{ display: "flex", background: "var(--pill-bg)", borderRadius: "10px", padding: "3px", gap: "3px", flexShrink: 0 }}>
                {[{ id: "A", label: "Part A: Moist." }, { id: "B", label: "Part B: VM" }, { id: "C", label: "Part C: Ash" }].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => onChangeExp08State?.((p) => ({ ...p, part: t.id }))}
                    style={{
                      flex: 1, border: "none", cursor: "pointer", padding: "5px 3px", borderRadius: "7px",
                      fontSize: "9.5px", fontWeight: 700, whiteSpace: "nowrap",
                      background: exp08State.part === t.id ? "var(--accent)" : "transparent",
                      color: exp08State.part === t.id ? "#0f172a" : "var(--text-secondary)",
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            )}

            {/* Stepwise Protocol */}
            <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
              <div style={{ fontSize: "10px", fontWeight: 800, color: "var(--text-muted)", letterSpacing: "0.04em" }}>
                {isEdtaTwoPart
                  ? currentPart === 1 ? "PART I: STANDARDIZATION OF EDTA" : "PART II: DETERMINATION OF TOTAL HARDNESS"
                  : isExp02
                  ? (exp02SampleMeta[currentPart] || exp02SampleMeta[1]).heading
                  : isChlorideTwoPart
                  ? currentPart === 1 ? "PART I: BACK TITRATION (WATER SAMPLE)" : "PART II: BLANK TITRATION (DISTILLED WATER)"
                  : isExp08
                  ? exp08PartKey === "A" ? "PART A: MOISTURE CONTENT (OVEN)" : exp08PartKey === "B" ? "PART B: VOLATILE MATTER (FURNACE)" : "PART C: ASH CONTENT (OPEN IGNITION)"
                  : isExp09
                  ? "STEPWISE ELECTROLYSIS PROTOCOL"
                  : isExp05 && exp05State
                  ? exp05State.part === "A" ? "PART A: PREPARE 5 STANDARD SOLUTIONS" : exp05State.part === "B" ? "PART B: SELECTION OF λmax" : "PART C: ABSORBANCE & %T (530 nm)"
                  : "STEPWISE PROTOCOL"}
              </div>
              {activeSteps.map((step) => (
                <div
                  key={step.step_no}
                  style={{
                    display: "flex", gap: "7px", alignItems: "flex-start", padding: "6px 8px", borderRadius: "10px",
                    background: step.done ? "rgba(34, 197, 94, 0.12)" : "var(--pill-bg)",
                    border: `1px solid ${step.done ? "rgba(34, 197, 94, 0.35)" : "var(--glass-border)"}`,
                    fontSize: "11px", lineHeight: 1.3,
                  }}
                >
                  {step.done ? (
                    <CheckCircle2 size={14} color="#22c55e" style={{ flexShrink: 0, marginTop: "1px" }} />
                  ) : (
                    <Circle size={14} color="var(--text-muted)" style={{ flexShrink: 0, marginTop: "1px" }} />
                  )}
                  <span style={{ color: step.done ? "var(--text-primary)" : "var(--text-secondary)" }}>
                    {step.instruction}
                  </span>
                </div>
              ))}
            </div>

{/* Manual for Reference */}
<div style={{ background: "var(--pill-bg)", borderRadius: "12px", padding: "8px 10px", border: "1px solid var(--glass-border)" }}>
  <div style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "10.5px", fontWeight: 800, color: "var(--accent)", marginBottom: "4px" }}>
    <BookOpen size={12} />
    <span>Manual for Reference</span>
  </div>
  {manualList.length > 0 ? (
    <div style={{ display: "flex", flexDirection: "column", gap: "5px", marginTop: "6px" }}>
      {manualList.map((item, idx) => {
        const isObj = item && typeof item === "object";
        const url = isObj ? item.url : item;
        const rawTail =
          typeof url === "string" && !url.startsWith("data:")
            ? decodeURIComponent(url.split("/").pop()?.split("?")[0] || "")
            : "";
        const displayName =
          (isObj && item.name?.trim()) ||
          experiment?.manual_names?.[url]?.trim() ||
          rawTail ||
          `Manual ${idx + 1}`;

        return (
          <a
            key={(isObj && item.id) || idx}
            href={url || "#"}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => {
              if (!url) e.preventDefault();
            }}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "9px",
              padding: "7px 9px",
              borderRadius: "10px",
              background: "rgba(255, 255, 255, 0.03)",
              border: "1px solid var(--glass-border)",
              color: "var(--text-primary)",
              textDecoration: "none",
              transition: "all 0.18s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = "rgba(56, 189, 248, 0.45)";
              e.currentTarget.style.background = "var(--accent-soft)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "var(--glass-border)";
              e.currentTarget.style.background = "rgba(255, 255, 255, 0.03)";
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
              <div
                style={{
                  width: "26px",
                  height: "26px",
                  borderRadius: "7px",
                  background: "rgba(56, 189, 248, 0.14)",
                  border: "1px solid rgba(56, 189, 248, 0.28)",
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                  color: "var(--accent)",
                }}
              >
                <FileText size={13} />
              </div>
              <div style={{ minWidth: 0, lineHeight: 1.25 }}>
                <div
                  style={{
                    fontSize: "10.5px",
                    fontWeight: 700,
                    color: "var(--text-primary)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {displayName}
                </div>
                <div style={{ fontSize: "9px", color: "var(--text-muted)" }}>
                  Open PDF
                </div>
              </div>
            </div>
            <ExternalLink size={12} color="var(--accent)" style={{ flexShrink: 0 }} />
          </a>
        );
      })}
    </div>
  ) : (
    <div style={{ fontSize: "10px", color: "var(--text-muted)", lineHeight: 1.3 }}>
      Faculty-uploaded lab manual pages appear here.
    </div>
  )}
</div>
            {/* Observation Table */}
            <div style={{ background: "var(--pill-bg)", borderRadius: "12px", padding: "8px 10px", border: "1px solid var(--glass-border)" }}>
              <div style={{ fontSize: "10px", fontWeight: 800, color: "var(--text-muted)", marginBottom: "5px" }}>
                {isExp01
                  ? currentPart === 1 ? "STANDARDIZATION OF EDTA" : "ESTIMATION OF TOTAL HARDNESS"
                  : isExp02
                  ? "TABLE I: VOLUME OF N/50 HCl REQUIRED"
                  : isExp05 && exp05State?.part === "B"
                  ? "SELECTION OF λmax TABLE"
                  : isExp08
                  ? exp08PartKey === "A" ? "MOISTURE CONTENT" : exp08PartKey === "B" ? "VOLATILE MATTER" : "ASH CONTENT"
                  : isExp09
                  ? "OBSERVATION TABLE (COPPER ECE)"
                  : isPotFeExp
                  ? "TABLE 1: POTENTIOMETRIC TITRATION"
                  : "OBSERVATION TABLE"}
              </div>

              {isExp01 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <div style={{ fontSize: "9.5px", color: "var(--text-muted)", lineHeight: 1.35 }}>
                    {currentPart === 1
                      ? "10 mL 0.01 M ZnSO₄ + 5 mL buffer (pH 10) + 3 drops EBT • Wine-red → Sky-blue"
                      : "10 mL hard water + 5 mL buffer (pH 10) + 3 drops EBT • Wine-red → Sky-blue"}
                  </div>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10px" }}>
                    <thead>
                      <tr style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--glass-border)" }}>
                        <th style={{ textAlign: "left", paddingBottom: "3px" }}>Sr.</th>
                        <th style={{ textAlign: "right", paddingBottom: "3px" }}>IBR</th>
                        <th style={{ textAlign: "right", paddingBottom: "3px" }}>FBR</th>
                        <th style={{ textAlign: "right", paddingBottom: "3px" }}>Diff</th>
                        <th style={{ textAlign: "right", paddingBottom: "3px" }}>CBR</th>
                      </tr>
                    </thead>
                    <tbody className="tabular-nums">
                      {(() => {
                        const row = exp01CurrentTrials[0];
                        return (
                          <tr>
                            <td style={{ paddingTop: "4px", color: "var(--text-secondary)" }}>1</td>
                            <td style={{ paddingTop: "4px", textAlign: "right", color: "var(--text-muted)" }}>
                              {row ? row.ibr.toFixed(2) : "0.00"}
                            </td>
                            <td style={{ paddingTop: "4px", textAlign: "right", fontWeight: row?.fbr != null ? 700 : 500 }}>
                              {row?.fbr != null ? row.fbr.toFixed(2) : "—"}
                            </td>
                            <td style={{ paddingTop: "4px", textAlign: "right", fontWeight: row?.diff != null ? 700 : 500 }}>
                              {row?.diff != null ? row.diff.toFixed(2) : "—"}
                            </td>
                            <td
                              style={{
                                paddingTop: "4px",
                                textAlign: "right",
                                fontWeight: 800,
                                color: exp01CurrentCbr != null ? "#4ade80" : "var(--text-muted)",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {exp01CurrentCbr != null ? `${exp01CurrentCbr.toFixed(2)} mL` : "—"}
                            </td>
                          </tr>
                        );
                      })()}
                    </tbody>
                  </table>
                </div>
              ) : isExp02 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <div style={{ fontSize: "9.5px", color: "var(--text-muted)", lineHeight: 1.35 }}>
                    100 mL sample + N/50 HCl • 3 drops Ph (Pink→Colorless) • 3 drops MeO (Yellow→Orange-Red)
                  </div>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10px" }}>
                    <thead>
                      <tr style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--glass-border)" }}>
                        <th style={{ textAlign: "left", paddingBottom: "3px" }}>Sample</th>
                        <th style={{ textAlign: "right", paddingBottom: "3px" }}>P [V₁] (mL)</th>
                        <th style={{ textAlign: "right", paddingBottom: "3px" }}>M [V₂] (mL)</th>
                      </tr>
                    </thead>
                    <tbody className="tabular-nums">
                      {[1, 2, 3].map((pNo) => {
                        const row = exp02ByPart[pNo];
                        const isActive = currentPart === pNo;
                        const v1 = row?.v1 ?? null;
                        const v2 = row?.v2 ?? null;
                        return (
                          <tr
                            key={pNo}
                            style={{
                              background: isActive ? "rgba(56, 189, 248, 0.10)" : "transparent",
                            }}
                          >
                            <td
                              style={{
                                paddingTop: "4px",
                                paddingBottom: "2px",
                                fontWeight: isActive ? 800 : 600,
                                color: isActive ? "var(--accent)" : "var(--text-secondary)",
                              }}
                            >
                              {exp02SampleMeta[pNo].short}
                            </td>
                            <td
                              style={{
                                paddingTop: "4px",
                                paddingBottom: "2px",
                                textAlign: "right",
                                fontWeight: v1 != null ? 700 : 500,
                                color: v1 != null ? "#f472b6" : "var(--text-muted)",
                              }}
                            >
                              {v1 != null ? Number(v1).toFixed(2) : "—"}
                            </td>
                            <td
                              style={{
                                paddingTop: "4px",
                                paddingBottom: "2px",
                                textAlign: "right",
                                fontWeight: v2 != null ? 700 : 500,
                                color: v2 != null ? "#fb923c" : "var(--text-muted)",
                              }}
                            >
                              {v2 != null ? Number(v2).toFixed(2) : "—"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : isExp05 && exp05State ? (
                exp05State.part === "B" ? (
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10.5px" }}>
                    <thead>
                      <tr style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--glass-border)" }}>
                        <th style={{ textAlign: "left", paddingBottom: "3px" }}>λ (nm)</th>
                        <th style={{ textAlign: "right", paddingBottom: "3px" }}>Absorbance (O.D.)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {exp05State.lambdaLogs.length === 0 ? (
                        <tr><td colSpan={2} style={{ paddingTop: "5px", color: "var(--text-muted)", textAlign: "center" }}>Zero with Blank & log each filter</td></tr>
                      ) : (
                        exp05State.lambdaLogs.map((row) => (
                          <tr key={row.wavelength} className="tabular-nums">
                            <td style={{ paddingTop: "4px", fontWeight: 700 }}>{row.wavelength} nm</td>
                            <td style={{ paddingTop: "4px", textAlign: "right", fontWeight: 800, color: row.wavelength === 530 ? "#22c55e" : "#e879f9" }}>
                              {row.absorbance.toFixed(3)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                ) : (
                  <>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10.5px" }}>
                      <thead>
                        <tr style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--glass-border)" }}>
                          <th style={{ textAlign: "left", paddingBottom: "3px" }}>Sr</th>
                          <th style={{ textAlign: "center", paddingBottom: "3px" }}>Conc (M)</th>
                          <th style={{ textAlign: "right", paddingBottom: "3px" }}>Abs (A)</th>
                          <th style={{ textAlign: "right", paddingBottom: "3px" }}>%T</th>
                        </tr>
                      </thead>
                      <tbody>
                        {exp05State.beerLogs.length === 0 ? (
                          <tr><td colSpan={4} style={{ paddingTop: "5px", color: "var(--text-muted)", textAlign: "center" }}>{exp05State.part === "A" ? `Prepared ${exp05PreparedCount}/5 standard beakers` : "Measure 0.002–0.010 M & Unknown at 530 nm"}</td></tr>
                        ) : (
                          exp05State.beerLogs.map((row) => (
                            <tr key={row.sampleKey} className="tabular-nums">
                              <td style={{ paddingTop: "4px", fontWeight: 700 }}>{row.srNo}</td>
                              <td style={{ paddingTop: "4px", textAlign: "center", color: row.isUnknown ? "#fbbf24" : "inherit", fontWeight: row.isUnknown ? 800 : 600 }}>{row.label}</td>
                              <td style={{ paddingTop: "4px", textAlign: "right", fontWeight: 800, color: "#e879f9" }}>{row.absorbance.toFixed(3)}</td>
                              <td style={{ paddingTop: "4px", textAlign: "right", color: "#38bdf8" }}>{row.transmittance.toFixed(1)}%</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                    {exp05Calib?.estUnknownConc && (
                      <div className="tabular-nums" style={{ marginTop: "6px", paddingTop: "6px", borderTop: "1px solid var(--glass-border)", fontSize: "10.5px" }}>
                        <span style={{ color: "var(--text-muted)" }}>Unknown Conc: </span>
                        <strong style={{ color: "#22c55e" }}>{exp05Calib.estUnknownConc.toFixed(4)} M</strong>
                      </div>
                    )}
                  </>
                )
              ) : isExp08 && exp08Part ? (
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10px" }}>
                  <thead>
                    <tr style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--glass-border)" }}>
                      <th style={{ textAlign: "left", paddingBottom: "3px", width: "20px" }}>Sr</th>
                      <th style={{ textAlign: "left", paddingBottom: "3px" }}>Description</th>
                      <th style={{ textAlign: "right", paddingBottom: "3px", whiteSpace: "nowrap" }}>Value</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {[
                      { sr: 1, desc: <>Empty crucible ({exp08Prefix}<sub>1</sub>)</>, val: exp08Logged.w1 },
                      { sr: 2, desc: <>Crucible + coal ({exp08Prefix}<sub>2</sub>)</>, val: exp08Logged.w2 },
                      { sr: 3, desc: <>Wt. of coal ({exp08Prefix}<sub>2</sub>−{exp08Prefix}<sub>1</sub>)</>, val: exp08SampleWt },
                      { sr: 4, desc: exp08PartKey === "C" ? <>Crucible + ash ({exp08Prefix}<sub>3</sub>)</> : <>After heating ({exp08Prefix}<sub>3</sub>)</>, val: exp08Logged.w3 },
                      { sr: 5, desc: exp08PartKey === "C" ? <>Wt. of ash ({exp08Prefix}<sub>3</sub>−{exp08Prefix}<sub>1</sub>)</> : <>Loss in wt. ({exp08Prefix}<sub>2</sub>−{exp08Prefix}<sub>3</sub>)</>, val: exp08DiffWt, accent: true },
                    ].map((row) => (
                      <tr key={row.sr}>
                        <td style={{ paddingTop: "4px", color: "var(--text-muted)" }}>{row.sr}</td>
                        <td style={{ paddingTop: "4px", color: "var(--text-secondary)" }}>{row.desc}</td>
                        <td style={{ paddingTop: "4px", textAlign: "right", fontWeight: row.val != null ? 800 : 500, color: row.val == null ? "var(--text-muted)" : row.accent ? "#22c55e" : "var(--accent)", whiteSpace: "nowrap" }}>
                          {fmtG(row.val)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : isExp09 && exp09State ? (
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10px" }}>
                  <thead>
                    <tr style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--glass-border)" }}>
                      <th style={{ textAlign: "left", paddingBottom: "3px", width: "18px" }}>Sr</th>
                      <th style={{ textAlign: "left", paddingBottom: "3px" }}>Observation</th>
                      <th style={{ textAlign: "center", paddingBottom: "3px", width: "36px" }}>Sym</th>
                      <th style={{ textAlign: "right", paddingBottom: "3px" }}>Value</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {[
                      { sr: 1, desc: "Cathode before deposition", sym: <>W<sub>1</sub></>, val: fmtG(exp09Res?.w1, 4) },
                      { sr: 2, desc: "Cathode after deposition", sym: <>W<sub>2</sub></>, val: fmtG(exp09Res?.w2, 4) },
                      { sr: 3, desc: "Copper deposited", sym: "W", val: fmtG(exp09Res?.depositedW, 4), green: true },
                      { sr: 4, desc: "Current in ampere", sym: "I", val: exp09Res?.currentA != null ? `${exp09Res.currentA.toFixed(2)} A` : "—" },
                      { sr: 5, desc: "Time in seconds", sym: "t", val: exp09Res?.timeSec != null ? `${exp09Res.timeSec} s` : "—" },
                    ].map((row) => (
                      <tr key={row.sr}>
                        <td style={{ paddingTop: "4px", color: "var(--text-muted)" }}>{row.sr}</td>
                        <td style={{ paddingTop: "4px", color: "var(--text-secondary)" }}>{row.desc}</td>
                        <td style={{ paddingTop: "4px", textAlign: "center", fontWeight: 700, color: "var(--text-primary)" }}>{row.sym}</td>
                        <td style={{ paddingTop: "4px", textAlign: "right", fontWeight: row.val !== "—" ? 800 : 500, color: row.val === "—" ? "var(--text-muted)" : row.green ? "#22c55e" : "var(--accent)", whiteSpace: "nowrap" }}>
                          {row.val}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : isExp10 && exp10State ? (
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10px" }}>
                  <thead>
                    <tr style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--glass-border)" }}>
                      <th style={{ textAlign: "left", paddingBottom: "3px" }}>Reagent / Check</th>
                      <th style={{ textAlign: "center", paddingBottom: "3px" }}>Qty</th>
                      <th style={{ textAlign: "right", paddingBottom: "3px" }}>Status</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {[
                      { name: "Phenol", qty: "5.0 mL", done: exp10State.added.phenol },
                      { name: "Glacial CH₃COOH", qty: "5.0 mL", done: exp10State.added.acetic },
                      { name: "40% Formaldehyde", qty: "2.5 mL", done: exp10State.added.formaldehyde },
                      { name: "Conc. HCl (Wall)", qty: "2.0 mL", done: exp10State.added.hcl },
                      {
                        name: "Bakelite Product",
                        qty: `${exp10State.peakTempC.toFixed(0)}°C`,
                        done: exp10State.completed,
                        label: exp10State.completed ? "Pink Mass" : "Pending",
                      },
                    ].map((row) => (
                      <tr key={row.name}>
                        <td style={{ paddingTop: "4px", color: "var(--text-secondary)" }}>{row.name}</td>
                        <td style={{ paddingTop: "4px", textAlign: "center", color: "var(--text-primary)", fontWeight: 700 }}>{row.qty}</td>
                        <td style={{ paddingTop: "4px", textAlign: "right", fontWeight: 800, color: row.done ? "#4ade80" : "var(--text-muted)" }}>
                          {row.label || (row.done ? "Added" : "—")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : isExp11A && exp11aState ? (
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10px" }}>
                  <thead>
                    <tr style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--glass-border)" }}>
                      <th style={{ textAlign: "left", paddingBottom: "3px", width: "18px" }}>Sr</th>
                      <th style={{ textAlign: "left", paddingBottom: "3px" }}>Observation</th>
                      <th style={{ textAlign: "right", paddingBottom: "3px" }}>Value</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {[
                      { sr: 1, name: "Volume of aniline", val: exp11aState.added.aniline ? "1.0 mL" : "—" },
                      { sr: 2, name: "Volume of 1 M HCl", val: exp11aState.added.hcl ? "50.0 mL" : "—" },
                      { sr: 3, name: "Mass of APS", val: exp11aState.added.aps ? "2.5 g" : "—" },
                      { sr: 4, name: "Distilled water (APS)", val: exp11aState.added.aps ? "50.0 mL" : "—" },
                      { sr: 5, name: "Reaction temperature", val: exp11aState.iceBathActive ? "0–5°C" : "—" },
                      { sr: 6, name: "Stirring time", val: exp11aState.polymerized ? "3.0 hrs" : "—" },
                      { sr: 7, name: "Color of polymer", val: exp11aState.polymerized ? "Dark green" : "—", green: true },
                    ].map((row) => (
                      <tr key={row.sr}>
                        <td style={{ paddingTop: "4px", color: "var(--text-muted)" }}>{row.sr}</td>
                        <td style={{ paddingTop: "4px", color: "var(--text-secondary)" }}>{row.name}</td>
                        <td style={{ paddingTop: "4px", textAlign: "right", fontWeight: row.val !== "—" ? 800 : 500, color: row.val === "—" ? "var(--text-muted)" : row.green ? "#34d399" : "var(--accent)", whiteSpace: "nowrap" }}>
                          {row.val}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : isExp11B && exp11bState ? (
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10px" }}>
                  <thead>
                    <tr style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--glass-border)" }}>
                      <th style={{ textAlign: "left", paddingBottom: "3px" }}>Parameter</th>
                      <th style={{ textAlign: "right", paddingBottom: "3px" }}>Observation</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {[
                      { name: "Type of fiber", val: exp11bState.fiberPrepared ? (exp11bState.fiberType === "banana" ? "Banana Fiber" : "Coconut Coir") : "—" },
                      { name: "Matrix used", val: exp11bState.added.resin ? "Epoxy Resin (10:1)" : "—" },
                      { name: "Appearance", val: exp11bState.demolded ? "Glossy Amber Sheet" : "—" },
                      { name: "Thickness", val: exp11bState.demolded ? (exp11bState.fiberType === "banana" ? "3.2 mm" : "3.6 mm") : "—" },
                      { name: "Surface finish", val: exp11bState.demolded ? "Smooth, Bubble-Free" : "—" },
                      { name: "Flexibility", val: exp11bState.demolded ? "Rigid & Stiff" : "—", green: true },
                    ].map((row) => (
                      <tr key={row.name}>
                        <td style={{ paddingTop: "4px", color: "var(--text-secondary)" }}>{row.name}</td>
                        <td
                          style={{
                            paddingTop: "4px",
                            textAlign: "right",
                            fontWeight: row.val !== "—" ? 800 : 500,
                            color: row.val === "—" ? "var(--text-muted)" : row.green ? "#4ade80" : "#fbbf24",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {row.val}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10.5px" }}>
                  <thead>
                    <tr style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--glass-border)" }}>
                      <th style={{ textAlign: "left", paddingBottom: "3px" }}>
                        {isChlorideTwoPart ? "Stage" : isPotFeExp ? "Vol (mL)" : isPhAceticExp || isCondHclExp ? "Reading" : "Trial"}
                      </th>
                      <th style={{ textAlign: "center", paddingBottom: "3px" }}>
                        {isPotFeExp ? "E (mV)" : isPhAceticExp || isCondHclExp ? "Vol NaOH" : "Initial"}
                      </th>
                      <th style={{ textAlign: "right", paddingBottom: "3px" }}>
                        {isPotFeExp ? "ΔE/ΔV" : isPhAceticExp ? "pH" : isCondHclExp ? "Cond (mS)" : "Final (mL)"}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {observations.length === 0 ? (
                      <tr>
                        <td colSpan={3} style={{ paddingTop: "5px", color: "var(--text-muted)", textAlign: "center" }}>
                          {isPhAceticExp ? "Dip probe, swirl & click 'Log mL'" : isCondHclExp ? "Dip cell, swirl & click 'Log mL'" : isPotFeExp ? "Dip Pt/Calomel, swirl & log 0.00 mL" : 'Click "Log mL" at endpoint'}
                        </td>
                      </tr>
                    ) : (
                      observations.map((obs, idx) => {
                        const isObj = typeof obs === "object";
                        if (isPhAceticExp && isObj) {
                          return (
                            <tr key={idx} className="tabular-nums">
                              <td style={{ paddingTop: "4px", fontWeight: 700 }}>#{idx + 1}</td>
                              <td style={{ paddingTop: "4px", textAlign: "center" }}>{Number(obs.vol).toFixed(2)} mL</td>
                              <td style={{ paddingTop: "4px", textAlign: "right", fontWeight: 800, color: "var(--accent)" }}>{Number(obs.ph).toFixed(2)}</td>
                            </tr>
                          );
                        }
                        if (isCondHclExp && isObj) {
                          return (
                            <tr key={idx} className="tabular-nums">
                              <td style={{ paddingTop: "4px", fontWeight: 700 }}>#{idx + 1}</td>
                              <td style={{ paddingTop: "4px", textAlign: "center" }}>{Number(obs.vol).toFixed(2)} mL</td>
                              <td style={{ paddingTop: "4px", textAlign: "right", fontWeight: 800, color: "#34d399" }}>{Number(obs.cond).toFixed(2)}</td>
                            </tr>
                          );
                        }
                        if (isPotFeExp && isObj) {
                          const prev = idx > 0 ? observations[idx - 1] : null;
                          const dv = prev ? obs.vol - prev.vol : 0;
                          const derivStr = prev && dv > 0 ? ((obs.emf - prev.emf) / dv).toFixed(1) : "-";
                          const isPeak = potEqInfo?.vEq && prev && Math.abs((obs.vol + prev.vol) / 2 - potEqInfo.vEq) < 0.05;
                          return (
                            <tr key={idx} className="tabular-nums">
                              <td style={{ paddingTop: "4px", fontWeight: 700 }}>{Number(obs.vol).toFixed(2)}</td>
                              <td style={{ paddingTop: "4px", textAlign: "center", fontWeight: 800, color: "#f59e0b" }}>{Number(obs.emf).toFixed(0)}</td>
                              <td style={{ paddingTop: "4px", textAlign: "right", fontWeight: isPeak ? 800 : 600, color: isPeak ? "#22c55e" : "var(--text-secondary)" }}>{derivStr}</td>
                            </tr>
                          );
                        }
                        const label = isObj
                          ? isChlorideTwoPart ? (obs.part === 1 ? "Back (X)" : "Blank (Y)") : obs.part === 1 ? "Part I (V1)" : "Part II (V2)"
                          : `#${idx + 1}`;
                        const volVal = isObj ? obs.vol : obs;
                        return (
                          <tr key={idx} className="tabular-nums">
                            <td style={{ paddingTop: "4px", fontWeight: 700 }}>{label}</td>
                            <td style={{ paddingTop: "4px", textAlign: "center" }}>0.00</td>
                            <td style={{ paddingTop: "4px", textAlign: "right", fontWeight: 800, color: "var(--accent)" }}>{Number(volVal).toFixed(2)}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              )}

              {isEdtaTwoPart && (calcMedta || calcHardness) && (
                <div className="tabular-nums" style={{ marginTop: "6px", paddingTop: "6px", borderTop: "1px solid var(--glass-border)", fontSize: "10.5px", display: "flex", flexDirection: "column", gap: "2px" }}>
                  {calcMedta && <div><span style={{ color: "var(--text-muted)" }}>Standardized M₂ (EDTA): </span><strong style={{ color: "var(--accent)" }}>{calcMedta.toFixed(4)} M</strong></div>}
                  {calcHardness && <div><span style={{ color: "var(--text-muted)" }}>Total Hardness: </span><strong style={{ color: "#22c55e" }}>{calcHardness.toFixed(1)} ppm CaCO₃</strong></div>}
                </div>
              )}

              {isExp02 && (exp02CurrP !== null || exp02CurrM !== null) && (
                <div className="tabular-nums" style={{ marginTop: "6px", paddingTop: "6px", borderTop: "1px solid var(--glass-border)", fontSize: "10.5px", display: "flex", flexDirection: "column", gap: "2px" }}>
                  {exp02CurrP !== null && <div><span style={{ color: "var(--text-muted)" }}>Sample {currentPart} P Alkalinity: </span><strong style={{ color: "#f472b6" }}>{exp02CurrP.toFixed(1)} ppm CaCO₃</strong></div>}
                  {exp02CurrM !== null && <div><span style={{ color: "var(--text-muted)" }}>Sample {currentPart} M Alkalinity: </span><strong style={{ color: "#4ade80" }}>{exp02CurrM.toFixed(1)} ppm CaCO₃</strong></div>}
                </div>
              )}

              {isPhAceticExp && phEqInfo && (
                <div className="tabular-nums" style={{ marginTop: "6px", paddingTop: "6px", borderTop: "1px solid var(--glass-border)", fontSize: "10.5px", display: "flex", flexDirection: "column", gap: "2px" }}>
                  <div><span style={{ color: "var(--text-muted)" }}>Neutralization (V_eq): </span><strong style={{ color: "var(--accent)" }}>{phEqInfo.vEq.toFixed(2)} mL</strong></div>
                  <div><span style={{ color: "var(--text-muted)" }}>Acetic Acid Strength: </span><strong style={{ color: "#22c55e" }}>{phEqInfo.normality.toFixed(4)} N</strong></div>
                  <div><span style={{ color: "var(--text-muted)" }}>pKa / Ka: </span><strong style={{ color: "var(--accent)" }}>{phEqInfo.pKa} ({phEqInfo.ka.toExponential(2)})</strong></div>
                </div>
              )}

              {isCondHclExp && condEqInfo && (
                <div className="tabular-nums" style={{ marginTop: "6px", paddingTop: "6px", borderTop: "1px solid var(--glass-border)", fontSize: "10.5px", display: "flex", flexDirection: "column", gap: "2px" }}>
                  <div><span style={{ color: "var(--text-muted)" }}>Equivalence Point (V_eq): </span><strong style={{ color: "var(--accent)" }}>{condEqInfo.vEq.toFixed(2)} mL</strong></div>
                  <div><span style={{ color: "var(--text-muted)" }}>Normality of HCl: </span><strong style={{ color: "#22c55e" }}>{condEqInfo.normality.toFixed(4)} N</strong></div>
                </div>
              )}

              {isPotFeExp && potEqInfo?.vEq && (
                <div className="tabular-nums" style={{ marginTop: "6px", paddingTop: "6px", borderTop: "1px solid var(--glass-border)", fontSize: "10.5px", display: "flex", flexDirection: "column", gap: "2px" }}>
                  <div><span style={{ color: "var(--text-muted)" }}>Equivalence Point (V_eq): </span><strong style={{ color: "#f59e0b" }}>{potEqInfo.vEq.toFixed(2)} mL</strong></div>
                  <div><span style={{ color: "var(--text-muted)" }}>Normality of Fe²⁺: </span><strong style={{ color: "#22c55e" }}>{potEqInfo.normality.toFixed(4)} N</strong></div>
                  <div><span style={{ color: "var(--text-muted)" }}>Weight of FAS (1 dm³): </span><strong style={{ color: "#22c55e" }}>{potEqInfo.strengthGl.toFixed(2)} g/dm³</strong></div>
                </div>
              )}

              <div style={{ marginTop: "6px", fontSize: "9.5px", color: "var(--text-muted)", lineHeight: 1.3 }}>
                {isExp09 ? (
                  <>Formula: Z = (W<sub>2</sub> − W<sub>1</sub>) / (I × t) g/coulomb</>
                ) : isExp01 ? (
                  <>Formula: M<sub>2</sub> = (0.01 × 10) / CBR &nbsp;|&nbsp; Hardness = X × M<sub>2</sub> × 10,000 ppm</>
                ) : isExp02 ? (
                  <>Formula: P = (V<sub>1</sub> × N × 50000) / V &nbsp;|&nbsp; M = (V<sub>2</sub> × N × 50000) / V</>
                ) : (
                  <>Formula: {experiment?.formula_hint}</>
                )}
              </div>
            </div>
          </div>

        </>
      ) : (
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", gap: "8px", paddingRight: "2px" }}>
          <div style={{ background: "var(--pill-bg)", borderRadius: "12px", padding: "8px 10px", border: "1px solid var(--glass-border)" }}>
            <div style={{ fontSize: "10px", fontWeight: 800, color: "var(--accent)", marginBottom: "2px" }}>LIVE pH CURVE (pH vs mL)</div>
            <LivePlot points={curvePoints} metricKey="ph" label="pH" color="#38bdf8" />
          </div>
          <div style={{ background: "var(--pill-bg)", borderRadius: "12px", padding: "8px 10px", border: "1px solid var(--glass-border)" }}>
            <div style={{ fontSize: "10px", fontWeight: 800, color: "#34d399", marginBottom: "2px" }}>CONDUCTANCE CURVE (mS vs mL)</div>
            <LivePlot points={curvePoints} metricKey="cond" label="Conductance" color="#34d399" />
          </div>
          <div style={{ background: "var(--pill-bg)", borderRadius: "12px", padding: "8px 10px", border: "1px solid var(--glass-border)", flex: 1 }}>
            <div style={{ fontSize: "10px", fontWeight: 800, color: "var(--text-muted)", marginBottom: "4px" }}>REACTION LOG</div>
            {flask.reaction_log && flask.reaction_log.length > 0 ? (
              flask.reaction_log.map((lg, i) => (
                <div key={i} style={{ fontSize: "10.5px", color: "var(--text-secondary)", marginBottom: "3px" }}>- {lg}</div>
              ))
            ) : (
              <div style={{ fontSize: "10.5px", color: "var(--text-muted)" }}>Mix any reagents or ignite Bunsen burner to observe live reaction chemistry.</div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}