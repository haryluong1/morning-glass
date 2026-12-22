from html import unescape

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    TypeAdapter,
    field_validator,
    model_validator,
)


class Bout(BaseModel):
    left: str
    right: str
    category: str = ""


class Event(BaseModel):
    title: str
    url: str = Field(pattern=r"^https://")
    date: int
    bouts: list[Bout] | None = None


class Article(Event):
    source: str
    summary: str
    image: str

    @field_validator("title", "source")
    @classmethod
    def decode_rss_text(cls, text: str) -> str:
        # Previously cached feeds may still contain publisher HTML entities.
        return unescape(text)


class ForecastModel(BaseModel):
    # Preserve metadata from Open-Meteo, including units and timezone.
    model_config = ConfigDict(extra="allow")


class CurrentWeather(ForecastModel):
    time: str
    temperature_2m: float
    apparent_temperature: float
    weather_code: int
    relative_humidity_2m: float


class HourlyWeather(ForecastModel):
    time: list[str]
    temperature_2m: list[float]
    apparent_temperature: list[float]
    weather_code: list[int]
    precipitation_probability: list[float]

    @model_validator(mode="after")
    def aligned(self):
        if not self.time or any(
            len(getattr(self, key)) != len(self.time) for key in type(self).model_fields
        ):
            raise ValueError("Inconsistent hourly series")
        return self


class Weather(ForecastModel):
    current: CurrentWeather
    hourly: HourlyWeather


class CurrentAir(ForecastModel):
    time: str
    us_aqi: float
    pm2_5: float


class Air(ForecastModel):
    current: CurrentAir


class FeedResponse(BaseModel):
    data: list[Article] | list[Event] | Weather | Air | None = None
    updated: int | None = None
    stale: bool | None = None


_ARTICLES = TypeAdapter(list[Article])
_EVENTS = TypeAdapter(list[Event])
_SPECIAL = {
    "weather": TypeAdapter(Weather),
    "air": TypeAdapter(Air),
    "one": _EVENTS,
    "ufc": _EVENTS,
}


def validate_payload(key: str, payload):
    # A malformed news item must not silently become a calendar event.
    if key in _SPECIAL:
        _SPECIAL[key].validate_python(payload)
        return payload
    articles = _ARTICLES.validate_python(payload)
    return [article.model_dump(exclude_unset=True) for article in articles]
