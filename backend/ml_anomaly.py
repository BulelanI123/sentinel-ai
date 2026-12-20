
from statistics import mean, pstdev


class SentinelAnomalyDetector:
    """
    Statistical anomaly detector.

    Uses a baseline and standard-deviation analysis.
    This is a lightweight ML-style statistical model,
    not an Isolation Forest implementation.
    """

    def __init__(self):
        # Synthetic development baseline.
        self.training_data = [
            0, 1, 2, 1, 3,
            0, 2, 4, 1, 0,
            2, 3, 1, 2, 4
        ]

        self.baseline = mean(self.training_data)
        self.deviation = pstdev(self.training_data)

    def analyse(self, event):
        event_type = str(
            event.get("event_type", "unknown")
        ).lower().strip()

        failed_attempts = max(
            0,
            int(event.get("failed_attempts", 0))
        )

        threshold = (
            self.baseline + (2 * self.deviation)
        )

        is_anomaly = failed_attempts > threshold

        anomaly_score = (
            (failed_attempts - self.baseline)
            / max(self.deviation, 1)
        )

        return {
            "model": "Statistical Anomaly Detector",
            "analysis_type": "STATISTICAL_ANOMALY_DETECTION",
            "is_anomaly": is_anomaly,
            "anomaly_status": (
                "ANOMALY DETECTED"
                if is_anomaly
                else "NORMAL PATTERN"
            ),
            "anomaly_score": round(anomaly_score, 3),
            "baseline_failed_attempts": round(
                self.baseline, 2
            ),
            "threshold": round(threshold, 2),
            "event_type": event_type,
            "training_data": "Synthetic development data",
            "requires_human_review": is_anomaly
        }


detector = SentinelAnomalyDetector()


def analyse_anomaly(event):
    return detector.analyse(event)
