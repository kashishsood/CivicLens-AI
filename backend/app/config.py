import os
from typing import List, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "CivicLens AI"
    ENV: str = "development"
    LOG_LEVEL: str = "INFO"
    SECRET_KEY: str = "civiclens-super-secret-key-change-in-production-2026!"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    ALGORITHM: str = "HS256"

    # Database
    POSTGRES_USER: str = "civiclens"
    POSTGRES_PASSWORD: str = "civiclens_pass"
    POSTGRES_DB: str = "civiclens_db"
    POSTGRES_HOST: str = "db"
    POSTGRES_PORT: int = 5432
    DATABASE_URL: Optional[str] = None
    LOCAL_DATABASE_URL: Optional[str] = None

    # Storage
    UPLOAD_DIR: str = "uploads"
    STATIC_URL_PREFIX: str = "/static/uploads"

    # AI / Model Config
    MODEL_PATH: str = "models/best.pt"
    FALLBACK_MODEL_PATH: str = "yolo11n.pt"
    CONFIDENCE_THRESHOLD: float = 0.35

    # Base severity risk scores per issue class
    CLASS_BASE_RISK: dict[str, float] = {
        "pothole": 0.80,
        "drainage_issue": 0.85,
        "road_crack": 0.60,
        "damaged_streetlight": 0.50,
        "garbage": 0.40,
        "unverified": 0.30,
    }

    # Urgency multiplier for priority score
    CLASS_URGENCY: dict[str, float] = {
        "drainage_issue": 1.0,
        "damaged_streetlight": 0.9,
        "pothole": 0.8,
        "road_crack": 0.6,
        "garbage": 0.5,
        "unverified": 0.3,
    }

    # Severity Weights
    SEVERITY_WEIGHT_AREA: float = 0.45
    SEVERITY_WEIGHT_INSTANCES: float = 0.20
    SEVERITY_WEIGHT_CONFIDENCE: float = 0.15
    SEVERITY_WEIGHT_RISK: float = 0.20

    # Duplicate Thresholds
    DUPLICATE_RADIUS_M: float = 50.0
    SIMILAR_RADIUS_M: float = 15.0
    COSINE_SIMILARITY_THRESHOLD: float = 0.80
    PHASH_DISTANCE_THRESHOLD: int = 10
    USE_DEEP_EMBEDDINGS: bool = False
    DEMO_MODE: bool = False
    PHASH_DISTANCE_THRESHOLD: int = 10

    # Priority Weights
    WEIGHT_SEVERITY: float = 0.40
    WEIGHT_PUBLIC_IMPACT: float = 0.20
    WEIGHT_FREQUENCY: float = 0.20
    WEIGHT_AGE: float = 0.10
    WEIGHT_URGENCY: float = 0.10

    # OSM Overpass
    OSM_OVERPASS_URL: str = "https://overpass-api.de/api/interpreter"
    OSM_TIMEOUT_SECONDS: float = 5.0

    # City Center default
    CITY_CENTER_LAT: float = 37.7749
    CITY_CENTER_LON: float = -122.4194

    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    ]

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    def get_database_url(self) -> str:
        if self.DATABASE_URL:
            return self.DATABASE_URL
        return f"postgresql+psycopg2://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}@{self.POSTGRES_HOST}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"


settings = Settings()
