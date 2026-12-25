from pathlib import Path

from fastapi.testclient import TestClient

from app.core.config import Settings, settings
from app.core.hardware import get_hardware_info
from app.main import app


def test_app_startup_creates_storage_directories(tmp_path: Path, monkeypatch) -> None:
    paths = [tmp_path / name for name in ("models", "uploads", "frames", "audio", "enhanced", "outputs", "temp", "logs")]
    test_settings = Settings("test", "0.1", "test", "127.0.0.1", 8000, (), "auto", *paths, "INFO")
    monkeypatch.setattr("app.main.settings", test_settings)
    with TestClient(app):
        assert all(path.is_dir() for path in paths)


def test_health_endpoint() -> None:
    with TestClient(app) as client:
        response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json()["success"] is True
    assert response.json()["data"]["status"] == "ok"


def test_hardware_endpoint_has_expected_sections() -> None:
    with TestClient(app) as client:
        response = client.get("/api/v1/system/hardware")
    assert response.status_code == 200
    data = response.json()["data"]
    assert {"operating_system", "python", "cpu", "memory", "gpu", "pytorch", "media", "storage"} <= data.keys()


def test_configuration_defaults_are_project_relative() -> None:
    assert settings.port > 0
    assert settings.upload_dir.is_absolute()
    assert settings.output_dir.is_absolute()
    assert settings.device_preference in {"auto", "cpu", "cuda"}


def test_ffmpeg_and_ffprobe_detection() -> None:
    info = get_hardware_info()["media"]
    assert isinstance(info["ffmpeg"]["available"], bool)
    assert isinstance(info["ffprobe"]["available"], bool)


def test_cuda_unavailable_has_explicit_cpu_fallback(monkeypatch) -> None:
    import torch

    monkeypatch.setattr(torch.cuda, "is_available", lambda: False)
    from app.core.hardware import _torch_info

    info = _torch_info({"available": False})
    assert info["selected_device"] == "cpu"
    assert info["cpu_fallback"] is True
    assert info["execution_test"] == "skipped_cuda_unavailable"
    assert "impractically slow" in info["execution_error"]


def test_cpu_device_preference_skips_cuda(monkeypatch) -> None:
    from app.core.hardware import _torch_info

    monkeypatch.setenv("DEVICE_PREFERENCE", "cpu")
    info = _torch_info({"available": True})
    assert info["selected_device"] == "cpu"
    assert info["execution_test"] == "skipped_cpu_preference"


def test_dependency_import_compatibility() -> None:
    import cv2
    import numpy
    import pydantic
    import torch
    import torchvision
    import fastapi
    import uvicorn

    assert all((cv2.__version__, numpy.__version__, pydantic.__version__, torch.__version__,
                torchvision.__version__, fastapi.__version__, uvicorn.__version__))
