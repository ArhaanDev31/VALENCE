import math
from typing import Dict, List, Set
from models import Chemical, VesselState

PRECIPITATE_TABLE = {
    frozenset(["Ag+", "Cl-"]): ("AgCl (s)", "rgba(248, 250, 252, 0.90)", "Curdy white AgCl precipitate formed."),
    frozenset(["Ag+", "CrO4^2-"]): ("Ag2CrO4 (s)", "rgba(182, 42, 32, 0.88)", "Brick-red Silver Chromate (Ag2CrO4) precipitate formed."),
    frozenset(["Ba2+", "SO4^2-"]): ("BaSO4 (s)", "rgba(255, 255, 255, 0.92)", "Dense white Barium Sulfate (BaSO4) precipitate formed."),
    frozenset(["Ca2+", "CO3^2-"]): ("CaCO3 (s)", "rgba(245, 247, 250, 0.86)", "White Calcium Carbonate (CaCO3) turbidity formed."),
}

INERT_PAIR_EXPLANATIONS = {
    frozenset(["k2cro4_ind", "cl2_water"]): (
        "No chemical reaction: Cr(VI) in K2CrO4 is already in its highest +6 oxidation state, "
        "so aqueous Cl2 cannot oxidize it further."
    ),
}


def parse_rgba(rgba_str: str) -> List[float]:
    inside = rgba_str.strip().removeprefix("rgba(").removesuffix(")")
    parts = [float(x.strip()) for x in inside.split(",")]
    return parts if len(parts) == 4 else [220.0, 240.0, 255.0, 0.15]


def blend_solution_colors(vessel: VesselState, chem_map: Dict[str, Chemical]) -> str:
    total_w = 0.0
    r_acc, g_acc, b_acc, a_acc = 0.0, 0.0, 0.0, 0.0
    for cid, vol in vessel.volumes_ml.items():
        if vol <= 0 or cid not in chem_map:
            continue
        r, g, b, a = parse_rgba(chem_map[cid].rgba)
        boost = 18.0 if chem_map[cid].category in ("indicator", "oxidizer") else 1.0
        w = vol * boost
        r_acc += r * w
        g_acc += g * w
        b_acc += b * w
        a_acc += a * w
        total_w += w
    if total_w == 0:
        return "rgba(225, 244, 255, 0.10)"
    return (
        f"rgba({int(min(255, r_acc/total_w))}, "
        f"{int(min(255, g_acc/total_w))}, "
        f"{int(min(255, b_acc/total_w))}, "
        f"{round(min(0.92, max(0.16, a_acc/total_w)), 2)})"
    )


def evaluate_vessel(vessel: VesselState, chem_map: Dict[str, Chemical]) -> VesselState:
    vols = vessel.volumes_ml
    concs = vessel.concentrations_m
    warnings: List[str] = []
    logs: List[str] = []
    precipitate = None
    precipitate_rgba = None

    total_vol = sum(vols.values())
    vessel.current_volume_ml = round(total_vol, 2)
    if total_vol <= 0:
        vessel.ph = None
        vessel.conductance_ms = 0.05
        vessel.emf_mv = 240.0
        vessel.absorbance = 0.0
        vessel.liquid_rgba = "rgba(225, 244, 255, 0.10)"
        vessel.precipitate = None
        vessel.warnings = []
        vessel.reaction_log = []
        return vessel

    def mmol(cid: str) -> float:
        return vols.get(cid, 0.0) * concs.get(cid, 0.0)

    present_ids = [cid for cid, v in vols.items() if v > 0]
    present_ions: Set[str] = set()
    for cid in present_ids:
        if cid in chem_map:
            present_ions.update(chem_map[cid].ions)

    # 1. Strong Acid / Base & General pH Calculation
    h_mmol = mmol("hcl_n50") + mmol("hcl_unk") + 2.0 * mmol("h2so4_dil")
    oh_mmol = mmol("naoh_std") + mmol("alkaline_water") + (0.04 * vols.get("nh4_buffer", 0.0))
    net_h_m = (h_mmol - oh_mmol) / total_vol

    if net_h_m > 1e-6:
        ph = max(0.5, -math.log10(net_h_m))
    elif net_h_m < -1e-6:
        poh = max(0.5, -math.log10(abs(net_h_m)))
        ph = min(13.8, 14.0 - poh)
    else:
        ph = 7.0

    # EXP-03 Weak Acid (Acetic Acid, pKa = 4.76) vs Strong Base (NaOH) Titration Curve
    if vols.get("ch3cooh_unk", 0) > 0:
        va_ma = mmol("ch3cooh_unk")
        vb_mb = mmol("naoh_std")
        ka = 1.75e-5
        pka = 4.76
        c_acid_init = va_ma / total_vol

        if vb_mb <= 1e-6:
            h_weak = math.sqrt(max(1e-12, ka * c_acid_init))
            ph = max(2.4, -math.log10(h_weak))
            logs.append(f"Initial weak acid pH = {ph:.2f} (30 mL CH3COOH).")
        elif vb_mb < va_ma * 0.985:
            ratio = vb_mb / max(1e-6, va_ma - vb_mb)
            ph = max(2.90, min(7.40, pka + math.log10(ratio)))
            if abs(vb_mb - 0.5 * va_ma) <= va_ma * 0.04:
                logs.append(f"Half-equivalence region: pH ≈ pKa = {ph:.2f}.")
            else:
                logs.append(f"Acetate buffer region active: pH = {ph:.2f}.")
        elif vb_mb <= va_ma * 1.015:
            # Steep S-curve jump at equivalence point (hydrolysis of CH3COONa)
            frac = (vb_mb - va_ma * 0.985) / max(1e-6, va_ma * 0.03)
            ph = 7.40 + frac * 2.60
            logs.append(f"Neutralization jump! Equivalence pH ≈ {ph:.2f}.")
        else:
            excess_oh_m = (vb_mb - va_ma) / total_vol
            poh = max(0.5, -math.log10(max(1e-7, excess_oh_m)))
            ph = min(13.4, max(10.1, 14.0 - poh))
            logs.append(f"Post-neutralization excess NaOH: pH = {ph:.2f}.")

    # EXP-02 Two-Stage Alkalinity (100 mL Alkaline Water vs N/50 HCl: [P] at 40% neutralization, [M] at 100%)
    if vols.get("alkaline_water", 0) > 0:
        alk_meq = mmol("alkaline_water")
        acid_meq = mmol("hcl_n50")
        if acid_meq < alk_meq * 0.40:
            ph = 9.6 - (acid_meq / max(1e-6, alk_meq * 0.40)) * 1.4
        elif acid_meq < alk_meq:
            ph = 8.0 - ((acid_meq - alk_meq * 0.40) / max(1e-6, alk_meq * 0.60)) * 4.4
            logs.append("Phenolphthalein endpoint [P] passed (colorless). Add Methyl Orange to find [M].")
        else:
            ph = 3.2
            logs.append("Methyl Orange endpoint [M] reached (sharp red)!")

    if vols.get("nh4_buffer", 0.0) >= 1.5 and vols.get("hcl_unk", 0.0) == 0:
        ph = 10.0

    rgba = blend_solution_colors(vessel, chem_map)

    # 2. EXP-01 Complexometric Titration (EDTA + ZnSO4 [10.0 mL std] or Hard Water + Buffer pH 10 + EBT)
    has_zn = vols.get("znso4_std", 0) > 0
    has_hw = vols.get("hard_water", 0) > 0
    if has_zn or has_hw:
        analyte_id = "znso4_std" if has_zn else "hard_water"
        ion_label = "Zn2+" if has_zn else "Ca2+/Mg2+"
        v_a = vols.get(analyte_id, 0)
        m_a = concs.get(analyte_id, 0.01)
        v_edta = vols.get("edta_std", 0)
        m_edta = concs.get("edta_std", 0.01)
        has_ebt = vols.get("ebt", 0) > 0.04
        has_buf = vols.get("nh4_buffer", 0) > 0.5

        if has_buf:
            ph = 10.0

        mmol_metal = round(v_a * m_a, 5)
        mmol_edta = round(v_edta * m_edta, 5)

        if has_ebt:
            if not has_buf:
                warnings.append("Add 5.0 mL Buffer solution (pH 10) for sharp EBT complexation!")
                rgba = "rgba(190, 24, 93, 0.58)"
            elif mmol_edta < mmol_metal * 0.92:
                rgba = "rgba(185, 28, 72, 0.78)"
                logs.append(f"Wine-red [{ion_label}–EBT] complex formed at pH 10.")
            elif mmol_edta < mmol_metal:
                rgba = "rgba(147, 51, 234, 0.74)"
                logs.append("Near endpoint: mixed wine-red / violet transition.")
            else:
                rgba = "rgba(14, 165, 233, 0.76)"
                logs.append(f"Endpoint reached at {v_edta:.2f} mL: pure sky-blue free EBT ({ion_label} chelated).")

    # 3. EXP-07 Mohr's Chloride Precipitation (Sample X mL + Blank Y mL)
    m_cl = mmol("nacl_sample")
    m_ag = mmol("agno3_std")
    if m_ag > 0 and vols.get("k2cro4_ind", 0.0) >= 0.2:
        if m_cl > 0:
            precipitate = "AgCl (s)"
            precipitate_rgba = "rgba(248, 250, 252, 0.90)"
            if m_ag < m_cl:
                rgba = "rgba(255, 224, 35, 0.84)"
                logs.append("White AgCl precipitating; yellow CrO4^2- remains in solution.")
            elif m_ag <= m_cl + 0.008:
                rgba = "rgba(218, 92, 58, 0.84)"
                precipitate = "AgCl + Ag2CrO4 (s)"
                precipitate_rgba = "rgba(195, 55, 42, 0.88)"
                logs.append("Mohr's sample endpoint [X] reached! Reddish-brown Ag2CrO4 tinge.")
            else:
                rgba = "rgba(182, 42, 32, 0.90)"
                warnings.append("Endpoint overshot: excess reddish-brown Ag2CrO4 formed.")
        else:
            if m_ag < 0.004:
                rgba = "rgba(255, 224, 35, 0.84)"
                logs.append("Blank titration: yellow chromate solution.")
            else:
                rgba = "rgba(218, 92, 58, 0.84)"
                precipitate = "Ag2CrO4 (s)"
                precipitate_rgba = "rgba(195, 55, 42, 0.88)"
                logs.append("Blank endpoint [Y] reached! Reddish-brown Ag2CrO4 formed.")

    # 4. Acid-Base Indicators (EXP-02 Phenolphthalein & Methyl Orange)
    if vols.get("phenolphthalein", 0.0) >= 0.05 and vols.get("methyl_orange", 0.0) < 0.05:
        rgba = "rgba(236, 48, 148, 0.74)" if ph >= 8.2 else "rgba(235, 245, 255, 0.16)"
    if vols.get("methyl_orange", 0.0) >= 0.05:
        if ph <= 3.4:
            rgba = "rgba(225, 38, 52, 0.86)"
        elif ph < 4.4:
            rgba = "rgba(245, 95, 35, 0.84)"
        else:
            rgba = "rgba(255, 195, 15, 0.84)"

    # 5. EXP-06 Potentiometric Fe(II) vs K2Cr2O7 Redox EMF (mV)
    m_fe2 = mmol("fe2_sample")
    m_cr = mmol("k2cr2o7_std")
    emf_mv = 240.0
    if m_fe2 > 0:
        ratio = m_cr / max(m_fe2, 1e-6)
        if ratio < 0.98:
            emf_mv = 680.0 + 59.0 * math.log10(max(0.02, ratio / (1.0 - ratio)))
            rgba = "rgba(167, 243, 208, 0.48)"
            logs.append(f"Fe2+/Fe3+ Nernst potential = {emf_mv:.0f} mV.")
        elif ratio <= 1.03:
            emf_mv = 1040.0
            rgba = "rgba(251, 146, 60, 0.65)"
            logs.append("Potentiometric equivalence jump reached (~1040 mV)!")
        else:
            emf_mv = 1280.0
            rgba = "rgba(249, 115, 22, 0.85)"

    # 6. EXP-05 Beer-Lambert Colorimetry (KMnO4 at λmax = 530 nm)
    m_kmno4 = mmol("kmno4_std") + mmol("kmno4_unk")
    conc_kmno4 = m_kmno4 / total_vol
    absorbance = round(min(2.0, conc_kmno4 * 82.0), 3)
    if m_kmno4 > 0:
        pct_t = round(100.0 * (10 ** (-absorbance)), 1)
        logs.append(f"λmax 530 nm: Absorbance (A) = {absorbance:.3f} | %T = {pct_t}% (C = {conc_kmno4:.4f} M).")

    # 7. EXP-08 Coal, EXP-09 Copper ECE, EXP-10 Bakelite, EXP-11A PANI, EXP-11B Composite
    if vols.get("coal_sample", 0.0) > 0:
        precipitate = "Coal / Ash Residue"
        precipitate_rgba = "rgba(148, 163, 184, 0.85)" if vessel.temperature_c >= 90 else "rgba(30, 41, 59, 0.95)"
        if vessel.temperature_c >= 90:
            logs.append("Thermal ignition (>90°C): Moisture & volatile matter expelled; ash residue remains.")
        else:
            logs.append("Coal sample weighed. Ignite Bunsen burner above 90°C for proximate analysis.")

    if vols.get("cuso4_bath", 0.0) > 0:
        vessel.deposited_mass_g = round(0.000329 * 1.0 * 900.0, 4)
        logs.append(f"CuSO4 bath ready (1.0 A × 900 s => ~{vessel.deposited_mass_g} g Cu, Z = 0.000329 g/C).")

    if vols.get("phenol_sol", 0.0) > 0 and vols.get("formaldehyde_sol", 0.0) > 0:
        if vols.get("hcl_conc", 0.0) > 0:
            rgba = "rgba(244, 114, 182, 0.90)"
            precipitate = "Pink Bakelite Resin Mass (s)"
            precipitate_rgba = "rgba(236, 72, 153, 0.94)"
            logs.append("Exothermic condensation complete: Large pink Phenol-Formaldehyde (Bakelite) mass formed!")
        else:
            logs.append("Add Conc. HCl slowly down the wall with continuous stirring to form pink Bakelite.")

    if vols.get("aniline_monomer", 0.0) > 0 and vols.get("hcl_1m", 0.0) > 0:
        if vols.get("aps_oxidizer", 0.0) > 0:
            rgba = "rgba(6, 95, 70, 0.90)"
            precipitate = "Emeraldine Salt PANI (s)"
            precipitate_rgba = "rgba(4, 120, 87, 0.94)"
            logs.append("Dark emerald-green conducting Polyaniline (PANI) precipitated at 0–5°C!")
        else:
            logs.append("Aniline-HCl formed. Add Ammonium Persulfate (APS) dropwise to polymerize.")

    if vols.get("natural_fiber_mat", 0.0) > 0:
        precipitate = "Natural Fiber Composite"
        precipitate_rgba = "rgba(180, 83, 9, 0.88)"
        if vols.get("epoxy_resin", 0.0) > 0 and vessel.temperature_c >= 60:
            logs.append("Natural fiber reinforced epoxy composite thermally cured at 60°C!")
        else:
            logs.append("Wet natural fibers with 10:1 Epoxy-Hardener and heat to 60°C to cure.")

    # 8. Tier-2 General Playground Ion & Inert Solver
    chem_set = frozenset(present_ids)
    for pair, explanation in INERT_PAIR_EXPLANATIONS.items():
        if pair.issubset(chem_set):
            logs.append(explanation)

    if precipitate is None:
        for ion_pair, (p_formula, p_rgba, p_desc) in PRECIPITATE_TABLE.items():
            if ion_pair.issubset(present_ions):
                precipitate = p_formula
                precipitate_rgba = p_rgba
                logs.append(p_desc)
                break

    # Conductance (V-shaped curve for EXP-04 HCl + NaOH)
    h_conc = max(0.0, (mmol("hcl_unk") - mmol("naoh_std")) / total_vol)
    oh_conc = max(0.0, (mmol("naoh_std") - mmol("hcl_unk")) / total_vol)
    salt_conc = min(mmol("hcl_unk"), mmol("naoh_std")) / total_vol
    if mmol("hcl_unk") > 0:
        conductance = round(0.4 + h_conc * 350.0 + oh_conc * 198.0 + salt_conc * 126.0, 2)
    else:
        ionic_strength = sum(vols.get(c, 0) * concs.get(c, 0) for c in present_ids) / total_vol
        conductance = round(0.06 + ionic_strength * 42.0 + (2.8 if vols.get("aniline_monomer", 0) > 0 else 0.0), 2)

    vessel.ph = round(ph, 2)
    vessel.conductance_ms = conductance
    vessel.emf_mv = round(emf_mv, 1)
    vessel.absorbance = absorbance
    vessel.liquid_rgba = rgba
    vessel.precipitate = precipitate
    vessel.precipitate_rgba = precipitate_rgba
    vessel.warnings = warnings
    vessel.reaction_log = logs
    return vessel