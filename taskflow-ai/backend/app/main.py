"""
TaskFlow AI — FastAPI Backend
AI-Powered Smart Task Manager
"""
import structlog
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.database import create_tables
from app.routers import auth, tasks, ai, analytics, reminders

settings = get_settings()
log = structlog.get_logger()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    log.info("startup", app=settings.app_name, env=settings.app_env)
    create_tables()
    log.info("database_ready")
    yield
    # Shutdown
    log.info("shutdown")


app = FastAPI(
    title="TaskFlow AI",
    description="AI-Powered Smart Task Manager API",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    lifespan=lifespan,
)

# ── Middleware ────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1000)


# ── Exception handlers ────────────────────────────────────────────────────
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    log.error("unhandled_exception", path=request.url.path, error=str(exc))
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"}
    )


# ── Routers ───────────────────────────────────────────────────────────────
app.include_router(auth.router)
app.include_router(tasks.router)
app.include_router(ai.router)
app.include_router(analytics.router)
app.include_router(reminders.router)


# ── Health check ──────────────────────────────────────────────────────────
@app.get("/api/health")
async def health():
    return {
        "status": "healthy",
        "version": "1.0.0",
        "app": settings.app_name,
    }


@app.get("/")
async def root():
    return {"message": "TaskFlow AI API", "docs": "/api/docs"}
