from datetime import date
from typing import Annotated, Literal
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, model_validator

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


class Story(BaseModel):
    url: str = Field(pattern="^https://", max_length=8192)
    image: str = Field(pattern="^(https://.*|)$", max_length=8192)
    source: str = Field(max_length=512)
    title: str = Field(max_length=2048)
    summary: str = Field(max_length=1024)
    date: int
    topic: Topic


class Operation(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: UUID
    settings: Preferences = Field(default_factory=Preferences)
    saved: list[Story] = Field(default_factory=list, max_length=1000)
    removed: list[str] = Field(default_factory=list, max_length=1000)
    training: dict[date, bool] = Field(default_factory=dict, max_length=10000)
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
