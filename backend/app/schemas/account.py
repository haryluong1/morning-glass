from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    field_validator,
    model_validator,
)

from ..core.config import VN

Topic = Literal["vn", "world", "tech", "fight", "sport", "fun", "gold"]
FighterId = Annotated[str, Field(pattern=r"^[a-z0-9-]+$", max_length=64)]


class Preferences(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str | None = Field(None, max_length=24)
    count: int | None = Field(None, ge=1, le=20)
    home: int | None = Field(None, ge=0, le=23)
    rate: Literal[0.8, 1, 1.25, 1.5] | None = None
    topics: list[Topic] | None = Field(None, min_length=1, max_length=7)
    followed: list[FighterId] | None = Field(None, max_length=16)
    theme: Literal["default", "seasonal", "christmas"] | None = None
    snow: bool | None = None
    snowIntensity: Literal["light", "medium", "heavy"] | None = None
    snowSize: Literal["small", "medium", "large"] | None = None
    trainingGoalDays: int | None = Field(None, ge=1, le=7)


class Story(BaseModel):
    url: str = Field(pattern="^https://", max_length=8192)
    image: str = Field(pattern="^(https://.*|)$", max_length=8192)
    source: str = Field(max_length=512)
    title: str = Field(max_length=2048)
    summary: str = Field(max_length=1024)
    date: int
    topic: Topic


class Exercise(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)
    ]


class StrengthExercise(Exercise):
    kind: Literal["strength"]
    sets: int = Field(ge=1, le=99)
    reps: int = Field(ge=1, le=999)
    weightKg: float | None = Field(None, ge=0, le=1000)


class MartialExercise(Exercise):
    kind: Literal["martial"]
    rounds: int = Field(ge=1, le=99)
    roundSeconds: int = Field(ge=1, le=3600)


class CardioExercise(Exercise):
    kind: Literal["cardio"]
    durationMinutes: int = Field(ge=1, le=1440)
    distanceKm: float | None = Field(None, ge=0.01, le=1000)


class Workout(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: UUID
    day: date = Field(ge=date(1900, 1, 1))
    notes: str = Field(default="", max_length=1000)
    exercises: list[
        Annotated[
            StrengthExercise | MartialExercise | CardioExercise,
            Field(discriminator="kind"),
        ]
    ] = Field(min_length=1, max_length=30)

    @field_validator("day")
    @classmethod
    def day_not_in_future(cls, day: date) -> date:
        if day > datetime.now(VN).date():
            raise ValueError("Workout date is in the future")
        return day


class Operation(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: UUID
    settings: Preferences = Field(default_factory=Preferences)
    saved: list[Story] = Field(default_factory=list, max_length=1000)
    removed: list[str] = Field(default_factory=list, max_length=1000)
    training: dict[date, bool] = Field(default_factory=dict, max_length=10000)
    workouts: list[Workout] = Field(default_factory=list, max_length=5000)
    removedWorkouts: list[UUID] = Field(default_factory=list, max_length=5000)
    favorites: dict[str, bool] = Field(default_factory=dict, max_length=100)

    @model_validator(mode="after")
    def valid_keys(self):
        if any(len(k) > 100 for k in self.favorites) or any(
            len(k) > 8192 for k in self.removed
        ):
            raise ValueError("Key too long")
        return self


class Changes(BaseModel):
    revision: int = Field(ge=0)
    operations: list[Operation] = Field(min_length=1, max_length=50)
