from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.api.alerts import router as alerts_router
from backend.api.analysis import router as analysis_router
from backend.api.auth import router as auth_router
from backend.api.dashboard import router as dashboard_router
from backend.api.demo import router as demo_router
from backend.api.frameworks import router as frameworks_router
from backend.api.incidents import router as incidents_router
from backend.api.risks import router as risks_router

app = FastAPI(
    title="RiskBridge API",
    description="Continuous GRC & Compliance Intelligence Platform",
    version="0.1.0",
)

# Allow Next.js frontend to talk to FastAPI backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(frameworks_router)
app.include_router(risks_router)
app.include_router(alerts_router)
app.include_router(incidents_router)
app.include_router(demo_router)
app.include_router(auth_router)
app.include_router(analysis_router)
app.include_router(dashboard_router)


@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": "RiskBridge GRC Engine",
        "version": "0.1.0"
    }

@app.get("/health")
def health_check():
    return {"status": "healthy"}
