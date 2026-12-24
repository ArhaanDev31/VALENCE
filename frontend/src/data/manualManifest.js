const MANUALS_BASE_URL = "/manuals";

export const EXPERIMENT_MANUAL_MANIFEST = {
  exp_01_edta_hardness: [{ id: "exp-01-manual", name: "exp1.pdf", url: `${MANUALS_BASE_URL}/exp1.pdf` }],
  exp_02_alkalinity: [{ id: "exp-02-manual", name: "exp2.pdf", url: `${MANUALS_BASE_URL}/exp2.pdf` }],
  exp_03_acetic_ph: [{ id: "exp-03-manual", name: "exp3.pdf", url: `${MANUALS_BASE_URL}/exp3.pdf` }],
  exp_04_conductometry: [{ id: "exp-04-manual", name: "exp4.pdf", url: `${MANUALS_BASE_URL}/exp4.pdf` }],
  exp_05_kmno4_beers_law: [{ id: "exp-05-manual", name: "exp5.pdf", url: `${MANUALS_BASE_URL}/exp5.pdf` }],
  exp_06_potentiometry_fe2: [{ id: "exp-06-manual", name: "exp6.pdf", url: `${MANUALS_BASE_URL}/exp6.pdf` }],
  exp_07_chloride_mohr: [{ id: "exp-07-manual", name: "exp7.pdf", url: `${MANUALS_BASE_URL}/exp7.pdf` }],
  exp_08_coal_proximate: [{ id: "exp-08-manual", name: "exp8.pdf", url: `${MANUALS_BASE_URL}/exp8.pdf` }],
  exp_09_copper_ece: [{ id: "exp-09-manual", name: "exp9.pdf", url: `${MANUALS_BASE_URL}/exp9.pdf` }],
  exp_10_bakelite: [{ id: "exp-10-manual", name: "exp10.pdf", url: `${MANUALS_BASE_URL}/exp10.pdf` }],
  exp_11a_pani: [{ id: "exp-11a-manual", name: "exp11A.pdf", url: `${MANUALS_BASE_URL}/exp11A.pdf` }],
  exp_11b_composite: [{ id: "exp-11b-manual", name: "exp11B.pdf", url: `${MANUALS_BASE_URL}/exp11B.pdf` }],
};
const CODE_FALLBACK_MANIFEST = {
  "EXP-01": EXPERIMENT_MANUAL_MANIFEST.exp_01_edta_hardness,
  "EXP-02": EXPERIMENT_MANUAL_MANIFEST.exp_02_alkalinity,
  "EXP-03": EXPERIMENT_MANUAL_MANIFEST.exp_03_acetic_ph,
  "EXP-04": EXPERIMENT_MANUAL_MANIFEST.exp_04_conductometry,
  "EXP-05": EXPERIMENT_MANUAL_MANIFEST.exp_05_kmno4_beers_law,
  "EXP-06": EXPERIMENT_MANUAL_MANIFEST.exp_06_potentiometry_fe2,
  "EXP-07": EXPERIMENT_MANUAL_MANIFEST.exp_07_chloride_mohr,
  "EXP-08": EXPERIMENT_MANUAL_MANIFEST.exp_08_coal_proximate,
  "EXP-09": EXPERIMENT_MANUAL_MANIFEST.exp_09_copper_ece,
  "EXP-10": EXPERIMENT_MANUAL_MANIFEST.exp_10_bakelite,
  "EXP-11A": EXPERIMENT_MANUAL_MANIFEST.exp_11a_pani,
  "EXP-11B": EXPERIMENT_MANUAL_MANIFEST.exp_11b_composite,
};

export function resolveExperimentManuals(experiment) {
  if (!experiment) return [];
  if (Array.isArray(EXPERIMENT_MANUAL_MANIFEST[experiment.id])) {
    return EXPERIMENT_MANUAL_MANIFEST[experiment.id];
  }
  const code = String(experiment.code || "").replace(/\s+/g, "").toUpperCase();
  if (CODE_FALLBACK_MANIFEST[code]) {
    return CODE_FALLBACK_MANIFEST[code];
  }
  const id = String(experiment.id || "").toLowerCase();
  if (id.startsWith("exp_09")) return EXPERIMENT_MANUAL_MANIFEST.exp_09_copper_ece;
  if (id.startsWith("exp_10")) return EXPERIMENT_MANUAL_MANIFEST.exp_10_bakelite;
  if (id.startsWith("exp_11a") || id.includes("pani")) return EXPERIMENT_MANUAL_MANIFEST.exp_11a_pani;
  if (id.startsWith("exp_11b") || id.includes("composite")) return EXPERIMENT_MANUAL_MANIFEST.exp_11b_composite;
  return [];
}

export function getExperimentManuals(expId, fallbackManuals = []) {
  const manifestEntries = EXPERIMENT_MANUAL_MANIFEST[expId];
  if (!Array.isArray(manifestEntries)) {
    return Array.isArray(fallbackManuals) ? fallbackManuals : [];
  }
  return manifestEntries;
}