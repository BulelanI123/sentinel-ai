
def build_incident_title(event):
    return (
        f"{event.risk_level} Security Incident - "
        f"{event.event_type.replace('_', ' ').title()}"
    )

def build_incident_description(event):
    threats = event.threats_detected or []

    return (
        f"Security event #{event.id} requires investigation. "
        f"Event type: {event.event_type}. "
        f"Source IP: {event.source_ip}. "
        f"Risk score: {event.risk_score}/100. "
        f"Detected indicators: {', '.join(threats) or 'None'}."
    )

def get_incident_priority(risk_level):
    priorities = {
        "CRITICAL": "URGENT",
        "HIGH": "HIGH",
        "MEDIUM": "MODERATE",
        "LOW": "LOW"
    }

    return priorities.get(risk_level, "LOW")