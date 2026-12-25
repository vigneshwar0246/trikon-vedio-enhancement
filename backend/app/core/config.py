"""Environment-based application configuration."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

PROJECT_ROOT = Path(__file__).resolve().parents[3]
load_dotenv(PROJECT_ROOT / ".env", override=False)


def _path_from_env(name: str, default: str) -> Path:
    path = Path(os.getenv(name, default)).expanduser()
    return path if path.is_absolute() else (PROJECT_ROOT / path).resolve()


def _csv_env(name: str, default: str) -> tuple[str, ...]:
    return tuple(value.strip() for value in os.getenv(name, default).split(",") if value.strip())


@dataclass(frozen=True)
class Settings:
    app_name: str
    app_version: str
    environment: str
    host: str
    port: int
    allowed_origins: tuple[str, ...]
    device_preference: str
    model_dir: Path
    upload_dir: Path
    frames_dir: Path
    audio_dir: Path
    enhanced_frames_dir: Path
    output_dir: Path
    temp_dir: Path
    logs_dir: Path
    log_level: str

    @classmethod
    def from_environment(cls) -> "Settings":
        storage = _path_from_env("STORAGE_DIR", "storage")
        return cls(
            app_name=os.getenv("APP_NAME", "AI Video Enhancement & Modification"),
            app_version=os.getenv("APP_VERSION", "0.1.0"),
            environment=os.getenv("APP_ENV", "development"),
            host=os.getenv("BACKEND_HOST", "127.0.0.1"),
            port=int(os.getenv("BACKEND_PORT", "8000")),
            allowed_origins=_csv_env("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"),
            device_preference=os.getenv("DEVICE_PREFERENCE", "auto").lower(),
            model_dir=_path_from_env("MODEL_DIR", "models/weights"),
            upload_dir=_path_from_env("UPLOAD_DIR", str(storage / "uploads")),
            frames_dir=_path_from_env("FRAMES_DIR", str(storage / "frames")),
            audio_dir=_path_from_env("AUDIO_DIR", str(storage / "audio")),
            enhanced_frames_dir=_path_from_env("ENHANCED_FRAMES_DIR", str(storage / "enhanced_frames")),
            output_dir=_path_from_env("OUTPUT_DIR", str(storage / "outputs")),
            temp_dir=_path_from_env("TEMP_DIR", str(storage / "temp")),
            logs_dir=_path_from_env("LOGS_DIR", str(storage / "logs")),
            log_level=os.getenv("LOG_LEVEL", "INFO").upper(),
        )

    def ensure_storage_directories(self) -> None:
        for path in (
            self.model_dir, self.upload_dir, self.frames_dir, self.audio_dir,
            self.enhanced_frames_dir, self.output_dir, self.temp_dir, self.logs_dir,
        ):
            path.mkdir(parents=True, exist_ok=True)


settings = Settings.from_environment()
