from typing import Dict, List, Optional, Tuple
from pydantic import BaseModel, Field


class Chemical(BaseModel):
    id: str
    name: str
    formula: str
    category: str
    default_concentration: float = 0.1
    unit: str = "M"
    rgba: str = "rgba(224, 242, 254, 0.25)"
    ph_default: float = 7.0
    molar_conductivity: float = 100.0
    bottle_glass: str = "clear"
    ions: List[str] = Field(default_factory=list)
    hazard: str = "None"
    description: str = ""


class Apparatus(BaseModel):
    id: str
    name: str
    category: str = "glassware"
    capacity_ml: Optional[float] = None
    description: str = ""


class ExperimentStep(BaseModel):
    step_no: int
    instruction: str
    required_chemical: Optional[str] = None
    min_volume_ml: float = 0.0


class ExperimentRecipe(BaseModel):
    id: str
    code: str
    title: str
    aim: str
    reaction_type: str = "complexometric"
    titrant_id: Optional[str] = None
    analyte_id: Optional[str] = None
    unknown_conc_range: Tuple[float, float] = (0.0065, 0.0115)
    required_apparatus: List[str] = Field(default_factory=list)
    required_chemicals: List[str] = Field(default_factory=list)
    formula_hint: str = ""
    result_unit: str = "ppm CaCO3"
    manual_photos: List[str] = Field(default_factory=list)
    questions: List[str] = Field(default_factory=list)
    steps: List[ExperimentStep] = Field(default_factory=list)


class VesselState(BaseModel):
    vessel_id: str = "flask"
    capacity_ml: float = 250.0
    current_volume_ml: float = 0.0
    volumes_ml: Dict[str, float] = Field(default_factory=dict)
    concentrations_m: Dict[str, float] = Field(default_factory=dict)
    ph: Optional[float] = None
    temperature_c: float = 25.0
    burner_on: bool = False
    conductance_ms: float = 0.05
    emf_mv: float = 240.0
    absorbance: float = 0.0
    deposited_mass_g: float = 0.0
    liquid_rgba: str = "rgba(225, 244, 255, 0.10)"
    precipitate: Optional[str] = None
    precipitate_rgba: Optional[str] = None
    warnings: List[str] = Field(default_factory=list)
    reaction_log: List[str] = Field(default_factory=list)


class TelemetryEvent(BaseModel):
    timestamp_sec: float
    action: str
    chemical_id: Optional[str] = None
    volume_ml: Optional[float] = None
    vessel_id: str = "flask"
    is_error: bool = False
    note: Optional[str] = None