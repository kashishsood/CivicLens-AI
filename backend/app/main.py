import os
import time
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from app.config import settings
from app.core.logging import logger
from app.db import init_db, SessionLocal
from app.seed import ensure_default_staff_users
from app.api.routes import auth_router, complaints_router, analytics_router

app = FastAPI(
    title=settings.APP_NAME,
    description="Intelligent Municipal Infrastructure Monitoring & Automated Priority Scoring API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows local dev frontend from any port
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request logging middleware
@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = time.time()
    response = await call_next(request)
    duration = time.time() - start_time
    logger.info(
        "%s %s -> HTTP %d (%.2fms)",
        request.method,
        request.url.path,
        response.status_code,
        duration * 1000,
    )
    return response


# Static file serving for uploaded complaint images
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount(settings.STATIC_URL_PREFIX, StaticFiles(directory=settings.UPLOAD_DIR), name="static_uploads")


# Global Exception Handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error("Unhandled exception on %s %s: %s", request.method, request.url.path, str(exc), exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An internal server error occurred. Please try again later."},
    )


# Health Check
@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "env": settings.ENV,
    }


# Include API V1 Routers
app.include_router(auth_router, prefix="/api/v1")
app.include_router(complaints_router, prefix="/api/v1")
app.include_router(analytics_router, prefix="/api/v1")


@app.on_event("startup")
def on_startup():
    logger.info("Starting up %s API server...", settings.APP_NAME)
    try:
        init_db()
        if settings.ENV != "test":
            db = SessionLocal()
            try:
                ensure_default_staff_users(db)
            finally:
                db.close()
    except Exception as e:
        logger.warning("Could not auto-initialize DB on startup (will be handled by Alembic/docker): %s", str(e))
