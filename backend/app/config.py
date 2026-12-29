import os
from pathlib import Path
from pydantic import BaseModel

BASE_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BASE_DIR.parent
DATA_DIR = PROJECT_ROOT / "data"

class Settings(BaseModel):
    PROJECT_NAME: str = "CyberFraud Intelligence Platform"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR / 'cyberfraud.db'}")
    DATA_DIR: Path = DATA_DIR
    UPLOAD_DIR: Path = BASE_DIR / "uploads"
    
settings = Settings()
settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
