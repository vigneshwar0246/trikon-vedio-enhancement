"""FastAPI application entry point for the Phase 1 backend foundation."""

from contextlib import asynccontextmanager
import logging
import uuid
from collections.abc import AsyncIterator

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import router
from app.core.config import settings
from app.core.logging import configure_logging
from app.schemas.responses import ApiResponse

logger = logging.getLogger("ai_video_enhancement.api")


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    configure_logging(settings.log_level)
    settings.ensure_storage_directories()
    logger.info("Application started", extra={"environment": settings.environment})
    try:
        yield
    finally:
        logger.info("Application shutdown")


app = FastAPI(title=settings.app_name, version=settings.app_version,
              description="Foundational API for local video enhancement development.", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.allowed_origins),
    allow_credentials=True,
    allow_methods=["GET", "OPTIONS"],
    allow_headers=["*"],
)


@app.middleware("http")
async def request_context(request: Request, call_next):
    request.state.request_id = request.headers.get("x-request-id", str(uuid.uuid4()))
    response = await call_next(request)
    response.headers["X-Request-ID"] = request.state.request_id
    return response


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(status_code=422, content=ApiResponse(
        success=False, error={"code": "validation_error", "message": "Request validation failed."}
    ).model_dump())


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    request_id = getattr(request.state, "request_id", "unknown")
    logger.exception("Unhandled request error", extra={"request_id": request_id})
    return JSONResponse(status_code=500, content=ApiResponse(
        success=False, error={"code": "internal_error", "message": "An unexpected server error occurred."}
    ).model_dump(), headers={"X-Request-ID": request_id})


@app.get("/", response_model=ApiResponse, tags=["root"])
def root() -> ApiResponse:
    return ApiResponse(success=True, data={"application": settings.app_name,
                                           "version": settings.app_version,
                                           "docs": "/docs"})


app.include_router(router)
