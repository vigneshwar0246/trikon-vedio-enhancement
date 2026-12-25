"""Versioned foundational API routes."""

from fastapi import APIRouter

from app.core.hardware import get_hardware_info
from app.core.config import settings
from app.schemas.responses import ApiResponse

router = APIRouter(prefix="/api/v1")


@router.get("/health", response_model=ApiResponse, tags=["health"])
def health() -> ApiResponse:
    return ApiResponse(success=True, data={"status": "ok", "application": settings.app_name,
                                           "version": settings.app_version,
                                           "environment": settings.environment})


@router.get("/system/hardware", response_model=ApiResponse, tags=["system"])
def hardware() -> ApiResponse:
    return ApiResponse(success=True, data=get_hardware_info())
