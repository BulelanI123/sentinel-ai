
from datetime import datetime, timezone
from typing import Optional

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, ConfigDict
from sqlalchemy.orm import Session
from sqlalchemy import func

from detector import analyse_event
from ml_anomaly import analyse_anomaly
from analyst import analyse_security_event as generate_analyst_report
from gemini_analyst import analyse_with_gemini
from incident_manager import (
    build_incident_title,
    build_incident_description,
    get_incident_priority
)
from database import engine, get_db
from models import Base, ThreatEvent, Incident


# --------------------------------------------------
# DATABASE INITIALISATION
# --------------------------------------------------

Base.metadata.create_all(bind=engine)


# --------------------------------------------------
# APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="SENTINEL AI",
    description=(
        "Security Operations Centre API providing "
        "rule-based detection, statistical anomaly "
        "analysis and incident management."
    ),
    version="2.1.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://sentinel-lg9ko6uw1-bulelani3.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["*"],
)


# --------------------------------------------------
# REQUEST MODELS
# --------------------------------------------------

class SecurityEvent(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    event_type: str = Field(min_length=2, max_length=100)
    failed_attempts: int = Field(default=0, ge=0, le=100000)
    source_ip: str = Field(default="Unknown", min_length=1, max_length=100)


class IncidentUpdate(BaseModel):
    status: Optional[str] = None
    assigned_to: Optional[str] = Field(default=None, max_length=150)
    investigation_notes: Optional[str] = Field(default=None, max_length=10000)


# --------------------------------------------------
# HEALTH AND SYSTEM
# --------------------------------------------------

@app.get("/")
def home():
    return {
        "message": "SENTINEL AI backend is running",
        "status": "online",
        "version": "2.1.0",
        "documentation": "/docs"
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "online",
        "service": "SENTINEL AI",
        "version": "2.1.0",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "components": {
            "rule_based_detection": "available",
            "statistical_anomaly_detection": "available",
            "analyst": "available",
            "incident_management": "available"
        }
    }


# --------------------------------------------------
# RULE-BASED THREAT DETECTION
# --------------------------------------------------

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

    try:
        db.add(new_threat)
        db.commit()
        db.refresh(new_threat)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to save security event"
        )

    return {
        "message": "Security event analysed and saved",
        "event_id": new_threat.id,
        "result": result
    }


# --------------------------------------------------
# STATISTICAL ANOMALY DETECTION
# --------------------------------------------------

@app.post("/api/ml/analyse")
def analyse_event_with_statistics(event: SecurityEvent):
    result = analyse_anomaly(event.model_dump())

    return {
        "message": "Statistical anomaly analysis completed",
        "result": result
    }


# --------------------------------------------------
# THREAT RECORDS
# --------------------------------------------------

@app.get("/api/threats")
def get_threats(db: Session = Depends(get_db)):
    return (
        db.query(ThreatEvent)
        .order_by(ThreatEvent.id.desc())
        .all()
    )


@app.get("/api/threats/{event_id}")
def get_threat(event_id: int, db: Session = Depends(get_db)):
    event = db.query(ThreatEvent).filter(
        ThreatEvent.id == event_id
    ).first()

    if not event:
        raise HTTPException(
            status_code=404,
            detail="Security event not found"
        )

    return event


# --------------------------------------------------
# SECURITY ANALYST
# --------------------------------------------------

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

# --------------------------------------------------
# GEMINI AI SECURITY ANALYST
# --------------------------------------------------

@app.post("/api/analyst/gemini/{event_id}")
def analyse_recorded_event_with_gemini(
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
        "threats_detected": event.threats_detected or []
    }

    try:
        return analyse_with_gemini(event_data)
    except RuntimeError as error:
        message = str(error)
        if "API key is missing" in message:
            raise HTTPException(
                status_code=503,
                detail="Gemini API key is not configured."
            )
        print(f"Gemini analysis error: {message}")
        raise HTTPException(
            status_code=502,
            detail="Gemini analysis failed. Check backend logs."
        )



# --------------------------------------------------
# INCIDENT MANAGEMENT
# --------------------------------------------------

@app.get("/api/incidents")
def get_incidents(db: Session = Depends(get_db)):
    return (
        db.query(Incident)
        .order_by(Incident.created_at.desc())
        .all()
    )


@app.get("/api/incidents/{incident_id}")
def get_incident(
    incident_id: int,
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

    return incident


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

    try:
        db.add(incident)
        db.commit()
        db.refresh(incident)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to create incident"
        )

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

    incident.updated_at = datetime.now(timezone.utc).replace(tzinfo=None)

    try:
        db.commit()
        db.refresh(incident)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update incident"
        )

    return {
        "message": "Incident updated successfully",
        "incident": incident
    }


# --------------------------------------------------
# DASHBOARD STATISTICS
# --------------------------------------------------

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

    resolved_incidents = db.query(Incident).filter(
        Incident.status == "RESOLVED"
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
        "open_incidents": open_incidents,
        "resolved_incidents": resolved_incidents
    }
