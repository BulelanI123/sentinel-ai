
from sqlalchemy import Column, Integer, String, DateTime, JSON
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