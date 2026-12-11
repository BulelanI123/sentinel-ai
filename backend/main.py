
from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime

from detector import analyse_event
from database import engine, get_db
from models import Base, ThreatEvent

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="SENTINEL AI",
    description="AI-powered cybersecurity monitoring API",
    version="1.0.0"
)
app.add_middleware(
    CORSMiddleware,
 allow_origins=[
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://sentinel-lg9ko6uw1-bulelani3.vercel.app",
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class HealthResponse(BaseModel):
    status: str
    service: str
    timestamp: str


class SecurityEvent(BaseModel):
    event_type: str
    failed_attempts: int = 0
    source_ip: str = "Unknown"


@app.get("/")
def home():
    return {
        "message": "SENTINEL AI backend is running",
        "status": "online"
    }


@app.get("/api/health", response_model=HealthResponse)
def health_check():
    return {
        "status": "online",
        "service": "SENTINEL AI",
        "timestamp": datetime.now().isoformat()
    }


@app.post("/api/analyse")
def analyse_security_event(
    event: SecurityEvent,
    db: Session = Depends(get_db)
):
    result = analyse_event(event.model_dump())

    new_threat = ThreatEvent(
        source_ip=result["source_ip"],
        event_type=event.event_type,
        risk_score=result["risk_score"],
        risk_level=result["risk_level"],
        threats_detected=result["threats_detected"]
    )

    db.add(new_threat)
    db.commit()
    db.refresh(new_threat)

    return {
        "message": "Security event analysed and saved successfully",
        "event_id": new_threat.id,
        "result": result
    }


@app.get("/api/threats")
def get_threats(db: Session = Depends(get_db)):
    threats = (
        db.query(ThreatEvent)
        .order_by(ThreatEvent.id.desc())
        .all()
    )

    return threats

@app.get("/api/stats")
def get_stats(db: Session = Depends(get_db)):
    total_events = db.query(ThreatEvent).count()

    high_risk_events = db.query(ThreatEvent).filter(
        ThreatEvent.risk_level.in_(["HIGH", "CRITICAL"])
    ).count()

    low_risk_events = db.query(ThreatEvent).filter(
        ThreatEvent.risk_level == "LOW"
    ).count()

    average_risk_score = db.query(
        func.avg(ThreatEvent.risk_score)
    ).scalar()

    return {
        "total_events": total_events,
        "high_risk_events": high_risk_events,
        "low_risk_events": low_risk_events,
        "average_risk_score": round(average_risk_score or 0, 1)
    }