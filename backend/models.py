
from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    JSON,
    ForeignKey,
    Text
)
from datetime import datetime

from database import Base

class ThreatEvent(Base):
    __tablename__ = "threat_events"

    id = Column(Integer, primary_key=True, index=True)
    source_ip = Column(String, nullable=False)
    event_type = Column(String, nullable=False)
    risk_score = Column(Integer, nullable=False)
    risk_level = Column(String, nullable=False)
    threats_detected = Column(JSON, nullable=False)
    analysed_at = Column(DateTime, default=datetime.utcnow)

class Incident(Base):
    __tablename__ = "incidents"

    id = Column(Integer, primary_key=True, index=True)

    threat_event_id = Column(
        Integer,
        ForeignKey("threat_events.id"),
        nullable=False
    )

    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)

    severity = Column(String, nullable=False)
    status = Column(String, default="OPEN", nullable=False)

    assigned_to = Column(String, default="Security Admin")
    investigation_notes = Column(Text, default="")

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )