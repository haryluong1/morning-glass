from dataclasses import dataclass


@dataclass(frozen=True)
class ScheduledDevice:
    endpoint: str
    info: str
