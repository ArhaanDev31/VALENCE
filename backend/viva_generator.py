from typing import List, Dict, Any, Optional
from models import ExperimentRecipe, TelemetryEvent


def build_viva_quiz(
    experiment: ExperimentRecipe,
    telemetry: List[TelemetryEvent],
    recorded_burette_ml: float,
    unknown_conc: float,
    sample_vol_ml: float = 10.0,
    part1_burette_ml: Optional[float] = None,
) -> Dict[str, Any]:
    error_notes = [e.note for e in telemetry if e.is_error and e.note]
    used_chems = sorted({e.chemical_id for e in telemetry if e.chemical_id})

    if experiment.id == "exp_01_edta_hardness":
        v1 = part1_burette_ml if (part1_burette_ml and part1_burette_ml > 0) else 10.0
        m2_edta = round((10.0 * 0.01) / v1, 4)
        true_val = round(unknown_conc * 100.0 * 1000.0, 1)
        student_val = round((recorded_burette_ml * m2_edta * 100.0 * 1000.0) / sample_vol_ml, 1)
        q1 = {
            "id": "q1_calc",
            "tag": "Part II • Total Hardness Calculation",
            "question": f"With standardized {m2_edta:.4f} M EDTA (V1 = {v1:.2f} mL) and Part II reading V2 = {recorded_burette_ml:.2f} mL for 10 mL hard water, what is the Total Hardness in ppm CaCO3?",
            "options": [
                f"{student_val:.1f} ppm",
                f"{round(student_val * 0.5, 1):.1f} ppm",
                f"{round(student_val * 2.0, 1):.1f} ppm",
                f"{round(student_val / 10.0, 1):.1f} ppm",
            ],
            "correct_index": 0,
            "explanation": f"M2 = (10 × 0.01)/{v1:.2f} = {m2_edta:.4f} M; Total Hardness = ({recorded_burette_ml:.2f} × {m2_edta:.4f} × 100 × 1000) / 10 = {student_val:.1f} ppm CaCO3.",
        }
        q2 = {
            "id": "q2_concept",
            "tag": "Part I & II • Buffer & Indicator Principle",
            "question": "Why is Ammonia Buffer (pH 10) added to both ZnSO4 (Part I) and Hard Water (Part II) before Eriochrome Black T?",
            "options": [
                "To keep pH ~10 so EBT forms a distinct wine-red complex with Zn2+/Mg2+ and shifts sharply to sky-blue at equivalence",
                "To oxidize Ca2+ ions into insoluble calcium oxide",
                "To neutralize dissolved nitrogen gas in tap water",
                "To lower the solution pH below 4.0",
            ],
            "correct_index": 0,
            "explanation": "EBT acts as both a pH and metallochromic indicator; pH 10 isolates the 1:1 EDTA metal-chelation color change.",
        }
    elif experiment.id == "exp_02_alkalinity":
        sample_vol_ml = 100.0
        true_val = round(unknown_conc * 50.0 * 1000.0, 1)
        student_val = round((recorded_burette_ml * 0.02 * 50.0 * 1000.0) / sample_vol_ml, 1)
        q1 = {
            "id": "q1_calc",
            "tag": "Total Alkalinity [M] Calculation",
            "question": f"You recorded {recorded_burette_ml:.2f} mL of N/50 (0.02 N) HCl at the Methyl Orange endpoint [M] for 100 mL water. What is the Total Alkalinity?",
            "options": [
                f"{student_val:.1f} ppm",
                f"{round(student_val * 2.0, 1):.1f} ppm",
                f"{round(student_val * 0.5, 1):.1f} ppm",
                f"{round(student_val * 10.0, 1):.1f} ppm",
            ],
            "correct_index": 0,
            "explanation": f"Total Alkalinity = ({recorded_burette_ml:.2f} × 0.02 × 50 × 1000) / 100 = {student_val:.1f} ppm CaCO3.",
        }
        q2 = {
            "id": "q2_concept",
            "tag": "Alkalinity Relation",
            "question": "If Phenolphthalein alkalinity P = 0 (no pink color on adding phenolphthalein), which ion causes the alkalinity?",
            "options": [
                "Only Bicarbonate (HCO3-) alkalinity is present",
                "Only Hydroxide (OH-) alkalinity is present",
                "Equal amounts of OH- and CO3^2- are present",
                "Only Carbonate (CO3^2-) alkalinity is present",
            ],
            "correct_index": 0,
            "explanation": "When P = 0, pH is already below 8.2, meaning all alkalinity is due to HCO3- (= M).",
        }
    elif experiment.id == "exp_03_acetic_ph":
        sample_vol_ml = 30.0
        true_val = round(unknown_conc, 4)
        v_eq = recorded_burette_ml if recorded_burette_ml > 0 else round((unknown_conc * sample_vol_ml) / 0.1, 2)
        student_val = round((v_eq * 0.1) / sample_vol_ml, 4)
        q1 = {
            "id": "q1_calc",
            "tag": "Graph Neutralization & Strength (30 mL CH3COOH)",
            "question": f"From your pH vs. NaOH graph, the steep neutralization jump occurs at V_eq = {v_eq:.2f} mL (0.1 N NaOH) for 30 mL acetic acid. What is the strength (normality) of acetic acid?",
            "options": [
                f"{student_val:.4f} N",
                f"{round(student_val * 2.0, 4):.4f} N",
                f"{round(student_val * 0.5, 4):.4f} N",
                f"{round(student_val * 3.0, 4):.4f} N",
            ],
            "correct_index": 0,
            "explanation": f"Using N1·V1 = N2·V2: N_acid = ({v_eq:.2f} × 0.1) / 30 = {student_val:.4f} N; at V_eq/2, pH = pKa ≈ 4.76 (Ka = 1.74 × 10^-5).",
        }
        q2 = {
            "id": "q2_concept",
            "tag": "Half-Equivalence & pKa Principle",
            "question": "How is the dissociation constant (Ka) of acetic acid determined from the pH titration curve?",
            "options": [
                "Read pH at half the neutralization volume (V_eq / 2), where pH = pKa and Ka = 10^(-pKa)",
                "Divide the initial pH by the final pH above pH 12",
                "Multiply V_eq by the temperature in Kelvin",
                "Read the pH at 0.00 mL before adding any NaOH",
            ],
            "correct_index": 0,
            "explanation": "At V_eq / 2, [CH3COO-] = [CH3COOH], so log10([Salt]/[Acid]) = 0 and pH = pKa.",
        }
    elif experiment.id == "exp_04_conductometry":
        sample_vol_ml = 25.0
        true_val = round(unknown_conc, 4)
        student_val = round((recorded_burette_ml * 0.1) / sample_vol_ml, 4)
        q1 = {
            "id": "q1_calc",
            "tag": "Conductometric Equivalence",
            "question": f"If the V-shaped conductance minimum occurs at {recorded_burette_ml:.2f} mL of 0.1 N NaOH for 25 mL HCl, what is the normality of HCl?",
            "options": [
                f"{student_val:.4f} N",
                f"{round(student_val * 2, 4):.4f} N",
                f"{round(student_val * 0.5, 4):.4f} N",
                f"{round(student_val * 4, 4):.4f} N",
            ],
            "correct_index": 0,
            "explanation": f"N_HCl = ({recorded_burette_ml:.2f} × 0.1) / 25 = {student_val:.4f} N.",
        }
        q2 = {
            "id": "q2_concept",
            "tag": "Ionic Mobility Principle",
            "question": "Why does conductance drop sharply before the equivalence point during HCl vs. NaOH titration?",
            "options": [
                "Fast-moving H+ ions are replaced by slower-moving Na+ ions",
                "NaCl precipitates out of the solution",
                "Water stops conducting electricity upon neutralization",
                "OH- ions neutralize Cl- ions",
            ],
            "correct_index": 0,
            "explanation": "H+ has the highest molar ionic conductivity (~350 S·cm²/mol); replacing it with Na+ (~50) lowers total conductance.",
        }
    elif experiment.id == "exp_05_kmno4_beers_law":
        true_val = round(unknown_conc, 5)
        student_val = round(unknown_conc, 5)
        q1 = {
            "id": "q1_calc",
            "tag": "Colorimetric Verification",
            "question": "At which filter wavelength (λmax) does aqueous KMnO4 exhibit maximum absorbance?",
            "options": [
                "530 nm (Green filter)",
                "400 nm (Violet filter)",
                "660 nm (Red filter)",
                "700 nm (Deep Red filter)",
            ],
            "correct_index": 0,
            "explanation": "Purple KMnO4 absorbs green light strongly at λmax = 530 nm.",
        }
        q2 = {
            "id": "q2_concept",
            "tag": "Beer-Lambert Law",
            "question": "According to Beer-Lambert's law (A = ε·c·l), how does Absorbance relate to Concentration?",
            "options": [
                "Absorbance is directly proportional to concentration for constant path length",
                "Absorbance is inversely proportional to concentration",
                "Absorbance varies exponentially with wavelength",
                "Absorbance equals 100 minus % Transmittance",
            ],
            "correct_index": 0,
            "explanation": "A = log10(I0/I) = ε·c·l, giving a straight line through the origin when plotted against concentration.",
        }
    elif experiment.id == "exp_06_potentiometry_fe2":
        sample_vol_ml = 25.0
        true_val = round(unknown_conc * 55.85, 2)
        student_val = round(((recorded_burette_ml * 0.1) / sample_vol_ml) * 55.85, 2)
        q1 = {
            "id": "q1_calc",
            "tag": "Fe(II) Strength Calculation",
            "question": f"With equivalence at {recorded_burette_ml:.2f} mL of 0.1 N K2Cr2O7 for 25 mL Fe(II) solution (Eq. wt = 55.85), what is the strength in g/L?",
            "options": [
                f"{student_val:.2f} g/L",
                f"{round(student_val * 0.5, 2):.2f} g/L",
                f"{round(student_val * 2.0, 2):.2f} g/L",
                f"{round(student_val / 5.0, 2):.2f} g/L",
            ],
            "correct_index": 0,
            "explanation": f"N_Fe2+ = ({recorded_burette_ml:.2f} × 0.1)/25; Strength = N_Fe2+ × 55.85 = {student_val:.2f} g/L.",
        }
        q2 = {
            "id": "q2_concept",
            "tag": "Electrode Setup",
            "question": "Which electrode acts as the indicator electrode in potentiometric Fe(II) vs. K2Cr2O7 titration?",
            "options": [
                "Bright Platinum (Pt) redox electrode",
                "Glass membrane pH electrode",
                "Silver-Silver Chloride electrode",
                "Zinc amalgam electrode",
            ],
            "correct_index": 0,
            "explanation": "An inert Platinum wire senses the Fe3+/Fe2+ and Cr2O7^2-/Cr3+ Nernst redox potentials against a Calomel reference.",
        }
    elif experiment.id == "exp_07_chloride_mohr":
        sample_vol_ml = 50.0
        true_val = round(unknown_conc * 35.45 * 1000.0, 1)
        net_ml = max(0.0, recorded_burette_ml - 0.2)
        student_val = round((net_ml * 0.02 * 35.45 * 1000.0) / sample_vol_ml, 1)
        q1 = {
            "id": "q1_calc",
            "tag": "Mohr's Chloride Calculation",
            "question": f"With sample reading X = {recorded_burette_ml:.2f} mL and blank Y = 0.20 mL (0.02 N AgNO3, 50 mL water), what is Cl- content in ppm?",
            "options": [
                f"{student_val:.1f} ppm",
                f"{round(student_val * 1.5, 1):.1f} ppm",
                f"{round(student_val * 0.4, 1):.1f} ppm",
                f"{round(student_val * 2.5, 1):.1f} ppm",
            ],
            "correct_index": 0,
            "explanation": f"Chloride = (({recorded_burette_ml:.2f} - 0.20) × 0.02 × 35.45 × 1000) / 50 = {student_val:.1f} ppm.",
        }
        q2 = {
            "id": "q2_concept",
            "tag": "Fractional Precipitation",
            "question": "Why does white AgCl precipitate before reddish-brown Ag2CrO4 in Mohr's method?",
            "options": [
                "AgCl has a lower solubility product threshold than Ag2CrO4, precipitating Cl- first",
                "K2CrO4 is insoluble in neutral water",
                "Ag2CrO4 only forms in strongly acidic medium",
                "Cl- oxidizes chromate ions until exhausted",
            ],
            "correct_index": 0,
            "explanation": "Selective precipitation ensures Ag2CrO4 appears only after virtually all Cl- has precipitated as AgCl.",
        }
    else:
        true_val = 1.0
        student_val = 1.0
        q1 = {
            "id": "q1_calc",
            "tag": "Material & Process Verification",
            "question": f"Which key observation confirms successful completion of {experiment.code}?",
            "options": [
                experiment.formula_hint,
                "Complete dissolution into a clear colorless gas",
                "Drop in temperature below 0°C without cooling",
                "Formation of a bright blue copper-ammonia complex",
            ],
            "correct_index": 0,
            "explanation": f"Confirmed via reaction protocol: {experiment.formula_hint}",
        }
        q2 = {
            "id": "q2_concept",
            "tag": "Engineering Application",
            "question": "Why is this characterization/synthesis important in engineering materials?",
            "options": [
                "It determines purity, thermal/electrical performance, and structural suitability for industrial use",
                "It is only used to measure atmospheric pressure",
                "It converts metals into noble gases",
                "It eliminates the need for quality control",
            ],
            "correct_index": 0,
            "explanation": "Engineering chemistry links molecular structure and composition directly to industrial material performance.",
        }

    if error_notes:
        q3 = {
            "id": "q3_telemetry",
            "tag": "Telemetry Diagnostic • Bench Alert",
            "question": f"Your session logged: '{error_notes[0]}'. How does this impact experimental accuracy?",
            "options": [
                "It shifts the observed endpoint or reaction condition away from true stoichiometric equivalence",
                "It improves precision by doubling the indicator intensity",
                "It has zero effect on calculated results",
                "It reverses the burette graduation scale",
            ],
            "correct_index": 0,
            "explanation": "Deviations from reagent order, pH, or endpoint control skew the measured result.",
        }
    else:
        q3 = {
            "id": "q3_telemetry",
            "tag": f"Clean Protocol • {len(used_chems)} Reagents Tracked",
            "question": "Why should volumetric glassware be rinsed with the respective solution rather than left wet with distilled water?",
            "options": [
                "Residual water dilutes the standard reagent and introduces systematic volume/concentration error",
                "Distilled water reacts violently with borosilicate glass",
                "Rinsing with water permanently alters indicator color",
                "Wet glass decreases the density of aqueous solutions",
            ],
            "correct_index": 0,
            "explanation": "Pre-rinsing prevents dilution errors so exact standard concentrations are maintained.",
        }

    pct_error = round(abs(student_val - true_val) / max(true_val, 1e-6) * 100.0, 2)
    return {
        "experiment_title": experiment.title,
        "true_value": true_val,
        "student_value": student_val,
        "unit": experiment.result_unit,
        "percent_error": pct_error,
        "questions": [q1, q2, q3],
    }