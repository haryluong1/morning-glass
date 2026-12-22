from pydantic import BaseModel, Field


class Keys(BaseModel):
    auth: str = Field(max_length=100)
    p256dh: str = Field(max_length=150)


class Device(BaseModel):
    endpoint: str = Field(max_length=4096)
    keys: Keys
    alarm: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
