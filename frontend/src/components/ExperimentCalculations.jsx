import React from "react";
import { Calculator } from "lucide-react";
import { computeExp08Results } from "./CoalAnalysisBench.jsx";
import { computeExp09Results } from "./ElectroplatingBench.jsx";
import { computeExp10Results } from "./BakeliteSynthesisBench.jsx";
import { computeExp11AResults } from "./PolyanilineSynthesisBench.jsx";
import { computeExp11BResults } from "./CompositeSynthesisBench.jsx";
import {
  computePhEquivalence,
  computeCondEquivalence,
  computePotentiometryEquivalence,
} from "./StudioView.jsx";
import { computeBeerCalibration } from "./ColorimetryBench.jsx";

function AnsBadge({ value, unit = "", highlight = "cyan" }) {
  const hasVal = value !== null && value !== undefined && value !== "";
  const isGreen = highlight === "green";
  return (
    <span
      className="tabular-nums"
      style={{
        display: "inline-block",
        padding: "1px 6px",
        margin: "0 2px",
        borderRadius: "6px",
        fontWeight: 800,
        fontSize: "10.5px",
        background: hasVal
          ? isGreen
            ? "rgba(34, 197, 94, 0.16)"
            : "rgba(56, 189, 248, 0.16)"
          : "rgba(148, 163, 184, 0.12)",
        border: `1px solid ${
          hasVal
            ? isGreen
              ? "rgba(34, 197, 94, 0.45)"
              : "rgba(56, 189, 248, 0.4)"
            : "var(--glass-border)"
        }`,
        color: hasVal ? (isGreen ? "#4ade80" : "var(--accent)") : "var(--text-muted)",
      }}
    >
      {hasVal ? `${value}${unit ? ` ${unit}` : ""}` : "____"}
    </span>
  );
}

function Exp07ChlorideCalculations({ observations }) {
  const part1Log = [...(observations || [])].reverse().find((o) => typeof o === "object" && Number(o.part) === 1);
  const part2Log = [...(observations || [])].reverse().find((o) => typeof o === "object" && Number(o.part) === 2);

  const X = part1Log ? Number(part1Log.vol) : null;
  const Y = part2Log ? Number(part2Log.vol) : null;
  const Z = X !== null && Y !== null ? Math.max(0, X - Y) : null;
  const A = Z !== null ? Z * 0.02 * 35.5 : null;
  const clMgL = A !== null ? (1000 * A) / 50.0 : null;

  return (
    <div
      style={{
        marginTop: "8px",
        padding: "11px 12px",
        borderRadius: "14px",
        background: "rgba(15, 23, 42, 0.55)",
        border: "1px solid var(--glass-border)",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        fontSize: "11px",
        lineHeight: 1.5,
        color: "var(--text-secondary)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "6px", borderBottom: "1px solid var(--glass-border)", paddingBottom: "6px" }}>
        <Calculator size={13} color="var(--accent)" />
        <span style={{ fontSize: "11px", fontWeight: 800, color: "var(--text-primary)" }}>
          CALCULATIONS &amp; RESULT
        </span>
      </div>
      <div>Volume of water sample taken = <strong>50 mL</strong></div>
      <div>Back Titration Reading (X) = <AnsBadge value={X !== null ? X.toFixed(2) : null} unit="mL" /></div>
      <div>Blank Titration Reading (Y) = <AnsBadge value={Y !== null ? Y.toFixed(2) : null} unit="mL" /></div>
      <div>Volume of 0.02 N AgNO₃ reacted (Z = X − Y) = <AnsBadge value={Z !== null ? Z.toFixed(2) : null} unit="mL" /></div>
      <div>Weight of Cl⁻ in 50 mL (A = Z × 0.02 × 35.5) = <AnsBadge value={A !== null ? A.toFixed(3) : null} unit="mg" /></div>
      <div>
        Strength of Cl⁻ per liter = (1000 × A) / 50 ={" "}
        <AnsBadge value={clMgL !== null ? clMgL.toFixed(2) : null} unit="ppm" highlight="green" />
      </div>
      <div style={{ marginTop: "2px", paddingTop: "6px", borderTop: "1px dashed var(--glass-border)", fontWeight: 700, color: "var(--text-primary)" }}>
        Result: The given water sample contains{" "}
        <AnsBadge value={clMgL !== null ? clMgL.toFixed(2) : null} unit="ppm" highlight="green" />{" "}
        of chloride ions.
      </div>
    </div>
  );
}

function Exp08CoalCalculations({ exp08State }) {
  if (!exp08State?.parts) return null;
  const { A, B, C } = exp08State.parts;
  const res = computeExp08Results(exp08State);
  const diff = (a, b) => (a != null && b != null ? (a - b).toFixed(3) : null);
  const fmt2 = (v) => (v != null && !Number.isNaN(Number(v)) ? Number(v).toFixed(2) : null);

  return (
    <div
      style={{
        marginTop: "8px",
        padding: "11px 12px",
        borderRadius: "14px",
        background: "rgba(15, 23, 42, 0.55)",
        border: "1px solid var(--glass-border)",
        display: "flex",
        flexDirection: "column",
        gap: "10px",
        fontSize: "11px",
        lineHeight: 1.5,
        color: "var(--text-secondary)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          borderBottom: "1px solid var(--glass-border)",
          paddingBottom: "6px",
        }}
      >
        <Calculator size={13} color="var(--accent)" />
        <span style={{ fontSize: "11px", fontWeight: 800, color: "var(--text-primary)" }}>
          CALCULATIONS &amp; RESULT
        </span>
      </div>

      <div>
        <div style={{ fontWeight: 800, color: "var(--text-primary)" }}>
          Part A — Moisture Content <span style={{ fontWeight: 600, color: "var(--text-muted)" }}>(100–110°C, ~1 hr)</span>
        </div>
        <div>% Moisture = [(W<sub>2</sub> − W<sub>3</sub>) / (W<sub>2</sub> − W<sub>1</sub>)] × 100</div>
        <div>
          = (<AnsBadge value={diff(A?.logged?.w2, A?.logged?.w3)} /> / <AnsBadge value={diff(A?.logged?.w2, A?.logged?.w1)} />) × 100 ={" "}
          <AnsBadge value={fmt2(res?.moisturePct)} unit="%" />
        </div>
      </div>

      <div>
        <div style={{ fontWeight: 800, color: "var(--text-primary)" }}>
          Part B — Volatile Matter <span style={{ fontWeight: 600, color: "var(--text-muted)" }}>(950 ± 20°C, 7 min)</span>
        </div>
        <div>% VM = [(X<sub>2</sub> − X<sub>3</sub>) / (X<sub>2</sub> − X<sub>1</sub>)] × 100</div>
        <div>
          = (<AnsBadge value={diff(B?.logged?.w2, B?.logged?.w3)} /> / <AnsBadge value={diff(B?.logged?.w2, B?.logged?.w1)} />) × 100 ={" "}
          <AnsBadge value={fmt2(res?.vmPct)} unit="%" />
        </div>
      </div>

      <div>
        <div style={{ fontWeight: 800, color: "var(--text-primary)" }}>
          Part C — Ash Content <span style={{ fontWeight: 600, color: "var(--text-muted)" }}>(700–800°C, 30 min)</span>
        </div>
        <div>% Ash = [(Y<sub>3</sub> − Y<sub>1</sub>) / (Y<sub>2</sub> − Y<sub>1</sub>)] × 100</div>
        <div>
          = (<AnsBadge value={diff(C?.logged?.w3, C?.logged?.w1)} /> / <AnsBadge value={diff(C?.logged?.w2, C?.logged?.w1)} />) × 100 ={" "}
          <AnsBadge value={fmt2(res?.ashPct)} unit="%" />
        </div>
      </div>

      <div>
        <div style={{ fontWeight: 800, color: "var(--text-primary)" }}>Part D — Fixed Carbon</div>
        <div>% Fixed Carbon = 100 − (% M + % VM + % Ash)</div>
        <div>
          = 100 − (<AnsBadge value={fmt2(res?.moisturePct)} /> + <AnsBadge value={fmt2(res?.vmPct)} /> + <AnsBadge value={fmt2(res?.ashPct)} />) ={" "}
          <AnsBadge value={fmt2(res?.fixedCarbonPct)} unit="%" highlight="green" />
        </div>
      </div>

      <div
        style={{
          padding: "8px 10px",
          borderRadius: "10px",
          background: "rgba(2, 6, 23, 0.45)",
          border: "1px solid var(--glass-border)",
        }}
      >
        <div style={{ fontWeight: 800, color: "var(--text-primary)", marginBottom: "5px" }}>
          Result — Proximate Composition
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10.5px" }}>
          <thead>
            <tr style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--glass-border)" }}>
              <th style={{ textAlign: "left", paddingBottom: "3px" }}>Sr</th>
              <th style={{ textAlign: "left", paddingBottom: "3px" }}>Constituent</th>
              <th style={{ textAlign: "right", paddingBottom: "3px" }}>%</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {[
              { sr: 1, name: "Moisture", val: res?.moisturePct },
              { sr: 2, name: "Volatile Matter", val: res?.vmPct },
              { sr: 3, name: "Ash", val: res?.ashPct },
              { sr: 4, name: "Fixed Carbon", val: res?.fixedCarbonPct, green: true },
            ].map((row) => (
              <tr key={row.sr}>
                <td style={{ paddingTop: "4px" }}>{row.sr}</td>
                <td
                  style={{
                    paddingTop: "4px",
                    fontWeight: row.green ? 800 : 600,
                    color: "var(--text-primary)",
                  }}
                >
                  {row.name}
                </td>
                <td style={{ paddingTop: "4px", textAlign: "right" }}>
                  <AnsBadge
                    value={fmt2(row.val)}
                    unit="%"
                    highlight={row.green ? "green" : "cyan"}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Exp09ElectroplatingCalculations({ exp09State }) {
  const res = computeExp09Results(exp09State);
  if (!res) return null;

  return (
    <div
      style={{
        marginTop: "8px",
        padding: "11px 12px",
        borderRadius: "14px",
        background: "rgba(15, 23, 42, 0.55)",
        border: "1px solid var(--glass-border)",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        fontSize: "11px",
        lineHeight: 1.5,
        color: "var(--text-secondary)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "6px", borderBottom: "1px solid var(--glass-border)", paddingBottom: "6px" }}>
        <Calculator size={13} color="var(--accent)" />
        <span style={{ fontSize: "11px", fontWeight: 800, color: "var(--text-primary)" }}>
          CALCULATIONS & RESULT
        </span>
      </div>

      <div>
        <div style={{ fontWeight: 800, color: "var(--text-primary)" }}>Faraday's First Law of Electrolysis</div>
        <div>W = Z · I · t  ⇒  Z = W / (I · t)</div>
        <div>
          W = W<sub>2</sub> − W<sub>1</sub> ={" "}
          <AnsBadge value={res.depositedW != null ? res.depositedW.toFixed(4) : null} unit="g" />
        </div>
        <div>
          Z = <AnsBadge value={res.depositedW != null ? res.depositedW.toFixed(4) : null} /> / (
          <AnsBadge value={res.currentA != null ? res.currentA.toFixed(2) : null} unit="A" /> ×{" "}
          <AnsBadge value={res.timeSec != null ? String(res.timeSec) : null} unit="s" />)
        </div>
      </div>

      <div style={{ padding: "8px 10px", borderRadius: "10px", background: "rgba(2, 6, 23, 0.45)", border: "1px solid var(--glass-border)" }}>
        <div style={{ fontWeight: 800, color: "var(--text-primary)", marginBottom: "2px" }}>Result</div>
        <div>
          Electrochemical Equivalent of Copper (Z) ={" "}
          <AnsBadge value={res.zValue != null ? res.zValue.toFixed(6) : null} unit="g/C" highlight="green" />
        </div>
      </div>
    </div>
  );
}

function Exp10BakeliteSummary({ exp10State }) {
  const res = computeExp10Results(exp10State);
  if (!res) return null;

  return (
    <div
      style={{
        marginTop: "8px",
        padding: "11px 12px",
        borderRadius: "14px",
        background: "rgba(15, 23, 42, 0.55)",
        border: "1px solid var(--glass-border)",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        fontSize: "11px",
        lineHeight: 1.5,
        color: "var(--text-secondary)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "6px", borderBottom: "1px solid var(--glass-border)", paddingBottom: "6px" }}>
        <Calculator size={13} color="#f472b6" />
        <span style={{ fontSize: "11px", fontWeight: 800, color: "var(--text-primary)" }}>
          REACTION & RESULT
        </span>
      </div>

      <div>
        <div style={{ fontWeight: 800, color: "var(--text-primary)" }}>Condensation Polymerization</div>
        <div>n(Phenol) + n(Formaldehyde) → Bakelite + n(H₂O)</div>
        <div>
          Peak Exothermic Temp: <AnsBadge value={res.peakTempC > 25 ? res.peakTempC.toFixed(1) : null} unit="°C" />
        </div>
        <div>
          Cross-Linking Progress: <AnsBadge value={res.crossLinkPct > 0 ? String(res.crossLinkPct) : null} unit="%" />
        </div>
      </div>

      <div style={{ padding: "8px 10px", borderRadius: "10px", background: "rgba(2, 6, 23, 0.45)", border: "1px solid var(--glass-border)" }}>
        <div style={{ fontWeight: 800, color: "var(--text-primary)", marginBottom: "2px" }}>Result</div>
        <div>
          Product:{" "}
          <AnsBadge
            value={res.completed ? "Pink Phenol Formaldehyde Resin (Bakelite)" : null}
            highlight="green"
          />
        </div>
      </div>
    </div>
  );
}

function Exp11APaniSummary({ exp11aState }) {
  const res = computeExp11AResults(exp11aState);
  if (!res) return null;

  return (
    <div
      style={{
        marginTop: "8px",
        padding: "11px 12px",
        borderRadius: "14px",
        background: "rgba(15, 23, 42, 0.55)",
        border: "1px solid var(--glass-border)",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        fontSize: "11px",
        lineHeight: 1.5,
        color: "var(--text-secondary)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "6px", borderBottom: "1px solid var(--glass-border)", paddingBottom: "6px" }}>
        <Calculator size={13} color="#34d399" />
        <span style={{ fontSize: "11px", fontWeight: 800, color: "var(--text-primary)" }}>
          REACTION & RESULT
        </span>
      </div>

      <div>
        <div style={{ fontWeight: 800, color: "var(--text-primary)" }}>Chemical Oxidative Polymerization</div>
        <div>Aniline + APS —(1 M HCl, 0–5°C)→ Polyaniline (PANI)</div>
        <div>
          Reaction Temp: <AnsBadge value={exp11aState.iceBathActive ? res.tempDisplay : null} />
        </div>
        <div>
          Conducting Form: <AnsBadge value={exp11aState.polymerized ? "Emeraldine Salt" : null} />
        </div>
      </div>

      <div style={{ padding: "8px 10px", borderRadius: "10px", background: "rgba(2, 6, 23, 0.45)", border: "1px solid var(--glass-border)" }}>
        <div style={{ fontWeight: 800, color: "var(--text-primary)", marginBottom: "2px" }}>Result</div>
        <div>
          Product:{" "}
          <AnsBadge
            value={res.completed ? "Dark Green Polyaniline (PANI) Precipitate" : null}
            highlight="green"
          />
        </div>
      </div>
    </div>
  );
}

function Exp11BCompositeSummary({ exp11bState }) {
  const res = computeExp11BResults(exp11bState);
  if (!res) return null;

  return (
    <div
      style={{
        marginTop: "8px",
        padding: "11px 12px",
        borderRadius: "14px",
        background: "rgba(15, 23, 42, 0.55)",
        border: "1px solid var(--glass-border)",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        fontSize: "11px",
        lineHeight: 1.5,
        color: "var(--text-secondary)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "6px", borderBottom: "1px solid var(--glass-border)", paddingBottom: "6px" }}>
        <Calculator size={13} color="#fbbf24" />
        <span style={{ fontSize: "11px", fontWeight: 800, color: "var(--text-primary)" }}>
          RESULT — HAND LAY-UP COMPOSITE
        </span>
      </div>

      <div>
        <div style={{ fontWeight: 800, color: "var(--text-primary)" }}>Composite Architecture</div>
        <div>
          Reinforcement: <AnsBadge value={res.fiberLabel} /> • Matrix: <AnsBadge value="Epoxy (10:1)" />
        </div>
        <div>
          Curing Condition: <AnsBadge value={exp11bState.cured ? "60°C (1.5 hrs)" : null} />
        </div>
      </div>

      <div style={{ padding: "8px 10px", borderRadius: "10px", background: "rgba(2, 6, 23, 0.45)", border: "1px solid var(--glass-border)" }}>
        <div style={{ fontWeight: 800, color: "var(--text-primary)", marginBottom: "2px" }}>Result</div>
        <div>
          Prepared:{" "}
          <AnsBadge
            value={res.completed ? `Natural Fiber (${res.fiberLabel}) / Epoxy Composite` : null}
            highlight="green"
          />
        </div>
      </div>
    </div>
  );
}

export function classifyAlkalinity(v1, v2, norm = 0.02, sampleVol = 100) {
  if (v1 == null || v2 == null || !sampleVol) return null;
  const P = (v1 * norm * 50000) / sampleVol;
  const M = (v2 * norm * 50000) / sampleVol;
  const eps = 0.05; // tolerance for rounded burette readings

  let relation = "";
  let typeLabel = "";
  let oh = 0;
  let co3 = 0;
  let hco3 = 0;

  if (Math.abs(v1) <= eps) {
    relation = "P = 0 (V1 = 0)";
    typeLabel = "Bicarbonate (HCO3-) only";
    hco3 = M;
  } else if (Math.abs(v1 - v2) <= eps) {
    relation = "P = M (V1 = V2)";
    typeLabel = "Hydroxide (OH-) only";
    oh = P;
  } else if (Math.abs(v1 - v2 / 2) <= eps) {
    relation = "P = 1/2 M (V1 = 1/2 V2)";
    typeLabel = "Carbonate (CO3^2-) only";
    co3 = 2 * P;
  } else if (v1 > v2 / 2) {
    relation = "P > 1/2 M (V1 > 1/2 V2)";
    typeLabel = "Hydroxide + Carbonate";
    oh = 2 * P - M;
    co3 = 2 * (M - P);
  } else {
    relation = "P < 1/2 M (V1 < 1/2 V2)";
    typeLabel = "Carbonate + Bicarbonate";
    co3 = 2 * P;
    hco3 = M - 2 * P;
  }

  return {
    v1: Number(v1),
    v2: Number(v2),
    P: Number(P.toFixed(1)),
    M: Number(M.toFixed(1)),
    relation,
    typeLabel,
    oh: Number(Math.max(0, oh).toFixed(1)),
    co3: Number(Math.max(0, co3).toFixed(1)),
    hco3: Number(Math.max(0, hco3).toFixed(1)),
  };
}

function getTrialDiff(obs) {
  if (obs === null || obs === undefined) return null;
  if (typeof obs === "number") return obs;
  if (typeof obs.vol === "number") return obs.vol;
  if (typeof obs.diff_ml === "number") return obs.diff_ml;
  if (typeof obs.volume_ml === "number") return obs.volume_ml;
  if (typeof obs.fbr === "number") return Number((obs.fbr - (obs.ibr ?? 0)).toFixed(2));
  if (typeof obs.reading_ml === "number") return obs.reading_ml;
  return null;
}

function getCBR(list) {
  const vals = list.map(getTrialDiff).filter((v) => typeof v === "number" && v > 0);
  if (!vals.length) return null;
  return Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2));
}

function Exp01EdtaCalculations({ observations = [] }) {
  const part1 = observations.filter((o) => Number(o.part ?? 1) === 1);
  const part2 = observations.filter((o) => Number(o.part) === 2);

  const cbr1 = getCBR(part1);
  const cbr2 = getCBR(part2);

  const M1 = 0.01;
  const V1 = 10;
  const M2 = cbr1 ? (M1 * V1) / cbr1 : null;
  const gIn10mL = cbr2 && M2 ? (cbr2 * M2 * 100) / 1000 : null;
  const gIn1000mL = gIn10mL != null ? gIn10mL * 100 : null;
  const hardnessPpm = gIn1000mL != null ? gIn1000mL * 1000 : null;

  return (
    <div
      style={{
        marginTop: "8px",
        padding: "11px 12px",
        borderRadius: "14px",
        background: "rgba(15, 23, 42, 0.55)",
        border: "1px solid var(--glass-border)",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        fontSize: "11px",
        lineHeight: 1.5,
        color: "var(--text-secondary)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "6px", borderBottom: "1px solid var(--glass-border)", paddingBottom: "6px" }}>
        <Calculator size={13} color="var(--accent)" />
        <span style={{ fontSize: "11px", fontWeight: 800, color: "var(--text-primary)" }}>
          CALCULATIONS — EDTA HARDNESS
        </span>
      </div>

      {/* Part I: Standardization */}
      <div>
        <div style={{ fontWeight: 800, color: "var(--text-primary)" }}>
          (I) Standardization of EDTA Solution
        </div>
        <div>ZnSO₄ = EDTA &nbsp;|&nbsp; M₁V₁ = M₂V₂</div>
        <div>0.01 × 10 = M₂ × CBR</div>
        <div>
          M₂ = (0.01 × 10) / <AnsBadge value={cbr1 != null ? `${cbr1.toFixed(2)} mL` : null} />
        </div>
        <div>
          Exact Molarity of EDTA (M₂) ={" "}
          <AnsBadge value={M2 != null ? `${M2.toFixed(4)} M` : null} highlight="green" />
        </div>
      </div>

      {/* Part II: Total Hardness */}
      <div style={{ borderTop: "1px dashed var(--glass-border)", paddingTop: "6px" }}>
        <div style={{ fontWeight: 800, color: "var(--text-primary)" }}>
          (II) Estimation of Total Hardness
        </div>
        <div style={{ fontSize: "10px", color: "var(--text-muted)" }}>
          1000 mL 1 M EDTA = 1 mol CaCO₃ = 100 g CaCO₃
        </div>
        <div>
          X mL M₂ M EDTA = (X × M₂ × 100) / 1000 g CaCO₃
        </div>
        <div>
          In 10 mL sample ={" "}
          <AnsBadge value={gIn10mL != null ? `${gIn10mL.toFixed(5)} g` : null} />
        </div>
        <div>
          In 1000 mL sample ={" "}
          <AnsBadge value={gIn1000mL != null ? `${gIn1000mL.toFixed(3)} g/L` : null} />
        </div>
        <div>
          mg of CaCO₃/L = (g/L) × 1000 ={" "}
          <AnsBadge value={hardnessPpm != null ? `${hardnessPpm.toFixed(1)} ppm` : null} highlight="green" />
        </div>
      </div>

      <div style={{ padding: "8px 10px", borderRadius: "10px", background: "rgba(2, 6, 23, 0.45)", border: "1px solid var(--glass-border)" }}>
        <div style={{ fontWeight: 800, color: "var(--text-primary)", marginBottom: "2px" }}>
          Result
        </div>
        <div>
          Total hardness of water sample ={" "}
          <AnsBadge value={hardnessPpm != null ? `${hardnessPpm.toFixed(1)} ppm` : null} highlight="green" />
        </div>
      </div>
    </div>
  );
}

function Exp02AlkalinityCalculations({ observations = [] }) {
  const N = 0.02; // N/50 HCl
  const sampleVol = 100;

  const samples = [0, 1, 2].map((idx) => {
    const o = observations[idx];
    if (!o) return null;
    const v1 = o.v1 ?? o.p_ml ?? o.p_endpoint ?? null;
    const v2 = o.v2 ?? o.m_ml ?? o.m_endpoint ?? null;
    if (v1 == null && v2 == null) return null;
    return classifyAlkalinity(v1, v2, N, sampleVol);
  });

  return (
    <div
      style={{
        marginTop: "8px",
        padding: "11px 12px",
        borderRadius: "14px",
        background: "rgba(15, 23, 42, 0.55)",
        border: "1px solid var(--glass-border)",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        fontSize: "11px",
        lineHeight: 1.5,
        color: "var(--text-secondary)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "6px", borderBottom: "1px solid var(--glass-border)", paddingBottom: "6px" }}>
        <Calculator size={13} color="var(--accent)" />
        <span style={{ fontSize: "11px", fontWeight: 800, color: "var(--text-primary)" }}>
          CALCULATIONS — ALKALINITY (CaCO₃ eq.)
        </span>
      </div>

      <div style={{ fontSize: "10px", color: "var(--text-muted)" }}>
        1000 mL of 1 N HCl = 50 g CaCO₃ &nbsp;|&nbsp; N = 0.02 N (N/50) &nbsp;|&nbsp; V = 100 mL
        <br />
        P = (V₁ × N × 50000) / V &nbsp;|&nbsp; M = (V₂ × N × 50000) / V
      </div>

      {samples.map((res, idx) => (
        <div
          key={idx}
          style={{
            borderTop: "1px dashed var(--glass-border)",
            paddingTop: "6px",
            opacity: res ? 1 : 0.6,
          }}
        >
          <div style={{ fontWeight: 800, color: "var(--text-primary)" }}>
            Water Sample No. {idx + 1}
          </div>
          <div>
            V₁ = <AnsBadge value={res ? `${res.v1.toFixed(2)} mL` : null} /> &nbsp;|&nbsp; V₂ ={" "}
            <AnsBadge value={res ? `${res.v2.toFixed(2)} mL` : null} />
          </div>
          <div>
            P alkalinity = <AnsBadge value={res ? `${res.P} ppm` : null} /> &nbsp;|&nbsp; M alkalinity ={" "}
            <AnsBadge value={res ? `${res.M} ppm` : null} />
          </div>
          <div>
            Relation: <AnsBadge value={res ? res.relation : null} />
          </div>
          <div>
            Type: <AnsBadge value={res ? res.typeLabel : null} highlight="green" />
          </div>
        </div>
      ))}

      <div style={{ padding: "8px 10px", borderRadius: "10px", background: "rgba(2, 6, 23, 0.45)", border: "1px solid var(--glass-border)" }}>
        <div style={{ fontWeight: 800, color: "var(--text-primary)", marginBottom: "4px" }}>
          Result (ppm as CaCO₃)
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "9.8px" }}>
          <thead>
            <tr style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--glass-border)" }}>
              <th style={{ textAlign: "left", paddingBottom: "3px" }}>Sample</th>
              <th style={{ textAlign: "right", paddingBottom: "3px" }}>OH⁻</th>
              <th style={{ textAlign: "right", paddingBottom: "3px" }}>CO₃²⁻</th>
              <th style={{ textAlign: "right", paddingBottom: "3px" }}>HCO₃⁻</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {samples.map((res, idx) => (
              <tr key={idx}>
                <td style={{ paddingTop: "3px", color: "var(--text-secondary)" }}>{idx + 1}</td>
                <td style={{ paddingTop: "3px", textAlign: "right", fontWeight: 700, color: res && res.oh > 0 ? "#4ade80" : "var(--text-muted)" }}>
                  {res ? res.oh : "—"}
                </td>
                <td style={{ paddingTop: "3px", textAlign: "right", fontWeight: 700, color: res && res.co3 > 0 ? "#4ade80" : "var(--text-muted)" }}>
                  {res ? res.co3 : "—"}
                </td>
                <td style={{ paddingTop: "3px", textAlign: "right", fontWeight: 700, color: res && res.hco3 > 0 ? "#4ade80" : "var(--text-muted)" }}>
                  {res ? res.hco3 : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function formatKa(ka) {
  if (ka == null || Number.isNaN(Number(ka))) return null;
  const sup = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  const [mantissa, expStr] = Number(ka).toExponential(2).split("e");
  const expSup = String(Number(expStr)).replace(/[-0-9]/g, (ch) => sup[ch] || ch);
  return `${mantissa} × 10${expSup}`;
}

function Exp03PhCalculations({ observations = [] }) {
  const eqInfo = computePhEquivalence(observations);
  const vEq = eqInfo?.vEq ?? null;
  const halfVol = vEq != null ? vEq / 2 : null;
  const pKa = eqInfo?.pKa ?? null;
  const ka = eqInfo?.ka ?? null;
  const normality = eqInfo?.normality ?? null;

  return (
    <div
      style={{
        marginTop: "8px",
        padding: "11px 12px",
        borderRadius: "14px",
        background: "rgba(15, 23, 42, 0.55)",
        border: "1px solid var(--glass-border)",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        fontSize: "11px",
        lineHeight: 1.5,
        color: "var(--text-secondary)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "6px", borderBottom: "1px solid var(--glass-border)", paddingBottom: "6px" }}>
        <Calculator size={13} color="var(--accent)" />
        <span style={{ fontSize: "11px", fontWeight: 800, color: "var(--text-primary)" }}>
          CALCULATIONS — DISSOCIATION CONSTANT (Ka)
        </span>
      </div>

      <div>
        <div style={{ fontWeight: 800, color: "var(--text-primary)" }}>
          Henderson–Hasselbalch Equation
        </div>
        <div>pH = pKₐ + log([salt] / [acid])</div>
        <div style={{ fontSize: "10px", color: "var(--text-muted)" }}>
          At half-neutralization (V = V<sub>eq</sub> / 2): [salt] = [acid] ⇒ log(1) = 0 ⇒ pH = pKₐ
        </div>
      </div>

      <div style={{ borderTop: "1px dashed var(--glass-border)", paddingTop: "6px" }}>
        <div>
          Equivalence Point (V<sub>eq</sub>) ={" "}
          <AnsBadge value={vEq != null ? vEq.toFixed(2) : null} unit="mL" />
        </div>
        <div>
          Half-Neutralization Volume (V<sub>eq</sub> / 2) ={" "}
          <AnsBadge value={halfVol != null ? halfVol.toFixed(2) : null} unit="mL" />
        </div>
        <div>
          pH at Half-Neutralization (pKₐ) ={" "}
          <AnsBadge value={pKa != null ? pKa.toFixed(2) : null} />
        </div>
        <div>
          Dissociation Constant (Kₐ = 10<sup>−pKₐ</sup>) ={" "}
          <AnsBadge value={formatKa(ka)} highlight="green" />
        </div>
        <div>
          Normality of Acetic Acid (N = V<sub>eq</sub> × 0.1 / 30) ={" "}
          <AnsBadge value={normality != null ? normality.toFixed(4) : null} unit="N" />
        </div>
      </div>

      <div style={{ padding: "8px 10px", borderRadius: "10px", background: "rgba(2, 6, 23, 0.45)", border: "1px solid var(--glass-border)" }}>
        <div style={{ fontWeight: 800, color: "var(--text-primary)", marginBottom: "4px" }}>
          Result
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10.5px" }}>
          <tbody className="tabular-nums">
            <tr style={{ borderBottom: "1px solid var(--glass-border)" }}>
              <td style={{ padding: "4px 0", color: "var(--text-secondary)" }}>1. End Point of titration</td>
              <td style={{ padding: "4px 0", textAlign: "right" }}>
                <AnsBadge value={vEq != null ? vEq.toFixed(2) : null} unit="mL" />
              </td>
            </tr>
            <tr style={{ borderBottom: "1px solid var(--glass-border)" }}>
              <td style={{ padding: "4px 0", color: "var(--text-secondary)" }}>2. pH at half-neutralization</td>
              <td style={{ padding: "4px 0", textAlign: "right" }}>
                <AnsBadge value={pKa != null ? pKa.toFixed(2) : null} />
              </td>
            </tr>
            <tr>
              <td style={{ padding: "4px 0", fontWeight: 700, color: "var(--text-primary)" }}>
                3. Dissociation constant of acid (Kₐ)
              </td>
              <td style={{ padding: "4px 0", textAlign: "right" }}>
                <AnsBadge value={formatKa(ka)} highlight="green" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Exp04CondCalculations({ observations = [] }) {
  const eqInfo = computeCondEquivalence(observations);
  const vEq = eqInfo?.vEq ?? null;
  const normality = eqInfo?.normality ?? null;
  const n1 = 0.1; // Standard NaOH (0.1 N)
  const v2 = 25;  // Volume of HCl taken (25 mL)

  return (
    <div
      style={{
        marginTop: "8px",
        padding: "11px 12px",
        borderRadius: "14px",
        background: "rgba(15, 23, 42, 0.55)",
        border: "1px solid var(--glass-border)",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        fontSize: "11px",
        lineHeight: 1.5,
        color: "var(--text-secondary)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "6px", borderBottom: "1px solid var(--glass-border)", paddingBottom: "6px" }}>
        <Calculator size={13} color="var(--accent)" />
        <span style={{ fontSize: "11px", fontWeight: 800, color: "var(--text-primary)" }}>
          CALCULATIONS — CONDUCTOMETRIC TITRATION (NaOH vs HCl)
        </span>
      </div>

      <div>
        <div style={{ fontWeight: 800, color: "var(--text-primary)" }}>Normality Equation</div>
        <div>N₁V₁ = N₂V₂ &nbsp;⇒&nbsp; N₂ = (N₁ × V₁) / V₂</div>
        <div style={{ fontSize: "10px", color: "var(--text-muted)" }}>
          Where N₁ = 0.1 N (NaOH), V₁ = V<sub>eq</sub> from graph, V₂ = 25.0 mL (HCl taken)
        </div>
      </div>

      <div style={{ borderTop: "1px dashed var(--glass-border)", paddingTop: "6px" }}>
        <div>
          Equivalence Point (V₁ = V<sub>eq</sub>) ={" "}
          <AnsBadge value={vEq != null ? vEq.toFixed(2) : null} unit="mL" />
        </div>
        <div>
          Strength of HCl (N₂ = {n1} × {vEq != null ? vEq.toFixed(2) : "V₁"} / {v2}) ={" "}
          <AnsBadge value={normality != null ? normality.toFixed(4) : null} unit="N" highlight="green" />
        </div>
      </div>

      <div style={{ padding: "8px 10px", borderRadius: "10px", background: "rgba(2, 6, 23, 0.45)", border: "1px solid var(--glass-border)" }}>
        <div style={{ fontWeight: 800, color: "var(--text-primary)", marginBottom: "4px" }}>
          Result
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10.5px" }}>
          <tbody className="tabular-nums">
            <tr style={{ borderBottom: "1px solid var(--glass-border)" }}>
              <td style={{ padding: "4px 0", color: "var(--text-secondary)" }}>1. Equivalence point of titration</td>
              <td style={{ padding: "4px 0", textAlign: "right" }}>
                <AnsBadge value={vEq != null ? vEq.toFixed(2) : null} unit="mL" />
              </td>
            </tr>
            <tr>
              <td style={{ padding: "4px 0", fontWeight: 700, color: "var(--text-primary)" }}>
                2. Strength of acid (HCl)
              </td>
              <td style={{ padding: "4px 0", textAlign: "right" }}>
                <AnsBadge value={normality != null ? normality.toFixed(4) : null} unit="N" highlight="green" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Exp05BeerCalculations({ exp05State }) {
  const safeExp05State = exp05State || {};
  const lambdaLogs = Array.isArray(safeExp05State.lambdaLogs) ? safeExp05State.lambdaLogs : [];
  const beerLogs = Array.isArray(safeExp05State.beerLogs) ? safeExp05State.beerLogs : [];
  const peakRow =
    lambdaLogs.length > 0
      ? lambdaLogs.reduce((best, cur) => (cur.absorbance > best.absorbance ? cur : best), lambdaLogs[0])
      : null;
  const calib = computeBeerCalibration(beerLogs);

  return (
    <div
      style={{
        marginTop: "8px",
        padding: "11px 12px",
        borderRadius: "14px",
        background: "rgba(15, 23, 42, 0.55)",
        border: "1px solid var(--glass-border)",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        fontSize: "11px",
        lineHeight: 1.5,
        color: "var(--text-secondary)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          borderBottom: "1px solid var(--glass-border)",
          paddingBottom: "6px",
        }}
      >
        <Calculator size={13} color="var(--accent)" />
        <span style={{ fontSize: "11px", fontWeight: 800, color: "var(--text-primary)" }}>
          CALCULATIONS — BEER-LAMBERT&apos;S LAW (KMnO₄)
        </span>
      </div>

      <div>
        <div>A = ε · b · C = m · C &nbsp;(slope m from A vs. C graph)</div>
        <div>
          Slope (m = ΔA / ΔC) ={" "}
          <AnsBadge value={calib?.slope != null ? calib.slope.toFixed(2) : null} unit="M⁻¹" />
        </div>
        <div>
          Unknown Concentration (C<sub>unk</sub> = A<sub>unk</sub> / m) ={" "}
          <AnsBadge
            value={calib?.estUnknownConc != null ? calib.estUnknownConc.toFixed(4) : null}
            unit="M"
            highlight="green"
          />
        </div>
      </div>

      <div
        style={{
          padding: "8px 10px",
          borderRadius: "10px",
          background: "rgba(2, 6, 23, 0.45)",
          border: "1px solid var(--glass-border)",
        }}
      >
        <div style={{ fontWeight: 800, color: "var(--text-primary)", marginBottom: "4px" }}>Result</div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10.5px" }}>
          <tbody className="tabular-nums">
            <tr style={{ borderBottom: "1px solid var(--glass-border)" }}>
              <td style={{ padding: "4px 0" }}>1. Maximum wavelength (λ<sub>max</sub>)</td>
              <td style={{ padding: "4px 0", textAlign: "right" }}>
                <AnsBadge value={peakRow ? peakRow.wavelength : null} unit="nm" />
              </td>
            </tr>
            <tr>
              <td style={{ padding: "4px 0", fontWeight: 700, color: "var(--text-primary)" }}>
                2. Concentration of unknown KMnO₄ solution
              </td>
              <td style={{ padding: "4px 0", textAlign: "right" }}>
                <AnsBadge
                  value={calib?.estUnknownConc != null ? calib.estUnknownConc.toFixed(4) : null}
                  unit="M"
                  highlight="green"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Exp06PotentiometryCalculations({ observations = [] }) {
  const eq = computePotentiometryEquivalence(observations);
  const vEq = eq?.vEq ?? null;
  const nCr = 0.1;
  const vFas = 25.0;
  const nFas = vEq != null ? Number(((nCr * vEq) / vFas).toFixed(4)) : null;
  const eqWtFas = 392.14;
  const weightFas = nFas != null ? Number((nFas * eqWtFas).toFixed(2)) : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "11px", lineHeight: 1.55 }}>
      <div className="tabular-nums">
        <div>1. Strength of std. K₂Cr₂O₇ (A) = <strong>{nCr.toFixed(1)} N</strong></div>
        <div>2. Volume of FAS pipetted out = <strong>{vFas.toFixed(1)} mL</strong></div>
        <div>3. Volume of K₂Cr₂O₇ consumed from graph (B) = <strong>{vEq != null ? `${vEq.toFixed(2)} mL` : "—"}</strong></div>
      </div>

      <div className="tabular-nums" style={{ paddingTop: "4px", borderTop: "1px dashed #cbd5e1" }}>
        <div>
          Strength of FAS solution (C = A × B / {vFas}) ={" "}
          <strong>{nFas != null ? `${nFas.toFixed(4)} N` : "—"}</strong>
        </div>
        <div>
          Weight of FAS in 1 dm³ (C × {eqWtFas}) ={" "}
          <strong>{weightFas != null ? `${weightFas.toFixed(2)} g/dm³` : "—"}</strong>
        </div>
      </div>

      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "10.5px", border: "1px solid #cbd5e1", marginTop: "4px" }}>
        <tbody className="tabular-nums">
          <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
            <td style={{ padding: "5px 8px" }}>1. Equivalence point from the graph</td>
            <td style={{ padding: "5px 8px", textAlign: "right", fontWeight: 800, color: "#065f46" }}>
              {vEq != null ? `${vEq.toFixed(2)} mL` : "—"}
            </td>
          </tr>
          <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
            <td style={{ padding: "5px 8px" }}>2. Strength of the given Fe²⁺ solution</td>
            <td style={{ padding: "5px 8px", textAlign: "right", fontWeight: 800, color: "#065f46" }}>
              {nFas != null ? `${nFas.toFixed(4)} N` : "—"}
            </td>
          </tr>
          <tr>
            <td style={{ padding: "5px 8px", fontWeight: 700 }}>3. Weight of ferrous ammonium sulphate in 1 dm³</td>
            <td style={{ padding: "5px 8px", textAlign: "right", fontWeight: 800, color: "#065f46" }}>
              {weightFas != null ? `${weightFas.toFixed(2)} g` : "—"}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export default function ExperimentCalculations({
  experimentId,
  observations = [],
  curvePoints = [],
  exp05State = null,
  exp08State = null,
  exp09State = null,
  exp10State = null,
  exp11aState = null,
  exp11bState = null,
}) {
  if (experimentId === "exp_01_edta_hardness" || experimentId?.startsWith("exp_01")) {
    return <Exp01EdtaCalculations observations={observations} />;
  }
  if (experimentId?.startsWith("exp_02") || experimentId?.includes("alkalinity")) {
    return <Exp02AlkalinityCalculations observations={observations} />;
  }
  if (experimentId === "exp_03_acetic_ph" || experimentId?.startsWith("exp_03")) {
    return <Exp03PhCalculations observations={observations} />;
  }
  if (experimentId === "exp_04_conductometry" || experimentId?.startsWith("exp_04")) {
    return <Exp04CondCalculations observations={observations} />;
  }
  if (experimentId === "exp_05_kmno4_beers_law" || experimentId?.startsWith("exp_05")) {
    return <Exp05BeerCalculations exp05State={exp05State || {}} />;
  }
  if (experimentId === "exp_06_potentiometry_fe2" || experimentId?.startsWith("exp_06")) {
    return <Exp06PotentiometryCalculations observations={observations} />;
  }
  if (experimentId === "exp_07_chloride_mohr" || experimentId?.startsWith("exp_07")) {
    return <Exp07ChlorideCalculations observations={observations} />;
  }
  if (experimentId?.startsWith("exp_08")) {
    return <Exp08CoalCalculations exp08State={exp08State} />;
  }
  if (experimentId?.startsWith("exp_09")) {
    return <Exp09ElectroplatingCalculations exp09State={exp09State} />;
  }
  if (experimentId?.startsWith("exp_10")) {
    return <Exp10BakeliteSummary exp10State={exp10State} />;
  }
  if (
    experimentId?.startsWith("exp_11a") ||
    experimentId?.includes("polyaniline") ||
    experimentId?.includes("pani")
  ) {
    return <Exp11APaniSummary exp11aState={exp11aState} />;
  }
  if (
    experimentId?.startsWith("exp_11b") ||
    experimentId?.includes("composite") ||
    experimentId?.includes("fiber")
  ) {
    return <Exp11BCompositeSummary exp11bState={exp11bState} />;
  }
  return null;
}