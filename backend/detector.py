
from datetime import datetime


def analyse_event(event):
    """
    Analyse a security event using transparent,
    rule-based security indicators.
    """

    event_type = str(event.get("event_type", "")).lower().strip()
    failed_attempts = max(0, int(event.get("failed_attempts", 0)))
    source_ip = event.get("source_ip", "Unknown")

    risk_score = 0
    threats = []

    # Failed authentication attempts
    if failed_attempts >= 10:
        risk_score += 50
        threats.append("Extensive failed login attempts")
    elif failed_attempts >= 5:
        risk_score += 40
        threats.append("Multiple failed login attempts")
    elif failed_attempts >= 3:
        risk_score += 20
        threats.append("Repeated failed login attempts")

    # Suspicious authentication
    if event_type == "suspicious_login":
        risk_score += 35
        threats.append("Suspicious login activity")

    # Unauthorised access
    elif event_type == "unauthorised_access":
        risk_score += 50
        threats.append("Unauthorised access attempt")

    risk_score = min(risk_score, 100)

    if risk_score >= 80:
        risk_level = "CRITICAL"
    elif risk_score >= 60:
        risk_level = "HIGH"
    elif risk_score >= 35:
        risk_level = "MEDIUM"
    else:
        risk_level = "LOW"

    return {
        "source_ip": source_ip,
        "risk_score": risk_score,
        "risk_level": risk_level,
        "threats_detected": threats,
        "analysed_at": datetime.now().isoformat()
    }
