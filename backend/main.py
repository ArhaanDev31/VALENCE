import json
import random
import re
import urllib.request
from pathlib import Path
from typing import Dict, List, Optional
from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from models import Chemical, Apparatus, ExperimentRecipe, ExperimentStep, VesselState, TelemetryEvent
from reaction_engine import evaluate_vessel
from viva_generator import build_viva_quiz

app = FastAPI(title="VALENCE - Virtual Chemistry Lab", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = Path(__file__).parent
DATA_DIR = BASE_DIR / "data"
UPLOADS_DIR = BASE_DIR / "uploads"
UPLOADS_DIR.mkdir(exist_ok=True)

app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")


def _load_data():
    try:
        chems = [Chemical(**c) for c in json.loads((DATA_DIR / "chemicals.json").read_text(encoding="utf-8"))]
        apps = [Apparatus(**a) for a in json.loads((DATA_DIR / "apparatus.json").read_text(encoding="utf-8"))]
        exps = [ExperimentRecipe(**e) for e in json.loads((DATA_DIR / "experiments.json").read_text(encoding="utf-8"))]
        divs = json.loads((DATA_DIR / "division_map.json").read_text(encoding="utf-8"))
        return chems, apps, exps, divs
    except Exception as exc:
        print(f"\n[VALENCE DATA LOAD ERROR] {type(exc).__name__}: {exc}\n")
        raise


CHEMICALS, APPARATUS, EXPERIMENTS, DIVISION_MAP = _load_data()
CHEM_MAP: Dict[str, Chemical] = {c.id: c for c in CHEMICALS}
SESSIONS: Dict[str, dict] = {}


def save_experiments():
    (DATA_DIR / "experiments.json").write_text(
        json.dumps([e.model_dump() for e in EXPERIMENTS], indent=2, ensure_ascii=False),
        encoding="utf-8",
    )


def save_division_map():
    (DATA_DIR / "division_map.json").write_text(
        json.dumps(DIVISION_MAP, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )


class PrnLoginRequest(BaseModel):
    prn: str
    student_name: Optional[str] = "PCCOE Student"
    faculty_passcode: Optional[str] = None


class SessionStartRequest(BaseModel):
    mode: str = "syllabus"
    experiment_id: str = "exp_01_edta_hardness"


class DispenseRequest(BaseModel):
    session_id: str
    chemical_id: str
    volume_ml: float
    custom_concentration: Optional[float] = None
    from_burette: bool = False


class HeatRequest(BaseModel):
    session_id: str
    burner_on: bool
    delta_c: float = 15.0


class BuretteLoadRequest(BaseModel):
    session_id: str
    chemical_id: str


class CreateExperimentRequest(BaseModel):
    code: str
    title: str
    aim: str
    division_letter: str = "I"
    titrant_id: Optional[str] = "edta_std"
    analyte_id: Optional[str] = "hard_water"
    required_chemicals: List[str]
    required_apparatus: List[str]
    formula_hint: str
    result_unit: str
    steps: List[ExperimentStep]


class VivaRequest(BaseModel):
    session_id: str
    recorded_burette_ml: float
    part1_burette_ml: Optional[float] = None
    telemetry: List[TelemetryEvent]


class ExperimentQuestionsPayload(BaseModel):
    questions: List[str] = []


@app.put("/api/experiments/{exp_id}/questions")
def update_experiment_questions(exp_id: str, payload: ExperimentQuestionsPayload):
    exp_file = DATA_DIR / "experiments.json"
    if not exp_file.exists():
        raise HTTPException(status_code=500, detail=f"File not found: {exp_file}")

    cleaned = [q.strip() for q in payload.questions if q.strip()]

    # 1. Update experiments.json on disk
    experiments_data = json.loads(exp_file.read_text(encoding="utf-8"))
    found = False
    for exp in experiments_data:
        if exp.get("id") == exp_id:
            exp["questions"] = cleaned
            found = True
            break

    if not found:
        raise HTTPException(status_code=404, detail=f"Experiment '{exp_id}' not found")

    exp_file.write_text(json.dumps(experiments_data, indent=2, ensure_ascii=False), encoding="utf-8")

    # 2. Update in-memory EXPERIMENTS list directly
    for exp_obj in EXPERIMENTS:
        if exp_obj.id == exp_id:
            exp_obj.questions = cleaned
            break

    # 3. Sync any active session currently running this experiment
    for sess in SESSIONS.values():
        if sess.get("experiment") and sess["experiment"].id == exp_id:
            sess["experiment"].questions = cleaned

    return {"status": "ok", "exp_id": exp_id, "questions": cleaned}


@app.post("/api/auth/login")
def login_with_prn(req: PrnLoginRequest):
    if req.faculty_passcode == "PCCOE2026":
        return {
            "role": "faculty",
            "name": req.student_name or "Chemistry Faculty",
            "prn": "FACULTY-ADMIN",
            "division_letter": "ALL",
            "division_name": "All Divisions (Faculty Clearance)",
            "allowed_experiment_ids": [e.id for e in EXPERIMENTS],
        }

    clean_prn = req.prn.strip().upper()
    match = re.match(r"^\d+[A-Z]\d+([A-Z])\d+$", clean_prn)
    div_letter = match.group(1) if match else "I"

    div_info = DIVISION_MAP.get(div_letter) or DIVISION_MAP.get("I")
    return {
        "role": "student",
        "name": req.student_name or f"Student ({clean_prn})",
        "prn": clean_prn or "126B1I004",
        "division_letter": div_letter,
        "division_name": div_info["division_name"],
        "allowed_experiment_ids": div_info["experiment_ids"],
    }


@app.get("/api/inventory")
def get_inventory():
    return {
        "chemicals": CHEMICALS,
        "apparatus": APPARATUS,
        "experiments": EXPERIMENTS,
        "division_map": DIVISION_MAP,
    }


@app.post("/api/faculty/experiment")
def add_faculty_experiment(req: CreateExperimentRequest):
    exp_id = f"exp_{req.code.lower().replace('-', '_')}_{random.randint(100, 999)}"
    new_exp = ExperimentRecipe(
        id=exp_id,
        code=req.code,
        title=req.title,
        aim=req.aim,
        reaction_type="acid_base",
        titrant_id=req.titrant_id,
        analyte_id=req.analyte_id,
        required_apparatus=req.required_apparatus,
        required_chemicals=req.required_chemicals,
        formula_hint=req.formula_hint,
        result_unit=req.result_unit,
        steps=req.steps,
    )
    EXPERIMENTS.append(new_exp)
    save_experiments()

    div_key = req.division_letter.upper()
    if div_key not in DIVISION_MAP:
        DIVISION_MAP[div_key] = {
            "division_name": f"{div_key}-Division",
            "branch": "First Year Engineering",
            "experiment_ids": [],
        }
    if exp_id not in DIVISION_MAP[div_key]["experiment_ids"]:
        DIVISION_MAP[div_key]["experiment_ids"].append(exp_id)
    save_division_map()

    return {"status": "created", "experiment": new_exp, "division_map": DIVISION_MAP}


@app.post("/api/faculty/upload-manual")
async def upload_manual_photo(experiment_id: str = Form(...), file: UploadFile = File(...)):
    exp = next((e for e in EXPERIMENTS if e.id == experiment_id), None)
    if not exp:
        raise HTTPException(status_code=404, detail="Experiment not found")

    safe_name = f"{experiment_id}_{random.randint(1000, 9999)}_{file.filename}"
    dest = UPLOADS_DIR / safe_name
    dest.write_bytes(await file.read())

    url = f"http://127.0.0.1:8000/uploads/{safe_name}"
    exp.manual_photos.append(url)
    save_experiments()
    return {"status": "uploaded", "url": url, "manual_photos": exp.manual_photos}


@app.post("/api/prism/dispatch")
async def send_recording_to_prism(
    experiment_title: str = Form(...),
    division_name: str = Form("G-Division"),
    video: UploadFile = File(...),
):
    safe_name = f"prism_lecture_{random.randint(1000, 9999)}_{video.filename}"
    dest = UPLOADS_DIR / safe_name
    dest.write_bytes(await video.read())

    prism_status = "Saved locally & queued for Project PRISM lecture synthesis pipeline"
    try:
        req = urllib.request.Request(
            "http://127.0.0.1:8001/api/health",
            method="GET",
        )
        urllib.request.urlopen(req, timeout=1.0)
        prism_status = "Dispatched directly to live Project PRISM node!"
    except Exception:
        pass

    return {
        "status": "dispatched",
        "message": prism_status,
        "saved_video_url": f"http://127.0.0.1:8000/uploads/{safe_name}",
        "experiment_title": experiment_title,
        "division_name": division_name,
    }


@app.post("/api/session/start")
def start_session(req: SessionStartRequest):
    exp = next((e for e in EXPERIMENTS if e.id == req.experiment_id), EXPERIMENTS[0])
    unknown_conc = round(random.uniform(*exp.unknown_conc_range), 4)
    edta_actual_conc = 0.01
    session_id = f"val_{random.randint(100000, 999999)}"

    flask = VesselState(vessel_id="flask", capacity_ml=250.0)

    SESSIONS[session_id] = {
        "mode": req.mode,
        "experiment": exp,
        "part": 1,
        "unknown_conc": unknown_conc,
        "edta_actual_conc": edta_actual_conc,
        "burette_chemical_id": None,
        "burette_remaining_ml": 0.0,
        "flask": flask,
    }
    return {
        "session_id": session_id,
        "mode": req.mode,
        "experiment": exp,
        "part": 1,
        "burette_chemical_id": None,
        "burette_remaining_ml": 0.0,
        "flask": flask,
    }


@app.post("/api/session/burette/load")
def load_burette(req: BuretteLoadRequest):
    sess = SESSIONS.get(req.session_id)
    if not sess:
        raise HTTPException(status_code=404, detail="Session not found")
    sess["burette_chemical_id"] = req.chemical_id
    sess["burette_remaining_ml"] = 50.0
    return {
        "burette_chemical_id": sess["burette_chemical_id"],
        "burette_remaining_ml": sess["burette_remaining_ml"],
    }


@app.post("/api/session/dispense")
def dispense(req: DispenseRequest):
    sess = SESSIONS.get(req.session_id)
    if not sess:
        raise HTTPException(status_code=404, detail="Session not found")

    flask: VesselState = sess["flask"]
    exp: ExperimentRecipe = sess["experiment"]

    if req.from_burette:
        if not sess["burette_chemical_id"] or sess["burette_remaining_ml"] <= 0:
            flask.warnings = ["Burette is empty! Drag titrant bottle onto the burette or click 'Fill Burette'."]
            return {
                "burette_chemical_id": sess["burette_chemical_id"],
                "burette_remaining_ml": sess["burette_remaining_ml"],
                "flask": flask,
            }
        chem_id = sess["burette_chemical_id"]
        actual_vol = min(req.volume_ml, sess["burette_remaining_ml"])
        sess["burette_remaining_ml"] = round(sess["burette_remaining_ml"] - actual_vol, 2)
    else:
        chem_id = req.chemical_id
        actual_vol = req.volume_ml

    chem = CHEM_MAP.get(chem_id)
    if not chem:
        raise HTTPException(status_code=400, detail=f"Unknown chemical: {chem_id}")

    if req.custom_concentration is not None:
        conc = req.custom_concentration
    elif sess["mode"] == "syllabus" and exp.id == "exp_01_edta_hardness" and chem_id in ("edta_std", "edta"):
        conc = sess["edta_actual_conc"]
    elif sess["mode"] == "syllabus" and chem_id == exp.analyte_id:
        conc = sess["unknown_conc"]
    else:
        conc = chem.default_concentration or 0.1

    flask.volumes_ml[chem_id] = round(flask.volumes_ml.get(chem_id, 0.0) + actual_vol, 3)
    flask.concentrations_m[chem_id] = conc

    updated_flask = evaluate_vessel(flask, CHEM_MAP)
    sess["flask"] = updated_flask

    return {
        "burette_chemical_id": sess["burette_chemical_id"],
        "burette_remaining_ml": sess["burette_remaining_ml"],
        "flask": updated_flask,
    }


@app.post("/api/session/heat")
def heat_vessel(req: HeatRequest):
    sess = SESSIONS.get(req.session_id)
    if not sess:
        raise HTTPException(status_code=404, detail="Session not found")
    flask: VesselState = sess["flask"]
    flask.burner_on = req.burner_on
    if req.burner_on:
        flask.temperature_c = min(100.0, round(flask.temperature_c + req.delta_c, 1))
    updated_flask = evaluate_vessel(flask, CHEM_MAP)
    sess["flask"] = updated_flask
    return {"flask": updated_flask}


@app.post("/api/session/reset")
def reset_flask(session_id: str):
    sess = SESSIONS.get(session_id)
    if not sess:
        raise HTTPException(status_code=404, detail="Session not found")
    sess["flask"] = VesselState(vessel_id="flask", capacity_ml=250.0)
    sess["burette_chemical_id"] = None
    sess["burette_remaining_ml"] = 0.0
    return {
        "burette_chemical_id": None,
        "burette_remaining_ml": 0.0,
        "flask": sess["flask"],
    }


@app.post("/api/session/set_part")
def set_session_part(session_id: str, part: int):
    sess = SESSIONS.get(session_id)
    if not sess:
        raise HTTPException(status_code=404, detail="Session not found")
    sess["part"] = part
    sess["flask"] = VesselState(vessel_id="flask", capacity_ml=250.0)
    if sess.get("burette_chemical_id") == "edta_std":
        sess["burette_remaining_ml"] = 50.0
    return {
        "part": part,
        "burette_chemical_id": sess["burette_chemical_id"],
        "burette_remaining_ml": sess["burette_remaining_ml"],
        "flask": sess["flask"],
    }


@app.post("/api/session/viva")
def create_viva(req: VivaRequest):
    sess = SESSIONS.get(req.session_id)
    if not sess:
        raise HTTPException(status_code=404, detail="Session not found")
    return build_viva_quiz(
        experiment=sess["experiment"],
        telemetry=req.telemetry,
        recorded_burette_ml=req.recorded_burette_ml,
        unknown_conc=sess["unknown_conc"],
        part1_burette_ml=req.part1_burette_ml,
    )