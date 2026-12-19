def analyse_security_event(event):
    """
    Generate a transparent, rule-based security analysis.
    This is not a live generative AI response.
    """

    risk_score = event.get("risk_score", 0)
    risk_level = event.get("risk_level", "LOW")
    event_type = event.get("event_type", "unknown")
    source_ip = event.get("source_ip", "Unknown")
    threats = event.get("threats_detected", [])

    assessments = {
        "CRITICAL": "Critical security activity detected. Immediate investigation is recommended.",
        "HIGH": "High-risk security activity detected. Further investigation is recommended.",
        "MEDIUM": "Potentially suspicious activity detected. Review surrounding activity.",
        "LOW": "No significant security indicators identified by current detection rules."
    }

    priorities = {
        "CRITICAL": "URGENT",
        "HIGH": "HIGH",
        "MEDIUM": "MODERATE",
        "LOW": "LOW"
    }

    if risk_score >= 80:
        recommendations = [
            "Review authentication and access logs.",
            "Verify whether the activity was authorised.",
            "Assess affected accounts and systems.",
            "Document investigation findings."
        ]
    elif risk_score >= 35:
        recommendations = [
            "Review surrounding security activity.",
            "Check for related security events.",
            "Monitor for repeated suspicious behaviour."
        ]
    else:
        recommendations = [
            "Continue routine security monitoring."
        ]

    return {
        "analysis_type": "RULE_BASED_PREVIEW",
        "provider": "SENTINEL Internal Analyst",
        "event_id": event.get("id"),
        "assessment": assessments.get(risk_level, assessments["LOW"]),
        "priority": priorities.get(risk_level, "LOW"),
        "risk_score": risk_score,
        "risk_level": risk_level,
        "event_type": event_type,
        "source_ip": source_ip,
        "threats_identified": threats,
        "recommendations": recommendations,
        "requires_human_review": risk_score >= 60
    }
