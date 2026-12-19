
from datetime import datetime
from typing import Optional

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import func

from detector import analyse_event
from analyst import analyse_security_event as generate_analyst_report
from incident_manager import (
    build_incident_title,
    build_incident_description,
    get_incident_priority
)
from database import engine, get_db
from models import Base, ThreatEvent, Incident

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="SENTINEL AI",
    description="Security Operations Centre API",
    version="2.0.0"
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

class IncidentUpdate(BaseModel):
    status: Optional[str] = None
    assigned_to: Optional[str] = None
    investigation_notes: Optional[str] = None

@app.get("/")
def home():
    return {
        "message": "SENTINEL AI backend is running",
        "status": "online",
        "version": "2.0.0"
    }

@app.get("/api/health", response_model=HealthResponse)
def health_check():
    return {
        "status": "online",
        "service": "SENTINEL AI",
        "timestamp": datetime.now().isoformat()
    }

@app.post("/api/analyse")
def analyse_security_event_endpoint(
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
    return (
        db.query(ThreatEvent)
        .order_by(ThreatEvent.id.desc())
        .all()
    )

@app.post("/api/analyst/analyse/{event_id}")
def analyse_recorded_event(
    event_id: int,
    db: Session = Depends(get_db)
):
    event = db.query(ThreatEvent).filter(
        ThreatEvent.id == event_id
    ).first()

    if not event:
        raise HTTPException(
            status_code=404,
            detail="Security event not found"
        )

    event_data = {
        "id": event.id,
        "event_type": event.event_type,
        "source_ip": event.source_ip,
        "risk_score": event.risk_score,
        "risk_level": event.risk_level,
        "threats_detected": event.threats_detected
    }

    return generate_analyst_report(event_data)

@app.get("/api/incidents")
def get_incidents(db: Session = Depends(get_db)):
    incidents = (
        db.query(Incident)
        .order_by(Incident.created_at.desc())
        .all()
    )

    return incidents

@app.post("/api/incidents/from-event/{event_id}")
def create_incident_from_event(
    event_id: int,
    db: Session = Depends(get_db)
):
    event = db.query(ThreatEvent).filter(
        ThreatEvent.id == event_id
    ).first()

    if not event:
        raise HTTPException(
            status_code=404,
            detail="Security event not found"
        )

    existing = db.query(Incident).filter(
        Incident.threat_event_id == event_id
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="An incident already exists for this event"
        )

    incident = Incident(
        threat_event_id=event.id,
        title=build_incident_title(event),
        description=build_incident_description(event),
        severity=event.risk_level,
        status="OPEN",
        investigation_notes=(
            f"Initial priority: "
            f"{get_incident_priority(event.risk_level)}"
        )
    )

    db.add(incident)
    db.commit()
    db.refresh(incident)

    return {
        "message": "Incident created successfully",
        "incident": incident
    }

@app.patch("/api/incidents/{incident_id}")
def update_incident(
    incident_id: int,
    update: IncidentUpdate,
    db: Session = Depends(get_db)
):
    incident = db.query(Incident).filter(
        Incident.id == incident_id
    ).first()

    if not incident:
        raise HTTPException(
            status_code=404,
            detail="Incident not found"
        )

    changes = update.model_dump(exclude_unset=True)

    allowed_statuses = {
        "OPEN",
        "INVESTIGATING",
        "RESOLVED",
        "CLOSED"
    }

    if "status" in changes:
        if changes["status"] not in allowed_statuses:
            raise HTTPException(
                status_code=400,
                detail="Invalid incident status"
            )

    for field, value in changes.items():
        setattr(incident, field, value)

    incident.updated_at = datetime.utcnow()

    db.commit()
    db.refresh(incident)

    return {
        "message": "Incident updated successfully",
        "incident": incident
    }

@app.get("/api/stats")
def get_stats(db: Session = Depends(get_db)):
    total_events = db.query(ThreatEvent).count()

    critical_events = db.query(ThreatEvent).filter(
        ThreatEvent.risk_level == "CRITICAL"
    ).count()

    high_risk_events = db.query(ThreatEvent).filter(
        ThreatEvent.risk_level.in_(["HIGH", "CRITICAL"])
    ).count()

    medium_risk_events = db.query(ThreatEvent).filter(
        ThreatEvent.risk_level == "MEDIUM"
    ).count()

    low_risk_events = db.query(ThreatEvent).filter(
        ThreatEvent.risk_level == "LOW"
    ).count()

    average_risk_score = db.query(
        func.avg(ThreatEvent.risk_score)
    ).scalar()

    total_incidents = db.query(Incident).count()

    open_incidents = db.query(Incident).filter(
        Incident.status.in_(["OPEN", "INVESTIGATING"])
    ).count()

    return {
        "total_events": total_events,
        "critical_events": critical_events,
        "high_risk_events": high_risk_events,
        "medium_risk_events": medium_risk_events,
        "low_risk_events": low_risk_events,
        "average_risk_score": round(
            average_risk_score or 0, 1
        ),
        "total_incidents": total_incidents,
        "open_incidents": open_incidents
    }