
from datetime import datetime

def analyse_event(event):
    """
    Analyse a security event and assign a risk level.
    """

    event_type = event.get("event_type", "").lower()
    failed_attempts = event.get("failed_attempts", 0)
    source_ip = event.get("source_ip", "Unknown")

    risk_score = 0
    threats = []

    # Detect repeated failed login attempts
    if failed_attempts >= 5:
        risk_score += 40
        threats.append("Multiple failed login attempts")

    # Detect suspicious authentication activity
    if event_type == "suspicious_login":
        risk_score += 35
        threats.append("Suspicious login activity")

    # Detect unauthorised access attempts
    if event_type == "unauthorised_access":
        risk_score += 50
        threats.append("Unauthorised access attempt")

    # Determine risk level
    if risk_score >= 70:
        risk_level = "HIGH"
    elif risk_score >= 35:
        risk_level = "MEDIUM"
    else:
        risk_level = "LOW"

    return {
        "source_ip": source_ip,
        "risk_score": min(risk_score, 100),
        "risk_level": risk_level,
        "threats_detected": threats,
        "analysed_at": datetime.now().isoformat()
    }
