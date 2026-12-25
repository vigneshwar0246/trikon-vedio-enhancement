"""Common API response schemas."""

from typing import Any

from pydantic import BaseModel


class ApiResponse(BaseModel):
    success: bool
    data: Any | None = None
    error: dict[str, str] | None = None
