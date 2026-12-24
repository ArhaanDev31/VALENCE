import React, { useState, useRef } from "react";
import { Search, ChevronLeft, ChevronRight, Beaker, FlaskConical, Pipette, Gauge, Flame, Zap } from "lucide-react";
import ReagentBottle from "./ReagentBottle.jsx";

function ApparatusIcon({ id }) {
  const style = {
    width: "36px",
    height: "36px",
    borderRadius: "10px",
    background: "var(--accent-soft)",
    color: "var(--accent)",
    display: "grid",
    placeItems: "center",
    flexShrink: 0,
    border: "1px solid var(--glass-border)",
  };
  if (id.includes("burner")) return <div style={style}><Flame size={16} /></div>;
  if (id.includes("electro") || id.includes("potentio")) return <div style={style}><Zap size={16} /></div>;
  if (id.includes("pipette")) return <div style={style}><Pipette size={16} /></div>;
  if (id.includes("meter") || id.includes("color")) return <div style={style}><Gauge size={16} /></div>;
  if (id.includes("beaker")) return <div style={style}><Beaker size={16} /></div>;
  return <div style={style}><FlaskConical size={16} /></div>;
}

function ChemicalStockCard({ chem, mode, experiment, onQuickDispense, onDragStartChem, onDragEndChem }) {
  const dragGhostRef = useRef(null);
  const isIndicator = chem.category === "indicator";
  const isAnalyte = chem.category === "analyte";
  const isTitrant = chem.category === "titrant";
  const isExp05 = mode === "syllabus" && experiment?.id === "exp_05_kmno4_beers_law";
  const isExp07 = mode === "syllabus" && experiment?.id?.startsWith("exp_07");
  const isThreeDropInd =
    mode === "syllabus" &&
    ((experiment?.id === "exp_01_edta_hardness" && chem.id === "ebt") ||
      ((experiment?.id?.startsWith("exp_02") ||
        experiment?.id?.includes("alkalinity") ||
        experiment?.code?.replace(/\s+/g, "").toUpperCase() === "EXP-02") &&
        ["phenolphthalein", "methyl_orange"].includes(chem.id)));
  const isFiveDropInd =
    isExp07 &&
    (chem.id === "k2cro4" ||
      chem.id?.toLowerCase().includes("chromate") ||
      chem.name?.toLowerCase().includes("potassium chromate"));

  const exactDoses = {
    znso4_std: 10.0,
    hard_water: 10.0,
    nh4_buffer: 5.0,
    alkaline_water: 100.0,
    ch3cooh_unk: 30.0,
    hcl_unk: 25.0,
    kmno4_std: 6.0,
    kmno4_unk: 10.0,
    distilled_water: isExp07 ? 50.0 : 20.0,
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
    epoxy_resin: 50.0,
    epoxy_hardener: 5.0,
    mold_release_wax: 2.0,
  };

  const customDoseLabels = {
    epoxy_resin: "+50 g",
    epoxy_hardener: "+5 g",
    mold_release_wax: "Coat",
  };

  const defaultDose = isFiveDropInd
    ? 0.25
    : isThreeDropInd
    ? 0.15
    : isIndicator
    ? 0.05
    : exactDoses[chem.id] ?? (isAnalyte ? 25.0 : 2.0);

  const isExp02 =
    mode === "syllabus" &&
    (experiment?.id?.startsWith("exp_02") ||
      experiment?.id?.includes("alkalinity") ||
      experiment?.code?.replace(/\s+/g, "").toUpperCase() === "EXP-02");

  const canLoadBurette =
    mode === "syllabus"
      ? experiment?.titrant_id === chem.id ||
        (isExp02 && ["hcl_n50", "hcl_std"].includes(chem.id))
      : ["titrant", "acid", "base", "oxidizer"].includes(chem.category);

  const handleDragStart = (e) => {
    e.dataTransfer.setData("chemical_id", chem.id);
    e.dataTransfer.effectAllowed = "copyMove";
    if (dragGhostRef.current) {
      e.dataTransfer.setDragImage(dragGhostRef.current, 23, 34);
    }
    onDragStartChem(chem);
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onDragEnd={onDragEndChem}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "8px",
        padding: "7px 9px",
        borderRadius: "14px",
        background: "var(--pill-bg)",
        border: "1px solid var(--glass-border)",
        cursor: "grab",
      }}
    >
      <div
        ref={dragGhostRef}
        style={{
          position: "fixed",
          top: "-200px",
          left: "-200px",
          pointerEvents: "none",
          background: "transparent",
        }}
      >
        <ReagentBottle chemical={chem} size="md" />
      </div>

      <div style={{ flexShrink: 0 }}>
        <ReagentBottle chemical={chem} size="sm" />
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: "11.5px", fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {chem.name}
        </div>
        <div style={{ fontSize: "9.5px", color: "var(--text-muted)", marginTop: "1px" }}>
          {chem.category.toUpperCase()} • {chem.hazard}
        </div>
        <div style={{ display: "flex", gap: "4px", marginTop: "5px", flexWrap: "wrap" }}>
          {isExp05 ? (
            <button
              onClick={() => onQuickDispense(chem, defaultDose, chem.id !== "kmno4_unk")}
              style={{
                border: "none",
                cursor: "pointer",
                padding: "3px 8px",
                borderRadius: "7px",
                fontSize: "10px",
                fontWeight: 700,
                background: "var(--accent)",
                color: "#0f172a",
              }}
            >
              {chem.id === "kmno4_std"
                ? "Fill KMnO4 Burette"
                : chem.id === "distilled_water"
                ? "Fill Water Burette"
                : "Insert Unknown (Part C)"}
            </button>
          ) : (
            <>
              {!(mode === "syllabus" && isTitrant) && (
                  <button
                    onClick={() => onQuickDispense(chem, defaultDose)}
                    style={{
                      border: "none",
                      cursor: "pointer",
                      padding: "3px 8px",
                      borderRadius: "7px",
                      fontSize: "10px",
                      fontWeight: 700,
                      background: "var(--accent)",
                      color: "#0f172a",
                    }}
                  >
                    {isFiveDropInd
                      ? "+5 Drops (0.25 mL)"
                      : isThreeDropInd
                      ? "+3 Drops (0.15 mL)"
                      : isIndicator
                      ? "+1 Drop (0.05 mL)"
                      : customDoseLabels[chem.id] || chem.dose_label || `+${defaultDose} mL`}
                  </button>
                )}
              {canLoadBurette && (
                <button
                  onClick={() => onQuickDispense(chem, 0, true)}
                  style={{
                    border: isTitrant ? "none" : "1px solid var(--glass-border)",
                    cursor: "pointer",
                    padding: "3px 8px",
                    borderRadius: "7px",
                    fontSize: "10px",
                    fontWeight: isTitrant ? 700 : 600,
                    background: isTitrant ? "var(--accent)" : "var(--glass-bg-strong)",
                    color: isTitrant ? "#0f172a" : "var(--text-primary)",
                  }}
                >
                  Fill Burette
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function InventoryPalette({
  mode,
  part = 1,
  experiment,
  chemicals,
  apparatus,
  exp05State = null,
  customConc,
  onChangeCustomConc,
  onQuickDispense,
  onSpawnApparatus,
  onDragStartChem,
  onDragEndChem,
}) {
  const [collapsed, setCollapsed] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 900 : false
  );
  const [tab, setTab] = useState("reagents");
  const [search, setSearch] = useState("");

  const isNoStockroomExp =
    mode === "syllabus" &&
    (experiment?.id?.startsWith("exp_08") ||
      experiment?.code === "EXP-08" ||
      experiment?.id?.startsWith("exp_09") ||
      experiment?.code === "EXP-09");

  const visibleChemicals = chemicals
    .filter((c) => {
      if (isNoStockroomExp) return false;

      const matchesSearch =
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.formula.toLowerCase().includes(search.toLowerCase());
      if (!matchesSearch) return false;

      if (mode === "syllabus" && experiment?.id === "exp_01_edta_hardness") {
        if (part === 1) return ["edta_std", "znso4_std", "nh4_buffer", "ebt"].includes(c.id);
        return ["edta_std", "hard_water", "nh4_buffer", "ebt"].includes(c.id);
      }
      if (
        mode === "syllabus" &&
        (experiment?.id?.startsWith("exp_02") ||
          experiment?.id?.includes("alkalinity") ||
          experiment?.code?.replace(/\s+/g, "").toUpperCase() === "EXP-02")
      ) {
        return ["hcl_n50", "alkaline_water", "phenolphthalein", "methyl_orange"].includes(c.id);
      }
      if (mode === "syllabus" && experiment?.id === "exp_03_acetic_ph") {
        return ["naoh_std", "ch3cooh_unk"].includes(c.id);
      }
      if (mode === "syllabus" && experiment?.id === "exp_04_conductometry") {
        return ["naoh_std", "hcl_unk"].includes(c.id);
      }
      if (mode === "syllabus" && experiment?.id === "exp_05_kmno4_beers_law") {
        if (exp05State?.part === "C") {
          return ["kmno4_std", "distilled_water", "kmno4_unk"].includes(c.id);
        }
        return ["kmno4_std", "distilled_water"].includes(c.id);
      }
      if (mode === "syllabus" && experiment?.id === "exp_06_potentiometry_fe2") {
        return ["k2cr2o7_std", "fe2_sample", "h2so4_dil"].includes(c.id);
      }
      if (mode === "syllabus" && experiment?.id?.startsWith("exp_07") && experiment?.required_chemicals) {
        if (!experiment.required_chemicals.includes(c.id)) return false;
        if (part === 1 && c.id === "distilled_water") return false;
        if (part === 2 && c.id === "nacl_sample") return false;
        return true;
      }
      if (mode === "syllabus" && (experiment?.id?.startsWith("exp_10") || experiment?.code === "EXP-10")) {
        return ["phenol_sol", "glacial_acetic_acid", "formaldehyde_sol", "hcl_conc"].includes(c.id);
      }
      if (
        mode === "syllabus" &&
        (experiment?.id?.startsWith("exp_11a") ||
          experiment?.id?.includes("polyaniline") ||
          experiment?.id?.includes("pani") ||
          experiment?.code?.replace(/\s+/g, "").toUpperCase() === "EXP-11A")
      ) {
        return ["hcl_1m", "aniline_monomer", "aps_oxidizer"].includes(c.id);
      }
      if (
        mode === "syllabus" &&
        (experiment?.id?.startsWith("exp_11b") ||
          experiment?.id?.includes("composite") ||
          experiment?.id?.includes("fiber") ||
          experiment?.code?.replace(/\s+/g, "").toUpperCase() === "EXP-11B")
      ) {
        return ["epoxy_resin", "epoxy_hardener", "mold_release_wax"].includes(c.id);
      }
      if (mode === "syllabus" && experiment?.required_chemicals) {
        return experiment.required_chemicals.includes(c.id);
      }

      return true;
    })
    .sort((a, b) => {
      const isExp07P2 =
        mode === "syllabus" &&
        experiment?.id?.startsWith("exp_07") &&
        Number(part) === 2;
      if (!isExp07P2) return 0;

      const rank = (c) => {
        const id = (c.id || "").toLowerCase();
        const name = (c.name || "").toLowerCase();
        if (c.category === "titrant" || id.includes("agno3")) return 0;
        if (id.includes("distilled_water") || name.includes("distilled water")) return 1;
        if (c.category === "indicator" || id.includes("chromate") || id.includes("k2cro4")) return 2;
        return 3;
      };
      return rank(a) - rank(b);
    });
  const isExp07Part2 =
    mode === "syllabus" &&
    experiment?.id?.startsWith("exp_07") &&
    Number(part) === 2;

  const orderedChemicals = isExp07Part2
    ? [...visibleChemicals].sort((a, b) => {
        const order = (c) => {
          if (c.id === "agno3_std" || c.category === "titrant") return 0;
          if (c.id === "distilled_water") return 1;
          if (
            c.id === "k2cro4" ||
            c.id?.toLowerCase().includes("chromate") ||
            c.category === "indicator"
          ) {
            return 2;
          }
          return 3;
        };
        return order(a) - order(b);
      })
    : visibleChemicals;

  const visibleApparatus = apparatus.filter((a) => {
    if (mode === "syllabus" && experiment?.required_apparatus) {
      return experiment.required_apparatus.includes(a.id);
    }
    return true;
  });

  if (collapsed) {
    return (
      <button
        onClick={() => setCollapsed(false)}
        className="apple-glass-pill"
        style={{
          position: "fixed",
          left: "12px",
          top: typeof window !== "undefined" && window.innerWidth < 900 ? "104px" : "70px",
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
        <Beaker size={14} color="var(--accent)" />
        <span>Stockroom</span>
        <ChevronRight size={13} />
      </button>
    );
  }

  return (
    <aside className="apple-glass valence-drawer-left">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontSize: "12.5px", fontWeight: 800 }}>Lab Stockroom</div>
          <div style={{ fontSize: "10.5px", color: "var(--text-muted)" }}>
            {mode === "playground" ? "All reagents & tools unlocked" : "Drag bottle or click dose"}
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
          }}
        >
          <ChevronLeft size={14} />
        </button>
      </div>

      <div style={{ display: "flex", background: "var(--pill-bg)", borderRadius: "11px", padding: "3px" }}>
        {[
          { id: "reagents", label: `Chemicals (${visibleChemicals.length})` },
          { id: "apparatus", label: `Apparatus (${visibleApparatus.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              flex: 1,
              border: "none",
              cursor: "pointer",
              padding: "5px 6px",
              borderRadius: "8px",
              fontSize: "11px",
              fontWeight: 700,
              background: tab === t.id ? "var(--glass-bg-strong)" : "transparent",
              color: tab === t.id ? "var(--text-primary)" : "var(--text-muted)",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "reagents" && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "7px",
            background: "var(--pill-bg)",
            borderRadius: "11px",
            padding: "6px 9px",
          }}
        >
          <Search size={12} color="var(--text-muted)" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chemical..."
            style={{
              border: "none",
              background: "transparent",
              color: "var(--text-primary)",
              fontSize: "11.5px",
              outline: "none",
              width: "100%",
            }}
          />
        </div>
      )}

      {mode === "playground" && tab === "reagents" && (
        <div
          style={{
            background: "var(--accent-soft)",
            borderRadius: "11px",
            padding: "6px 9px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "10.5px",
          }}
        >
          <span style={{ fontWeight: 700 }}>Conc:</span>
          <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
            <input
              type="range"
              min="0.01"
              max="0.5"
              step="0.01"
              value={customConc}
              onChange={(e) => onChangeCustomConc(parseFloat(e.target.value))}
              style={{ width: "74px" }}
            />
            <span className="tabular-nums" style={{ fontWeight: 800, color: "var(--accent)" }}>
              {customConc.toFixed(2)} M
            </span>
          </div>
        </div>
      )}

      <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "7px", paddingRight: "2px" }}>
        {tab === "reagents" ? (
          isNoStockroomExp ? (
            <div
              style={{
                padding: "14px 10px",
                borderRadius: "12px",
                background: "var(--pill-bg)",
                border: "1px solid var(--glass-border)",
                fontSize: "10.5px",
                color: "var(--text-muted)",
                lineHeight: 1.45,
                textAlign: "center",
              }}
            >
              {experiment?.id?.startsWith("exp_10") || experiment?.code === "EXP-10"
                ? "No stockroom reagents needed. Measure and pour reagents directly from the benchtop Reagent Rack."
                : experiment?.id?.startsWith("exp_09") || experiment?.code === "EXP-09"
                ? "No stockroom reagents needed. Fill the CuSO₄ electrolyte directly on the Copper Voltameter."
                : "No stockroom reagents needed. Coal sample is added directly on the workbench after weighing the empty crucible."}
            </div>
          ) : (
            visibleChemicals.map((chem) => (
              <ChemicalStockCard
                key={chem.id}
                chem={chem}
                mode={mode}
                experiment={experiment}
                onQuickDispense={onQuickDispense}
                onDragStartChem={onDragStartChem}
                onDragEndChem={onDragEndChem}
              />
            ))
          )
        ) : (
          visibleApparatus.map((item) => (
            <div
              key={item.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px",
                borderRadius: "14px",
                background: "var(--pill-bg)",
                border: "1px solid var(--glass-border)",
              }}
            >
              <ApparatusIcon id={item.id} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: "11.5px", fontWeight: 700 }}>{item.name}</div>
                <p style={{ margin: "2px 0 5px", fontSize: "10px", color: "var(--text-secondary)", lineHeight: 1.3 }}>
                  {item.description}
                </p>
                {mode === "playground" && (
                  <button
                    onClick={() => onSpawnApparatus(item)}
                    style={{
                      border: "none",
                      cursor: "pointer",
                      padding: "3px 9px",
                      borderRadius: "7px",
                      fontSize: "10px",
                      fontWeight: 700,
                      background: "var(--accent)",
                      color: "#0f172a",
                    }}
                  >
                    + Place on Bench
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}