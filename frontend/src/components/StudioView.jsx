import React, { useEffect, useState, useMemo } from "react";
import { useLabSession } from "../hooks/useLabSession.js";
import LoginModal from "./LoginModal.jsx";
import TopBar from "./TopBar.jsx";
import InventoryPalette from "./InventoryPalette.jsx";
import LabCanvas from "./LabCanvas.jsx";
import LabInspector from "./LabInspector.jsx";
import VivaModal from "./VivaModal.jsx";
import FacultyModal from "./FacultyModal.jsx";
import { INITIAL_EXP05_STATE, computeBeerCalibration } from "./ColorimetryBench.jsx";
import CoalAnalysisBench, {
  createInitialExp08State,
  computeExp08Results,
  addCoalSampleToExp08,
} from "./CoalAnalysisBench.jsx";
import ElectroplatingBench, {
  createInitialExp09State,
  computeExp09Results,
  fillElectrolyteExp09,
} from "./ElectroplatingBench.jsx";
import BakeliteSynthesisBench, {
  createInitialExp10State,
  applyExp10Reagent,
} from "./BakeliteSynthesisBench.jsx";
import PolyanilineSynthesisBench, {
  createInitialExp11AState,
  applyExp11AReagent,
} from "./PolyanilineSynthesisBench.jsx";
import CompositeSynthesisBench, {
  createInitialExp11BState,
  applyExp11BReagent,
} from "./CompositeSynthesisBench.jsx";
import LabReportView from "./LabReportView.jsx";
import { EXPERIMENT_MANUAL_MANIFEST } from "../data/manualManifest.js";

const EXACT_SYLLABUS_DOSES = {
  znso4_std: 10.0,
  hard_water: 10.0,
  nh4_buffer: 5.0,
  alkaline_water: 100.0,
  water_sample: 100.0,
  ch3cooh_unk: 30.0,
  hcl_unk: 25.0,
  kmno4_std: 6.0,
  kmno4_unk: 10.0,
  distilled_water: 20.0,
  fe2_sample: 25.0,
  h2so4_dil: 10.0,
  nacl_sample: 50.0,
  coal_sample: 1.0,
  cuso4_bath: 50.0,
  phenol_sol: 5.0,
  glacial_acetic_acid: 5.0,
  formaldehyde_sol: 2.5,
  hcl_conc: 2.0,
  aniline_monomer: 1.0,
  hcl_1m: 50.0,
  aps_oxidizer: 50.0,
  natural_fiber_mat: 1.0,
  epoxy_resin: 10.0,
  epoxy_hardener: 1.0,
};

const EXP02_SAMPLES = {
  1: { label: "Sample 1 (P = M)", condition: "P = M (OH⁻ only)", v1: 10.0, v2: 10.0 },
  2: { label: "Sample 2 (P = 0)", condition: "P = 0 (HCO₃⁻ only)", v1: 0.0, v2: 12.0 },
  3: { label: "Sample 3 (P > ½M)", condition: "P > ½M (OH⁻ + CO₃²⁻)", v1: 11.0, v2: 15.0 },
};

const INITIAL_EXP02_STAGE = {
  1: { pReached: false, mReached: false, v1: null, v2: null },
  2: { pReached: false, mReached: false, v1: null, v2: null },
  3: { pReached: false, mReached: false, v1: null, v2: null },
};

const CLEAR_LEGACY_MANUAL_IDS = new Set([
  "exp_01_edta_hardness",
  "exp_02_alkalinity",
  "exp_03_acetic_ph",
]);

function getExp02Visuals(activePart, buretteUsedMl, vols) {
  const cfg = EXP02_SAMPLES[activePart] || EXP02_SAMPLES[1];
  const hasWater = (vols?.alkaline_water || 0) >= 50 || (vols?.water_sample || 0) >= 50;
  const hasPh = (vols?.phenolphthalein || 0) > 0;
  const hasMeO = (vols?.methyl_orange || 0) > 0;

  if (!hasWater) return null;

  if (hasMeO) {
    if (buretteUsedMl >= cfg.v2) {
      return { liquid_rgba: "rgba(220, 38, 38, 0.78)", ph: 3.4 };
    }
    return { liquid_rgba: "rgba(250, 204, 21, 0.62)", ph: 5.5 };
  }

  if (hasPh) {
    if (cfg.v1 === 0 || buretteUsedMl >= cfg.v1) {
      return { liquid_rgba: "rgba(226, 232, 240, 0.28)", ph: 8.1 };
    }
    return { liquid_rgba: "rgba(244, 114, 182, 0.68)", ph: 10.2 };
  }

  return null;
}

function getExp03Ph(buretteUsedMl, vols) {
  const vAcid = Number(vols?.ch3cooh_unk || 0);
  if (vAcid <= 0) return null;

  const nAcid = 0.075;
  const nBase = 0.1;
  const pKa = 4.76;
  const ka = Math.pow(10, -pKa);
  const vBase = Math.max(0, Number(buretteUsedMl || 0));

  const totalAcidEq = vAcid * nAcid;
  const baseEq = vBase * nBase;
  const totalVol = vAcid + vBase;

  let ph;
  if (vBase <= 0.001) {
    ph = -Math.log10(Math.sqrt(ka * nAcid));
  } else if (baseEq < totalAcidEq - 1e-6) {
    const ratio = baseEq / (totalAcidEq - baseEq);
    ph = pKa + Math.log10(ratio);
  } else if (Math.abs(baseEq - totalAcidEq) <= 1e-6) {
    const cSalt = totalAcidEq / totalVol;
    const kw = 1e-14;
    const oh = Math.sqrt((kw / ka) * cSalt);
    ph = 14 + Math.log10(oh);
  } else {
    const excessOh = (baseEq - totalAcidEq) / totalVol;
    ph = 14 + Math.log10(excessOh);
  }

  return Number(Math.max(0.1, Math.min(13.9, ph)).toFixed(2));
}

function getExp06Emf(buretteUsedMl, vols) {
  const vFe = Number(vols?.fe2_sample || 0);
  if (vFe <= 0) return null;

  const nFe = 0.02;
  const nCr = 0.1;
  const vEq = (vFe * nFe) / nCr;
  const v = Math.max(0, Number(buretteUsedMl || 0));

  const baseline = 580 + 28 * (1 - Math.exp(-v / 1.5)) + 10 * v;
  const jump = 560 / (1 + Math.exp(-(v - vEq) / 0.22));
  return Number((baseline + jump).toFixed(1));
}

function isExp02Experiment(experiment) {
  const expId = experiment?.id || "";
  const expCode = experiment?.code?.replace(/\s+/g, "").toUpperCase() || "";
  return expId.startsWith("exp_02") || expId.includes("alkalinity") || expCode === "EXP-02";
}

function isThreeDropIndicator(mode, experiment, chem) {
  if (mode !== "syllabus" || !chem) return false;
  const expId = experiment?.id || "";
  return (
    (expId === "exp_01_edta_hardness" && chem.id === "ebt") ||
    (isExp02Experiment(experiment) && ["phenolphthalein", "methyl_orange"].includes(chem.id))
  );
}

function computeLiveReadingsFromVolumes(volumesMap, chemicalsList, fallbackFlask) {
  const entries = Object.entries(volumesMap || {}).filter(([, ml]) => Number(ml) > 0);
  const totalVol = entries.reduce((sum, [, ml]) => sum + Number(ml), 0);

  if (totalVol <= 0) {
    return {
      current_volume_ml: 0,
      ph: null,
      conductance_ms: 0,
      emf_mv: 0,
    };
  }

  const chemMap = new Map((chemicalsList || []).map((c) => [c.id, c]));

  let hPlusSum = 0;
  let condWeightedSum = 0;
  let acidEq = 0;
  let baseEq = 0;

  for (const [chemId, rawMl] of entries) {
    const ml = Number(rawMl);
    const chem = chemMap.get(chemId);
    const phDef = typeof chem?.ph_default === "number" ? chem.ph_default : 7.0;
    const conc = typeof chem?.default_concentration === "number" ? chem.default_concentration : 0.05;
    const molarCond = typeof chem?.molar_conductivity === "number" ? chem.molar_conductivity : 80.0;

    const hConc = Math.pow(10, -phDef);
    hPlusSum += hConc * ml;

    const scaleFactor = chem?.unit === "M" && chemId !== "distilled_water" ? conc * 10 : conc;
    if (phDef < 6.5) acidEq += ml * Math.max(0.02, scaleFactor);
    if (phDef > 7.5) baseEq += ml * Math.max(0.02, scaleFactor);

    const ionFactor = chemId === "distilled_water" ? 0.02 : Math.max(0.15, Math.min(2.5, conc * 12));
    condWeightedSum += (molarCond * ionFactor * ml) / 100.0;
  }

  const avgH = hPlusSum / totalVol;
  let computedPh = -Math.log10(Math.max(1e-14, Math.min(1.0, avgH)));

  if (acidEq > 0 && baseEq > 0) {
    const net = baseEq - acidEq;
    const ratio = net / Math.max(1, acidEq);
    computedPh = 7.0 + Math.tanh(ratio * 2.2) * 5.2;
  }
  computedPh = Number(Math.max(0.1, Math.min(13.9, computedPh)).toFixed(2));

  let computedCond = condWeightedSum / Math.max(1, totalVol / 25.0);
  if ((volumesMap?.hcl_unk || 0) > 0 && (volumesMap?.naoh_std || 0) > 0) {
    const hClEq = (volumesMap.hcl_unk || 0) * 0.08;
    const naOhEq = (volumesMap.naoh_std || 0) * 0.1;
    const excess = Math.abs(hClEq - naOhEq);
    computedCond = Math.max(1.8, 14.5 - hClEq * 2.2 + excess * 18.0);
  }
  computedCond = Number(Math.max(0.1, Math.min(99.9, computedCond)).toFixed(2));

  let computedEmf = 420 + (computedPh < 5 ? 60 : 0);
  const feVol = volumesMap?.fe2_sample || 0;
  const crVol = volumesMap?.k2cr2o7_std || 0;
  if (feVol > 0 || crVol > 0) {
    const feEq = feVol * 0.036;
    const crEq = crVol * 0.1;
    const diff = crEq - feEq;
    computedEmf = 540 + (1 / (1 + Math.exp(-diff * 18))) * 320;
  } else if (typeof fallbackFlask?.emf_mv === "number" && fallbackFlask.emf_mv > 0) {
    computedEmf = fallbackFlask.emf_mv;
  }
  computedEmf = Number(computedEmf.toFixed(1));

  return {
    current_volume_ml: Number(totalVol.toFixed(2)),
    ph: computedPh,
    conductance_ms: computedCond,
    emf_mv: computedEmf,
  };
}

export function computePhEquivalence(phPoints) {
  const sorted = [...(phPoints || [])]
    .filter((p) => p && typeof p.vol === "number" && typeof p.ph === "number")
    .sort((a, b) => a.vol - b.vol);

  if (sorted.length < 2) return null;

  let maxSlope = 0;
  let vEq = null;
  for (let i = 1; i < sorted.length; i++) {
    const dv = sorted[i].vol - sorted[i - 1].vol;
    const dph = sorted[i].ph - sorted[i - 1].ph;
    if (dv > 0 && dph > 0.4) {
      const slope = dph / dv;
      if (slope > maxSlope) {
        maxSlope = slope;
        vEq = Number(((sorted[i].vol + sorted[i - 1].vol) / 2).toFixed(2));
      }
    }
  }
  if (!vEq || sorted[sorted.length - 1].ph < 7.2) return null;

  const halfVol = vEq / 2;
  let pKaEst = 4.76;
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i - 1].vol <= halfVol && sorted[i].vol >= halfVol) {
      const span = sorted[i].vol - sorted[i - 1].vol;
      const t = span > 0 ? (halfVol - sorted[i - 1].vol) / span : 0;
      pKaEst = Number((sorted[i - 1].ph + t * (sorted[i].ph - sorted[i - 1].ph)).toFixed(2));
      break;
    }
  }

  return {
    vEq,
    normality: Number(((vEq * 0.1) / 30.0).toFixed(4)),
    pKa: pKaEst,
    ka: Math.pow(10, -pKaEst),
  };
}

function fitLinearLine(pts) {
  const n = pts.length;
  if (n < 2) return null;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (const p of pts) {
    sumX += p.vol;
    sumY += p.cond;
    sumXY += p.vol * p.cond;
    sumXX += p.vol * p.vol;
  }
  const denom = n * sumXX - sumX * sumX;
  if (Math.abs(denom) < 1e-6) return null;
  const m = (n * sumXY - sumX * sumY) / denom;
  const c = (sumY - m * sumX) / n;
  return { m, c };
}

export function computeCondEquivalence(condPoints) {
  const sorted = [...(condPoints || [])]
    .filter((p) => p && typeof p.vol === "number" && typeof p.cond === "number")
    .sort((a, b) => a.vol - b.vol);

  if (sorted.length < 3) return null;

  let minIdx = 0;
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].cond < sorted[minIdx].cond) {
      minIdx = i;
    }
  }

  if (minIdx === 0 || minIdx === sorted.length - 1) return null;

  const leftArm = sorted.slice(0, minIdx + 1);
  const rightArm = sorted.slice(minIdx);
  const line1 = fitLinearLine(leftArm);
  const line2 = fitLinearLine(rightArm);

  let vEq = sorted[minIdx].vol;
  let minCond = sorted[minIdx].cond;

  if (line1 && line2 && line1.m < -0.02 && line2.m > 0.01 && Math.abs(line1.m - line2.m) > 1e-4) {
    const rawIntersect = (line2.c - line1.c) / (line1.m - line2.m);
    const lowBound = sorted[Math.max(0, minIdx - 1)].vol;
    const highBound = sorted[Math.min(sorted.length - 1, minIdx + 1)].vol;
    vEq = Math.max(lowBound, Math.min(highBound, rawIntersect));
    minCond = line1.m * vEq + line1.c;
  }

  const vEqRounded = Number(vEq.toFixed(2));
  return {
    vEq: vEqRounded,
    minCond: Number(Math.max(0, minCond).toFixed(2)),
    normality: Number(((vEqRounded * 0.1) / 25.0).toFixed(4)),
    line1,
    line2,
  };
}

export function computePotentiometryEquivalence(emfPoints) {
  const sorted = [...(emfPoints || [])]
    .filter((p) => p && typeof p.vol === "number" && typeof p.emf === "number")
    .sort((a, b) => a.vol - b.vol);

  const derivPoints = [];
  let maxDeriv = 0;

  for (let i = 1; i < sorted.length; i++) {
    const dv = sorted[i].vol - sorted[i - 1].vol;
    const de = sorted[i].emf - sorted[i - 1].emf;
    if (dv > 0) {
      const deriv = Number((de / dv).toFixed(1));
      const midVol = Number(((sorted[i].vol + sorted[i - 1].vol) / 2).toFixed(2));
      const clampedDeriv = Math.max(0, deriv);
      derivPoints.push({
        vol: midVol,
        endVol: sorted[i].vol,
        deriv: clampedDeriv,
      });
      if (clampedDeriv > maxDeriv) {
        maxDeriv = clampedDeriv;
      }
    }
  }

  const topPts =
    maxDeriv > 0
      ? derivPoints.filter((p) => Math.abs(p.deriv - maxDeriv) <= maxDeriv * 0.02)
      : [];
  const vEq =
    topPts.length > 0
      ? Number((topPts.reduce((sum, p) => sum + p.vol, 0) / topPts.length).toFixed(2))
      : null;

  if (!vEq || maxDeriv < 70 || sorted[sorted.length - 1].emf < 680) {
    return {
      vEq: null,
      maxDeriv,
      derivPoints,
      normality: null,
      strengthGl: null,
    };
  }

  const normality = Number(((vEq * 0.1) / 25.0).toFixed(4));
  const strengthGl = Number((normality * 392.14).toFixed(2));

  return {
    vEq,
    maxDeriv,
    derivPoints,
    normality,
    strengthGl,
  };
}

export default function StudioView() {
  const {
    user,
    setUser,
    inventory,
    session,
    mode,
    selectedExpId,
    curvePoints,
    loading,
    error,
    loginWithPrn,
    refreshInventory,
    switchMode,
    selectExperiment,
    loadBurette,
    dispense,
    toggleBurner,
    resetBench,
    switchPart,
    generateViva,
  } = useLabSession();

  const [draggedChem, setDraggedChem] = useState(null);
  const [externalMergeRgba, setExternalMergeRgba] = useState(null);
  const [dropperAnim, setDropperAnim] = useState(null);
  const [quickPourAnim, setQuickPourAnim] = useState(null);
  const [buretteFillAnim, setBuretteFillAnim] = useState(null);
  const [customConc, setCustomConc] = useState(0.1);
  const [observations, setObservations] = useState([]);
  const [benchApparatus, setBenchApparatus] = useState([]);
  const [localVolumesMl, setLocalVolumesMl] = useState({});
  const [vivaData, setVivaData] = useState(null);
  const [facultyOpen, setFacultyOpen] = useState(false);
  const [facultyOverrides, setFacultyOverrides] = useState({});
  const [partSnapshots, setPartSnapshots] = useState({});

  const patchExperimentField = (expId, patch) => {
    if (!expId) return;
    setFacultyOverrides((prev) => ({
      ...prev,
      [expId]: { ...(prev[expId] || {}), ...patch },
    }));
  };

  const [exp02Stages, setExp02Stages] = useState(INITIAL_EXP02_STAGE);
  const [exp02Notice, setExp02Notice] = useState(null);

  const [phMeterState, setPhMeterState] = useState({
    calibrated: false,
    washed: false,
    dipped: false,
  });

  const [condMeterState, setCondMeterState] = useState({
    calibrated: false,
    washed: false,
    dipped: false,
  });

  const [exp05State, setExp05State] = useState(INITIAL_EXP05_STATE);
  const [exp08State, setExp08State] = useState(() => createInitialExp08State());
  const [exp09State, setExp09State] = useState(() => createInitialExp09State());
  const [exp10State, setExp10State] = useState(() => createInitialExp10State());
  const [exp11aState, setExp11AState] = useState(() => createInitialExp11AState());
  const [exp11bState, setExp11BState] = useState(() => createInitialExp11BState());

  const [potMeterState, setPotMeterState] = useState({
    calibrated: false,
    connected: false,
    dipped: false,
  });

  const [showReport, setShowReport] = useState(false);

  const showNotice = (type, text, actionLabel = null, onAction = null, autoMs = 0) => {
    setExp02Notice({ type, text, actionLabel, onAction });
    if (autoMs > 0) {
      setTimeout(() => {
        setExp02Notice((prev) => (prev?.text === text ? null : prev));
      }, autoMs);
    }
  };

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", "dark");
  }, []);

  useEffect(() => {
    if (!session?.flask) return;
    if ((session.flask.current_volume_ml || 0) === 0) {
      setLocalVolumesMl({});
    } else if (session.flask.volumes_ml && Object.keys(session.flask.volumes_ml).length > 0) {
      setLocalVolumesMl((prev) => ({ ...prev, ...session.flask.volumes_ml }));
    }
  }, [session?.flask?.current_volume_ml, session?.flask?.volumes_ml]);

  const syncedSession = useMemo(() => {
    if (!session?.flask) return session;
    const activePart = session.part || 1;
    const saved = partSnapshots[activePart];

    if (saved?.completed) {
      return {
        ...session,
        burette_chemical_id: saved.burette_chemical_id,
        burette_remaining_ml: saved.burette_remaining_ml,
        flask: saved.flask,
      };
    }

    const mergedVols = { ...(session.flask.volumes_ml || {}), ...localVolumesMl };
    const computed = computeLiveReadingsFromVolumes(mergedVols, inventory?.chemicals, session.flask);

    const resolvedVol =
      typeof session.flask.current_volume_ml === "number" && session.flask.current_volume_ml > 0
        ? Math.max(session.flask.current_volume_ml, computed.current_volume_ml)
        : computed.current_volume_ml;

    const buretteUsedMl = Number((50.0 - (session.burette_remaining_ml ?? 50)).toFixed(2));
    const exp02Override =
      mode === "syllabus" && isExp02Experiment(session.experiment)
        ? getExp02Visuals(activePart, buretteUsedMl, mergedVols)
        : null;

    const exp03PhOverride =
      mode === "syllabus" && session.experiment?.id === "exp_03_acetic_ph"
        ? getExp03Ph(buretteUsedMl, mergedVols)
        : null;

    const expId = session.experiment?.id;
    const rawExpOverride = expId ? facultyOverrides[expId] : null;
    const expOverride =
      expId && CLEAR_LEGACY_MANUAL_IDS.has(expId) && rawExpOverride
        ? (() => {
            const { manual_photos: _stale, ...rest } = rawExpOverride;
            return rest;
          })()
        : rawExpOverride;

    const manifestManuals = expId ? EXPERIMENT_MANUAL_MANIFEST[expId] : null;
    const mergedExperiment = {
      ...(session.experiment || {}),
      ...(expOverride || {}),
      manual_photos:
        Array.isArray(expOverride?.manual_photos) && expOverride.manual_photos.length > 0
          ? expOverride.manual_photos
          : manifestManuals ??
            (expId && CLEAR_LEGACY_MANUAL_IDS.has(expId)
              ? []
              : session.experiment?.manual_photos ?? []),
    };

    return {
      ...session,
      experiment: mergedExperiment,
      flask: {
        ...session.flask,
        volumes_ml: mergedVols,
        current_volume_ml: resolvedVol,
        liquid_rgba: exp02Override ? exp02Override.liquid_rgba : session.flask.liquid_rgba,
        ph:
          exp02Override
            ? exp02Override.ph
            : exp03PhOverride !== null
            ? exp03PhOverride
            : resolvedVol > 0
            ? session.flask.ph !== null && session.flask.ph !== undefined
              ? session.flask.ph
              : computed.ph
            : null,
        conductance_ms:
          resolvedVol > 0 && typeof session.flask.conductance_ms === "number"
            ? session.flask.conductance_ms
            : computed.conductance_ms,
        emf_mv: (() => {
          const exp06EmfOverride =
            mode === "syllabus" && session.experiment?.id === "exp_06_potentiometry_fe2"
              ? getExp06Emf(buretteUsedMl, mergedVols)
              : null;
          if (exp06EmfOverride !== null) return exp06EmfOverride;
          return resolvedVol > 0 && typeof session.flask.emf_mv === "number" && session.flask.emf_mv > 0
            ? session.flask.emf_mv
            : computed.emf_mv;
        })(),
      },
    };
  }, [session, localVolumesMl, inventory?.chemicals, partSnapshots, facultyOverrides, mode]);

  const mergedExperiments = useMemo(
    () =>
      (inventory?.experiments || []).map((ex) => {
        const manifestManuals = EXPERIMENT_MANUAL_MANIFEST[ex.id];
        const rawOverride = facultyOverrides[ex.id];

        const override =
          CLEAR_LEGACY_MANUAL_IDS.has(ex.id) && rawOverride
            ? (() => {
                const { manual_photos: _stale, ...rest } = rawOverride;
                return rest;
              })()
            : rawOverride;

        const hasOverrideManuals =
          Array.isArray(override?.manual_photos) && override.manual_photos.length > 0;

        const nextManuals = hasOverrideManuals
          ? override.manual_photos
          : manifestManuals ?? (CLEAR_LEGACY_MANUAL_IDS.has(ex.id) ? [] : ex.manual_photos ?? []);

        return {
          ...ex,
          ...override,
          manual_photos: nextManuals,
        };
      }),
    [inventory?.experiments, facultyOverrides]
  );

  const resetAllBenchState = () => {
    setObservations([]);
    setLocalVolumesMl({});
    setPartSnapshots({});
    setExp02Stages(INITIAL_EXP02_STAGE);
    setExp02Notice(null);
    setPhMeterState({ calibrated: false, washed: false, dipped: false });
    setCondMeterState({ calibrated: false, washed: false, dipped: false });
    setExp05State(INITIAL_EXP05_STATE);
    setExp08State(createInitialExp08State());
    setExp09State(createInitialExp09State());
    setExp10State(createInitialExp10State());
    setExp11AState(createInitialExp11AState());
    setExp11BState(createInitialExp11BState());
    setPotMeterState({ calibrated: false, connected: false, dipped: false });
    resetBench();
  };

  if (!user) {
    return <LoginModal onLogin={loginWithPrn} loading={loading} error={error} />;
  }

  if (!session) {
    return (
      <div className="studio-viewport" style={{ display: "grid", placeItems: "center" }}>
        <div className="apple-glass" style={{ padding: "24px 32px", fontWeight: 800 }}>
          LOADING {user.division_name.toUpperCase()} SYLLABUS...
        </div>
      </div>
    );
  }

  const divisionExperiments =
    user.role === "faculty"
      ? mergedExperiments
      : mergedExperiments.filter((ex) => user.allowed_experiment_ids?.includes(ex.id));

  const isExp02Active = mode === "syllabus" && isExp02Experiment(session.experiment);
  const isExp08Active =
    mode === "syllabus" &&
    (session.experiment?.id?.startsWith("exp_08") || session.experiment?.code === "EXP-08");
  const isExp09Active =
    mode === "syllabus" &&
    (session.experiment?.id?.startsWith("exp_09") || session.experiment?.code === "EXP-09");
  const isExp10Active =
    mode === "syllabus" &&
    (session.experiment?.id?.startsWith("exp_10") || session.experiment?.code === "EXP-10");
  const isExp11AActive =
    mode === "syllabus" &&
    (session.experiment?.id?.startsWith("exp_11a") ||
      session.experiment?.id?.includes("polyaniline") ||
      session.experiment?.id?.includes("pani") ||
      session.experiment?.code?.replace(/\s+/g, "").toUpperCase() === "EXP-11A");
  const isExp11BActive =
    mode === "syllabus" &&
    (session.experiment?.id?.startsWith("exp_11b") ||
      session.experiment?.id?.includes("composite") ||
      session.experiment?.id?.includes("fiber") ||
      session.experiment?.code?.replace(/\s+/g, "").toUpperCase() === "EXP-11B");

  const upsertExp02Observation = (sampleNo, v1Val, v2Val) => {
    setObservations((prev) => {
      const rest = prev.filter((o) => !(typeof o === "object" && o.part === sampleNo));
      return [...rest, { part: sampleNo, v1: v1Val, v2: v2Val }].sort((a, b) => a.part - b.part);
    });
  };

  const handleQuickDispense = async (chem, volumeMl, toBurette = false, fromDragDrop = false) => {
    if (mode === "syllabus" && selectedExpId === "exp_05_kmno4_beers_law") {
      if (chem.id === "kmno4_std") {
        setExp05State((p) => ({ ...p, kmno4BuretteFilled: true, activeStation: "kmno4" }));
        return;
      }
      if (chem.id === "distilled_water") {
        setExp05State((p) => ({ ...p, waterBuretteFilled: true, activeStation: "water" }));
        return;
      }
      if (chem.id === "kmno4_unk") {
        setExp05State((p) => ({
          ...p,
          part: "C",
          wavelength: 530,
          cuvetteSample: "unknown",
          unknownLoaded: true,
        }));
        return;
      }
    }

    if (isExp08Active) {
      if (chem.id === "coal_sample") {
        setExp08State((prev) => addCoalSampleToExp08(prev));
      }
      return;
    }

    if (isExp09Active) {
      if (chem.id === "cuso4_bath") {
        setExp09State((prev) => fillElectrolyteExp09(prev));
      }
      return;
    }

    if (isExp10Active) {
      setExp10State((prev) => applyExp10Reagent(prev, chem));
      return;
    }

    if (isExp11AActive) {
      setExp11AState((prev) => applyExp11AReagent(prev, chem));
      return;
    }

    if (isExp11BActive) {
      setExp11BState((prev) => applyExp11BReagent(prev, chem));
      return;
    }

    if (isExp02Active && !toBurette) {
      const activePart = session.part || 1;
      const sampleCfg = EXP02_SAMPLES[activePart] || EXP02_SAMPLES[1];
      const stage = exp02Stages[activePart] || { pReached: false, mReached: false, v1: null, v2: null };
      const vols = { ...(syncedSession?.flask?.volumes_ml || {}), ...localVolumesMl };
      const hasWater = (vols.alkaline_water || 0) >= 50 || (vols.water_sample || 0) >= 50;
      const hasPhenolphthalein = (vols.phenolphthalein || 0) > 0;
      const hasBuretteAcid =
        Boolean(syncedSession?.burette_chemical_id) &&
        (syncedSession?.burette_remaining_ml ?? 0) >= 49.99;

      if (chem.id === "phenolphthalein") {
        if (!hasBuretteAcid) {
          showNotice("warn", "Fill burette with N/50 HCl first.", null, null, 3500);
          return;
        }
        if (!hasWater) {
          showNotice("warn", "Add 100 mL water sample first.", null, null, 3500);
          return;
        }
      }

      if (chem.id === "methyl_orange") {
        if (!hasWater) {
          showNotice("warn", "Add 100 mL water sample first.", null, null, 3500);
          return;
        }
        if (!hasPhenolphthalein) {
          showNotice("warn", "Add Phenolphthalein first.", null, null, 3500);
          return;
        }
        if (!stage.pReached) {
          showNotice("warn", "Reach P-endpoint first.", null, null, 3500);
          return;
        }
      }

      if (chem.id === "phenolphthalein" && sampleCfg.v1 === 0 && !stage.pReached) {
        setTimeout(() => {
          setExp02Stages((prev) => ({
            ...prev,
            [activePart]: { ...prev[activePart], pReached: true, v1: 0.0 },
          }));
          upsertExp02Observation(activePart, 0.0, stage.v2);
          showNotice("info", "Colorless (V₁ = 0.00 mL). Add Methyl Orange.");
        }, 550);
      }

      if (chem.id === "methyl_orange" && stage.pReached && !stage.mReached && sampleCfg.v1 === sampleCfg.v2) {
        const finalV1 = stage.v1 ?? sampleCfg.v1;
        setTimeout(() => {
          setExp02Stages((prev) => ({
            ...prev,
            [activePart]: { ...prev[activePart], mReached: true, v1: finalV1, v2: finalV1 },
          }));
          upsertExp02Observation(activePart, finalV1, finalV1);
          showNotice(
            "success",
            `Sample ${activePart} done (V₂ = ${finalV1.toFixed(2)} mL).`,
            activePart < 3 ? `Part ${activePart + 1}` : "Lab Report",
            () => {
              setExp02Notice(null);
              if (activePart < 3) handleSwitchPart(activePart + 1);
              else setShowReport(true);
            }
          );
        }, 550);
      }
    }

    if (toBurette) {
      setBuretteFillAnim({ chemical: chem, key: Date.now() });
      await loadBurette(chem.id);
      if (isExp02Active) {
        showNotice("info", "Burette filled. Add 100 mL sample.", null, null, 3000);
      }
      return;
    }

    if (chem.category === "indicator") {
      const isFiveDropInd =
        mode === "syllabus" &&
        session?.experiment?.id?.startsWith("exp_07") &&
        (chem.id === "k2cro4" ||
          chem.id?.toLowerCase().includes("chromate") ||
          chem.name?.toLowerCase().includes("potassium chromate"));

      const dropCount = isFiveDropInd
        ? 5
        : isThreeDropIndicator(mode, session?.experiment, chem)
        ? 3
        : 1;

      setDropperAnim({ chemical: chem, count: dropCount, key: Date.now() });
      setTimeout(
        () => setDropperAnim(null),
        dropCount === 5 ? 2400 : dropCount === 3 ? 1650 : 1100
      );
    } else if (!fromDragDrop) {
      setQuickPourAnim({
        chemical: chem,
        volumeMl,
        startX: -155,
        startY: -22,
        key: Date.now(),
      });
      await new Promise((resolve) => setTimeout(resolve, 380));
    } else {
      setExternalMergeRgba(chem.rgba);
      setTimeout(() => setExternalMergeRgba(null), 1150);
    }

    setLocalVolumesMl((prev) => ({
      ...prev,
      [chem.id]: Number(((prev[chem.id] || 0) + Number(volumeMl || 0)).toFixed(2)),
    }));

    await dispense({
      chemicalId: chem.id,
      volumeMl,
      customConcentration: mode === "playground" ? customConc : null,
      fromBurette: false,
      actionLabel: `ADD_${chem.id.toUpperCase()}`,
    });
  };

  const handleTitrateStep = async (volMl) => {
    const titrantId = session.burette_chemical_id;

    if (isExp02Active) {
      const activePart = session.part || 1;
      const sampleCfg = EXP02_SAMPLES[activePart] || EXP02_SAMPLES[1];
      const stage = exp02Stages[activePart] || { pReached: false, mReached: false, v1: null, v2: null };
      const vols = { ...(syncedSession?.flask?.volumes_ml || {}), ...localVolumesMl };
      const hasWater = (vols.alkaline_water || 0) >= 50 || (vols.water_sample || 0) >= 50;
      const hasP = (vols.phenolphthalein || 0) > 0;
      const hasM = (vols.methyl_orange || 0) > 0;

      if (!titrantId) {
        showNotice("warn", "Fill burette with N/50 HCl first.", null, null, 3000);
        return;
      }
      if (!hasWater) {
        showNotice("warn", "Add 100 mL water sample first.", null, null, 3000);
        return;
      }
      if (!hasP) {
        showNotice("warn", "Add Phenolphthalein first.", null, null, 3000);
        return;
      }
      if (stage.pReached && !hasM) {
        showNotice("warn", "P-endpoint reached. Add Methyl Orange.", null, null, 3500);
        return;
      }
      if (stage.mReached) {
        showNotice("info", "M-endpoint already reached.", null, null, 3000);
        return;
      }

      const nextUsed = Number(
        (50.0 - Math.max(0, (session.burette_remaining_ml ?? 50) - Number(volMl || 0))).toFixed(2)
      );

      if (!stage.pReached && nextUsed >= sampleCfg.v1) {
        const loggedV1 = Number(nextUsed.toFixed(2));
        setExp02Stages((prev) => ({
          ...prev,
          [activePart]: { ...prev[activePart], pReached: true, v1: loggedV1 },
        }));
        upsertExp02Observation(activePart, loggedV1, stage.v2);
        showNotice("info", `P-endpoint (V₁ = ${loggedV1.toFixed(2)} mL). Add Methyl Orange.`);
      }

      if (stage.pReached && hasM && !stage.mReached && nextUsed >= sampleCfg.v2) {
        const loggedV1 = stage.v1 ?? sampleCfg.v1;
        const loggedV2 = Number(nextUsed.toFixed(2));
        setExp02Stages((prev) => ({
          ...prev,
          [activePart]: { ...prev[activePart], mReached: true, v1: loggedV1, v2: loggedV2 },
        }));
        upsertExp02Observation(activePart, loggedV1, loggedV2);

        const nextPart = activePart + 1;
        if (activePart < 3) {
          showNotice(
            "success",
            `Sample ${activePart} done (V₂ = ${loggedV2.toFixed(2)} mL).`,
            `Part ${nextPart}`,
            () => {
              setExp02Notice(null);
              handleSwitchPart(nextPart);
            }
          );
        } else {
          showNotice(
            "success",
            "All 3 samples complete.",
            "Lab Report",
            () => {
              setExp02Notice(null);
              setShowReport(true);
            }
          );
        }
      }
    }

    const isStepLogExp =
      mode === "syllabus" &&
      ["exp_03_acetic_ph", "exp_04_conductometry", "exp_06_potentiometry_fe2"].includes(
        session?.experiment?.id
      );

    if (isStepLogExp) {
      const currentUsed = Number(
        ((50 - (syncedSession?.burette_remaining_ml ?? 50)) || 0).toFixed(2)
      );
      const alreadyLogged = (observations || []).some(
        (o) =>
          o &&
          typeof o === "object" &&
          o.vol != null &&
          Math.abs(Number(o.vol) - currentUsed) < 0.05
      );

      if (!alreadyLogged) {
        showNotice(
          "warning",
          `Log the current reading (${currentUsed.toFixed(2)} mL) before adding more from the burette.`,
          null,
          null,
          3500
        );
        return;
      }
    }

    if (titrantId) {
      setLocalVolumesMl((prev) => ({
        ...prev,
        [titrantId]: Number(((prev[titrantId] || 0) + Number(volMl || 0)).toFixed(2)),
      }));
    }
    await dispense({
      chemicalId: titrantId,
      volumeMl: volMl,
      fromBurette: true,
      actionLabel: "TITRATE_DROP",
    });
  };

  const handleRecordReading = (readingVol) => {
    const curFlask = syncedSession.flask;
    const activePart = session.part || 1;
    const roundedVol = Number(Number(readingVol).toFixed(2));

    if (selectedExpId === "exp_01_edta_hardness" || selectedExpId?.startsWith("exp_07")) {
      setObservations((prev) => {
        const filtered = prev.filter((o) => !(typeof o === "object" && o.part === activePart));
        return [...filtered, { part: activePart, vol: roundedVol }].sort((a, b) => a.part - b.part);
      });
      return;
    }

    if (isExp02Active) {
      const stage = exp02Stages[activePart] || { pReached: false, mReached: false, v1: null, v2: null };
      const vols = { ...(syncedSession?.flask?.volumes_ml || {}), ...localVolumesMl };
      const hasM = (vols.methyl_orange || 0) > 0;

      if (!stage.pReached && !hasM) {
        setExp02Stages((prev) => ({
          ...prev,
          [activePart]: { ...prev[activePart], pReached: true, v1: roundedVol },
        }));
        upsertExp02Observation(activePart, roundedVol, stage.v2);
        showNotice("info", `V₁ = ${roundedVol.toFixed(2)} mL logged. Add Methyl Orange.`);
      } else {
        const finalV1 = stage.v1 ?? (EXP02_SAMPLES[activePart]?.v1 ?? 0);
        setExp02Stages((prev) => ({
          ...prev,
          [activePart]: { ...prev[activePart], pReached: true, mReached: true, v1: finalV1, v2: roundedVol },
        }));
        upsertExp02Observation(activePart, finalV1, roundedVol);
        if (activePart < 3) {
          showNotice(
            "success",
            `Sample ${activePart} done (V₂ = ${roundedVol.toFixed(2)} mL).`,
            `Part ${activePart + 1}`,
            () => {
              setExp02Notice(null);
              handleSwitchPart(activePart + 1);
            }
          );
        } else {
          showNotice(
            "success",
            "All 3 samples complete.",
            "Lab Report",
            () => {
              setExp02Notice(null);
              setShowReport(true);
            }
          );
        }
      }
      return;
    }

    if (selectedExpId === "exp_03_acetic_ph") {
      if (!phMeterState.dipped) return;
      const currentPh =
        curFlask?.current_volume_ml > 0 && curFlask?.ph !== null ? Number(curFlask.ph) : null;
      if (currentPh === null) return;
      setObservations((prev) => {
        const filtered = prev.filter(
          (item) => !(typeof item === "object" && Number(item.vol).toFixed(2) === roundedVol.toFixed(2))
        );
        return [...filtered, { vol: roundedVol, ph: currentPh }].sort((a, b) => a.vol - b.vol);
      });
      return;
    }

    if (selectedExpId === "exp_04_conductometry") {
      if (!condMeterState.dipped) return;
      const currentCond =
        curFlask?.current_volume_ml > 0 && curFlask?.conductance_ms !== null
          ? Number(curFlask.conductance_ms)
          : null;
      if (currentCond === null) return;
      setObservations((prev) => {
        const filtered = prev.filter(
          (item) => !(typeof item === "object" && Number(item.vol).toFixed(2) === roundedVol.toFixed(2))
        );
        return [...filtered, { vol: roundedVol, cond: currentCond }].sort((a, b) => a.vol - b.vol);
      });
      return;
    }

    if (selectedExpId === "exp_06_potentiometry_fe2") {
      if (!potMeterState.connected || !potMeterState.dipped) return;
      const currentEmf =
        curFlask?.current_volume_ml > 0 && curFlask?.emf_mv !== null ? Number(curFlask.emf_mv) : null;
      if (currentEmf === null) return;
      setObservations((prev) => {
        const filtered = prev.filter(
          (item) => !(typeof item === "object" && Number(item.vol).toFixed(2) === roundedVol.toFixed(2))
        );
        return [...filtered, { vol: roundedVol, emf: currentEmf }].sort((a, b) => a.vol - b.vol);
      });
      return;
    }

    setObservations((prev) => {
      const exists = prev.some(
        (item) => typeof item !== "object" && Number(item).toFixed(2) === roundedVol.toFixed(2)
      );
      return exists ? prev : [...prev, roundedVol];
    });
  };

  const handleSwitchPart = async (nextPart, autoLogVol = null) => {
    const prevPart = session.part || 1;
    if (nextPart === prevPart && autoLogVol === null) return;

    const currentFlask = syncedSession.flask;
    const hasLoggedReading = observations.some(
      (o) => typeof o === "object" && o.part === prevPart
    );
    const prevAlreadyCompleted = Boolean(partSnapshots[prevPart]?.completed);
    const isPrevComplete = autoLogVol !== null || hasLoggedReading || prevAlreadyCompleted;

    if (autoLogVol !== null) {
      setObservations((prev) => {
        const withoutSamePart = prev.filter(
          (o) => !(typeof o === "object" && o.part === prevPart)
        );
        return [...withoutSamePart, { part: prevPart, vol: autoLogVol }];
      });
    }

    setPartSnapshots((prev) => {
      if (isPrevComplete && !prevAlreadyCompleted) {
        return {
          ...prev,
          [prevPart]: {
            completed: true,
            localVolumesMl: { ...localVolumesMl },
            flask: { ...currentFlask },
            burette_chemical_id: syncedSession.burette_chemical_id,
            burette_remaining_ml: syncedSession.burette_remaining_ml,
          },
        };
      }
      if (!isPrevComplete) {
        const copy = { ...prev };
        delete copy[prevPart];
        return copy;
      }
      return prev;
    });

    const targetSaved = partSnapshots[nextPart];
    setLocalVolumesMl(targetSaved?.completed ? targetSaved.localVolumesMl || {} : {});
    if (isExp02Active) {
      setExp02Notice(null);
    }

    await switchPart(nextPart);
  };

  const handleOpenViva = async () => {
    const buretteUsed = Number((50.0 - session.burette_remaining_ml).toFixed(2));
    if (selectedExpId === "exp_01_edta_hardness") {
      const p1Obj = [...observations].reverse().find((o) => typeof o === "object" && o.part === 1);
      const p2Obj = [...observations].reverse().find((o) => typeof o === "object" && o.part === 2);
      const part1Vol = p1Obj ? p1Obj.vol : 10.0;
      const part2Vol = p2Obj
        ? p2Obj.vol
        : (session.part || 1) === 2 && buretteUsed > 0
        ? buretteUsed
        : part1Vol;
      const quiz = await generateViva(part2Vol, part1Vol);
      setVivaData(quiz);
      return;
    }

    if (selectedExpId === "exp_03_acetic_ph") {
      const eqInfo = computePhEquivalence(observations);
      const vEq = eqInfo ? eqInfo.vEq : buretteUsed;
      const quiz = await generateViva(vEq);
      setVivaData(quiz);
      return;
    }

    if (selectedExpId === "exp_04_conductometry") {
      const condEq = computeCondEquivalence(observations);
      const vEq = condEq ? condEq.vEq : buretteUsed;
      const quiz = await generateViva(vEq);
      setVivaData(quiz);
      return;
    }

    if (selectedExpId === "exp_05_kmno4_beers_law") {
      const calib = computeBeerCalibration(exp05State.beerLogs);
      const quiz = await generateViva(calib?.estUnknownConc ?? 0.0054);
      setVivaData(quiz);
      return;
    }

    if (selectedExpId === "exp_06_potentiometry_fe2") {
      const potEq = computePotentiometryEquivalence(observations);
      const vEq = potEq?.vEq ?? buretteUsed;
      const quiz = await generateViva(vEq);
      setVivaData(quiz);
      return;
    }

    if (isExp08Active) {
      const res = computeExp08Results(exp08State);
      const quiz = await generateViva(res?.fixedCarbonPct ?? 0);
      setVivaData(quiz);
      return;
    }

    if (isExp09Active) {
      const res = computeExp09Results(exp09State);
      const quiz = await generateViva(res?.zValue ?? 0.000329);
      setVivaData(quiz);
      return;
    }

    if (isExp10Active) {
      const quiz = await generateViva(exp10State.totalVolMl || 14.5);
      setVivaData(quiz);
      return;
    }

    if (isExp11AActive) {
      const quiz = await generateViva(exp11aState.totalVolMl || 101.0);
      setVivaData(quiz);
      return;
    }

    if (isExp11BActive) {
      const quiz = await generateViva(exp11bState.cupMassG || 55.0);
      setVivaData(quiz);
      return;
    }

    const lastObs = observations.length > 0 ? observations[observations.length - 1] : null;
    const latestReading = lastObs
      ? typeof lastObs === "object"
        ? lastObs.v2 ?? lastObs.vol ?? buretteUsed
        : lastObs
      : buretteUsed;
    const customViva = syncedSession.experiment?.viva_questions;
    if (Array.isArray(customViva) && customViva.length > 0) {
      setVivaData({ questions: customViva });
      return;
    }
    const quiz = await generateViva(latestReading);
    setVivaData(quiz);
  };

  return (
    <div className="studio-viewport">
      <style>{`
        .valence-drawer-left {
          position: fixed !important;
          top: 66px !important;
          left: 10px !important;
          bottom: 62px !important;
          width: clamp(220px, 19.5vw, 268px) !important;
          display: flex !important;
          flex-direction: column !important;
          gap: 8px !important;
          padding: 12px !important;
          border-radius: 18px !important;
          overflow: hidden !important;
          z-index: 32 !important;
        }
        .valence-drawer-right {
          position: fixed !important;
          top: 66px !important;
          right: 10px !important;
          bottom: 62px !important;
          width: clamp(248px, 21.5vw, 298px) !important;
          display: flex !important;
          flex-direction: column !important;
          gap: 8px !important;
          padding: 12px !important;
          border-radius: 18px !important;
          overflow: hidden !important;
          z-index: 32 !important;
        }
        .valence-bottom-dock {
          position: fixed !important;
          bottom: 10px !important;
          left: 50% !important;
          transform: translateX(-50%) !important;
          width: max-content !important;
          max-width: calc(100vw - 20px) !important;
          display: flex !important;
          align-items: center !important;
          gap: 6px !important;
          padding: 6px 10px !important;
          overflow-x: auto !important;
          z-index: 45 !important;
        }
        @media (max-width: 900px) {
          .valence-drawer-left,
          .valence-drawer-right {
            top: 104px !important;
            bottom: 62px !important;
            width: min(290px, calc(100vw - 20px)) !important;
            z-index: 42 !important;
          }
        }
      `}</style>

      <TopBar
        user={user}
        onLogout={() => setUser(null)}
        mode={mode}
        onSwitchMode={(m) => {
          setObservations([]);
          setLocalVolumesMl({});
          setPartSnapshots({});
          setExp02Stages(INITIAL_EXP02_STAGE);
          setExp02Notice(null);
          setBenchApparatus([]);
          setPhMeterState({ calibrated: false, washed: false, dipped: false });
          setCondMeterState({ calibrated: false, washed: false, dipped: false });
          setExp05State(INITIAL_EXP05_STATE);
          setExp08State(createInitialExp08State());
          setExp09State(createInitialExp09State());
          setExp10State(createInitialExp10State());
          setExp11AState(createInitialExp11AState());
          setExp11BState(createInitialExp11BState());
          setPotMeterState({ calibrated: false, connected: false, dipped: false });
          switchMode(m);
        }}
        experiments={divisionExperiments}
        selectedExpId={selectedExpId}
        onSelectExperiment={(id) => {
          setObservations([]);
          setLocalVolumesMl({});
          setPartSnapshots({});
          setExp02Stages(INITIAL_EXP02_STAGE);
          setExp02Notice(null);
          setPhMeterState({ calibrated: false, washed: false, dipped: false });
          setCondMeterState({ calibrated: false, washed: false, dipped: false });
          setExp05State(INITIAL_EXP05_STATE);
          setExp08State(createInitialExp08State());
          setExp09State(createInitialExp09State());
          setExp10State(createInitialExp10State());
          setExp11AState(createInitialExp11AState());
          setExp11BState(createInitialExp11BState());
          setPotMeterState({ calibrated: false, connected: false, dipped: false });
          selectExperiment(id);
        }}
        onOpenViva={handleOpenViva}
      />

      {(isExp02Active ||
        ["exp_03_acetic_ph", "exp_04_conductometry", "exp_06_potentiometry_fe2"].includes(
          session?.experiment?.id
        )) &&
        exp02Notice && (
          <div
            className="apple-glass-pill"
            style={{
              position: "fixed",
              top: "66px",
              left: "50%",
              transform: "translateX(-50%)",
              zIndex: 55,
              padding: "5px 12px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              maxWidth: "min(460px, 54vw)",
              background: "rgba(15, 23, 42, 0.88)",
              backdropFilter: "blur(18px)",
              WebkitBackdropFilter: "blur(18px)",
              borderColor:
                exp02Notice.type === "warn"
                  ? "rgba(245, 158, 11, 0.55)"
                  : exp02Notice.type === "success"
                  ? "rgba(34, 197, 94, 0.48)"
                  : "rgba(56, 189, 248, 0.45)",
              color:
                exp02Notice.type === "warn"
                  ? "#fbbf24"
                  : exp02Notice.type === "success"
                  ? "#4ade80"
                  : "#7dd3fc",
              fontSize: "11px",
              fontWeight: 700,
              boxShadow: "0 10px 28px rgba(2, 6, 23, 0.5)",
            }}
          >
            <span style={{ whiteSpace: "nowrap" }}>{exp02Notice.text}</span>
            <button
              onClick={() => setExp02Notice(null)}
              style={{
                border: "none",
                background: "transparent",
                color: "#94a3b8",
                fontWeight: 800,
                cursor: "pointer",
                fontSize: "13px",
                lineHeight: 1,
                padding: "0 2px",
              }}
              title="Dismiss"
            >
              ×
            </button>
          </div>
        )}

      <InventoryPalette
        mode={mode}
        part={session.part || 1}
        experiment={session.experiment}
        chemicals={inventory.chemicals}
        apparatus={inventory.apparatus}
        customConc={customConc}
        exp05State={exp05State}
        onChangeCustomConc={setCustomConc}
        onQuickDispense={handleQuickDispense}
        onSpawnApparatus={(item) => setBenchApparatus((prev) => [...prev, item])}
        onDragStartChem={setDraggedChem}
        onDragEndChem={() => setDraggedChem(null)}
      />

      {isExp08Active ? (
        <CoalAnalysisBench
          exp08State={exp08State}
          onChangeExp08State={setExp08State}
          onOpenViva={() => setShowReport(true)}
        />
      ) : isExp09Active ? (
        <ElectroplatingBench
          exp09State={exp09State}
          onChangeExp09State={setExp09State}
          onOpenViva={() => setShowReport(true)}
          onReset={resetAllBenchState}
        />
      ) : isExp10Active ? (
        <BakeliteSynthesisBench
          exp10State={exp10State}
          onChangeExp10State={setExp10State}
          chemicals={inventory.chemicals}
          draggedChem={draggedChem}
          onDispenseChem={(chem) => setExp10State((prev) => applyExp10Reagent(prev, chem))}
          onOpenViva={() => setShowReport(true)}
          onReset={resetAllBenchState}
        />
      ) : isExp11AActive ? (
        <PolyanilineSynthesisBench
          exp11aState={exp11aState}
          onChangeExp11AState={setExp11AState}
          chemicals={inventory.chemicals}
          draggedChem={draggedChem}
          onDispenseChem={(chem) => setExp11AState((prev) => applyExp11AReagent(prev, chem))}
          onOpenViva={() => setShowReport(true)}
          onReset={resetAllBenchState}
        />
      ) : isExp11BActive ? (
        <CompositeSynthesisBench
          exp11bState={exp11bState}
          onChangeExp11BState={setExp11BState}
          chemicals={inventory.chemicals}
          draggedChem={draggedChem}
          onDispenseChem={(chem) => setExp11BState((prev) => applyExp11BReagent(prev, chem))}
          onOpenViva={() => setShowReport(true)}
          onReset={resetAllBenchState}
        />
      ) : (
        <LabCanvas
          mode={mode}
          session={syncedSession}
          chemicals={inventory.chemicals}
          draggedChem={draggedChem}
          externalMergeRgba={externalMergeRgba}
          dropperAnim={dropperAnim}
          quickPourAnim={quickPourAnim}
          buretteFillAnim={buretteFillAnim}
          benchApparatus={benchApparatus}
          observations={observations}
          phMeterState={phMeterState}
          onChangePhMeterState={setPhMeterState}
          condMeterState={condMeterState}
          onChangeCondMeterState={setCondMeterState}
          exp05State={exp05State}
          onChangeExp05State={setExp05State}
          potMeterState={potMeterState}
          onChangePotMeterState={setPotMeterState}
          onDropChemToFlask={(chem, vol) => {
            const resolvedVol =
              chem.category === "indicator"
                ? isThreeDropIndicator(mode, session?.experiment, chem)
                  ? 0.15
                  : 0.05
                : mode === "syllabus" &&
                  chem.id === "distilled_water" &&
                  selectedExpId?.startsWith("exp_07")
                ? 50.0
                : mode === "syllabus" && EXACT_SYLLABUS_DOSES[chem.id] !== undefined
                ? EXACT_SYLLABUS_DOSES[chem.id]
                : vol;
            handleQuickDispense(chem, resolvedVol, false, true);
          }}
          onDropChemToBurette={(chemId) => loadBurette(chemId)}
          onTitrateStep={handleTitrateStep}
          onToggleBurner={toggleBurner}
          onRecordReading={handleRecordReading}
          onReset={resetAllBenchState}
          onOpenViva={handleOpenViva}
          onSwitchPart={handleSwitchPart}
          onOpenReport={() => setShowReport(true)}
        />
      )}

      <LabInspector
        mode={mode}
        experiment={syncedSession.experiment}
        session={syncedSession}
        observations={observations}
        curvePoints={curvePoints}
        phMeterState={phMeterState}
        condMeterState={condMeterState}
        exp05State={exp05State}
        onChangeExp05State={setExp05State}
        exp08State={exp08State}
        onChangeExp08State={setExp08State}
        exp09State={exp09State}
        exp10State={exp10State}
        exp11aState={exp11aState}
        exp11bState={exp11bState}
        onOpenReport={() => setShowReport(true)}
        potMeterState={potMeterState}
        onOpenViva={handleOpenViva}
        onSwitchPart={handleSwitchPart}
      />

      {vivaData && (
        <VivaModal
          vivaData={vivaData}
          user={user}
          observations={observations}
          onClose={() => setVivaData(null)}
        />
      )}

      {showReport && (
        <LabReportView
          experiment={syncedSession.experiment}
          session={syncedSession}
          studentId={user?.prn || session.student_id || "Student"}
          observations={observations}
          curvePoints={curvePoints}
          exp05State={exp05State}
          exp08State={exp08State}
          exp09State={exp09State}
          exp10State={exp10State}
          exp11aState={exp11aState}
          exp11bState={exp11bState}
          onClose={() => setShowReport(false)}
        />
      )}

      {facultyOpen && (
        <FacultyModal
          experiments={divisionExperiments}
          activeExperimentTitle={syncedSession.experiment?.title}
          onUpdateExperimentManuals={(expId, manual_photos) =>
            patchExperimentField(expId, { manual_photos })
          }
          onUpdateExperimentReport={(expId, report_questions) =>
            patchExperimentField(expId, {
              report_questions,
              lab_report_questions: report_questions,
            })
          }
          onRefreshInventory={refreshInventory}
          onClose={() => setFacultyOpen(false)}
        />
      )}
    </div>
  );
}