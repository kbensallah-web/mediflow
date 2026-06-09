"""Centralised settings loaded from environment / .env (pydantic-settings)."""
import os
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
_DEFAULT_MODEL = os.path.abspath(os.path.join(_BACKEND_DIR, "..", "ml", "saved", "triage_model.pkl"))


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=os.path.join(_BACKEND_DIR, ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    DATABASE_URL: str = "postgresql+asyncpg://mediflow:mediflow@localhost:5433/mediflow"
    SECRET_KEY: str = "change-me"
    CORS_ORIGINS: str = "http://localhost:5173"
    ML_MODEL_PATH: str = ""

    @field_validator("DATABASE_URL")
    @classmethod
    def _force_asyncpg_driver(cls, v: str) -> str:
        # Managed Postgres providers (Render/Heroku/etc.) hand out a bare
        # `postgres://` or `postgresql://` URL. Our async engine needs the
        # asyncpg driver scheme, so normalise it here.
        if v.startswith("postgres://"):
            v = "postgresql+asyncpg://" + v[len("postgres://"):]
        elif v.startswith("postgresql://"):
            v = "postgresql+asyncpg://" + v[len("postgresql://"):]
        return v

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def ml_model_path(self) -> str:
        return self.ML_MODEL_PATH or _DEFAULT_MODEL


settings = Settings()
