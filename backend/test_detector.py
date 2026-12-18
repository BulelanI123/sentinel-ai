from detector import analyse_event

tests = [
    {"event_type": "normal_login", "failed_attempts": 0},
    {"event_type": "suspicious_login", "failed_attempts": 0},
    {"event_type": "unauthorised_access", "failed_attempts": 5},
    {"event_type": "suspicious_login", "failed_attempts": 10},
    {"event_type": "unauthorised_access", "failed_attempts": 10},
]

for event in tests:
    result = analyse_event(event)
    print(
        result["risk_score"],
        result["risk_level"],
        result["threats_detected"]
    )