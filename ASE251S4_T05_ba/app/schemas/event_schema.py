"""Pydantic schemas validating business events ingested from Backend 1.

Field names are English identifiers; the Spanish keys sent by Backend 1 and
stored in MongoDB are kept as aliases so the integration contract does not change.
"""
from datetime import datetime, timezone
from typing import Any, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator
from app.utils.constants import (
    DEFAULT_EVENT_SOURCE,
    MAX_ENTITY_LENGTH,
    MAX_EVENT_BATCH_SIZE,
    MAX_USERNAME_LENGTH,
    MIN_ENTITY_LENGTH,
)

EVENT_TYPES = (
    "CREACION",
    "ACTUALIZACION",
    "ELIMINACION",
    "RESTAURACION",
    "IMPORTACION",
    "EXPORTACION",
    "LOGIN",
    "TRANSACCION",
)
INGESTED_AT_KEY = "fecha_ingesta"


class EventInput(BaseModel):
    """Single business event payload emitted by the transactional backend."""

    model_config = ConfigDict(populate_by_name=True)

    event_type: Literal[EVENT_TYPES] = Field(alias="tipo_evento")
    entity: str = Field(min_length=MIN_ENTITY_LENGTH, max_length=MAX_ENTITY_LENGTH, alias="entidad")
    entity_id: Optional[str] = Field(default=None, max_length=MAX_ENTITY_LENGTH, alias="entidad_id")
    source: str = Field(default=DEFAULT_EVENT_SOURCE, max_length=MAX_ENTITY_LENGTH, alias="origen")
    username: Optional[str] = Field(default=None, max_length=MAX_USERNAME_LENGTH, alias="usuario")
    details: Optional[dict[str, Any]] = Field(default=None, alias="detalle")
    event_date: Optional[datetime] = Field(default=None, alias="fecha_evento")

    @field_validator("entity")
    @classmethod
    def normalize_entity_uppercase(event_schema_class, raw_entity):
        """Trim and uppercase the entity name.

        Args:
            raw_entity (str): Incoming entity identifier.

        Returns:
            str: Upper-cased entity name.
        """
        return raw_entity.strip().upper()

    def to_document(self):
        """Serialize the validated event into a MongoDB document with UTC timestamps.

        Returns:
            dict: Document with the Spanish keys expected in ``business_events``.
        """
        now_utc = datetime.now(timezone.utc)
        document = self.model_copy(update={"event_date": self.event_date or now_utc}).model_dump(by_alias=True)
        document[INGESTED_AT_KEY] = now_utc
        return document


class EventBatchInput(BaseModel):
    """Batch wrapper for ingesting multiple business events in one request."""

    model_config = ConfigDict(populate_by_name=True)

    events: list[EventInput] = Field(min_length=1, max_length=MAX_EVENT_BATCH_SIZE, alias="eventos")
