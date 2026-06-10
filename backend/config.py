"""Centralised settings loaded from environment / .env (pydantic-settings)."""
import os
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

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
    def _normalise_db_url(cls, v: str) -> str:
        # Managed Postgres providers (Neon/Render/Heroku/etc.) hand out a bare
        # `postgres://` or `postgresql://` URL. Our async engine needs the
        # asyncpg driver scheme, so normalise it here.
        if v.startswith("postgres://"):
            v = "postgresql+asyncpg://" + v[len("postgres://"):]
        elif v.startswith("postgresql://"):
            v = "postgresql+asyncpg://" + v[len("postgresql://"):]
        # asyncpg rejects libpq-only query params such as `sslmode` and
        # `channel_binding` (Neon appends these). TLS is negotiated through
        # connect_args instead, so strip them to avoid "unexpected keyword
        # argument" errors at connect time.
        parts = urlsplit(v)
        if parts.query:
            kept = [
                (k, val)
                for k, val in parse_qsl(parts.query, keep_blank_values=True)
                if k not in {"sslmode", "channel_binding"}
            ]
            v = urlunsplit(parts._replace(query=urlencode(kept)))
        return v

    @property
    def db_connect_args(self) -> dict:
        """asyncpg connect args. Enable TLS for remote managed databases and
        disable prepared-statement caching so the URL also works through a
        connection pooler (e.g. Neon's pgBouncer endpoint)."""
        host = (urlsplit(self.DATABASE_URL).hostname or "").lower()
        if host in {"", "localhost", "127.0.0.1"}:
            return {}
        return {"ssl": True, "statement_cache_size": 0}

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def ml_model_path(self) -> str:
        return self.ML_MODEL_PATH or _DEFAULT_MODEL


settings = Settings()
