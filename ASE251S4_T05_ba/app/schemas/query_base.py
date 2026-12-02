"""Shared Pydantic query helpers, field builders, and base filter mixins."""
from datetime import date
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from app.utils.constants import (
    DEFAULT_CRITICAL_STOCK_LIMIT,
    DEFAULT_TOP_LIMIT,
    MAX_QUERY_TOP_LIMIT,
    MAX_STOCK_LIMIT,
    MIN_QUERY_TOP_LIMIT,
    MIN_STOCK_LIMIT,
)

TRUTHY_STRINGS = ("true", "1", "t", "yes", "si", "activo", "activa")
FALSY_STRINGS = ("false", "0", "f", "no", "inactivo", "inactiva")
DATE_RANGE_ERROR = "fecha_inicio no puede ser mayor que fecha_fin"
BOOLEAN_ERROR = "El valor debe ser booleano (true o false)"


def validate_date_range(start_date, end_date):
    """Validate that an optional date range is chronologically ordered.

    Args:
        start_date (date | None): Lower bound date.
        end_date (date | None): Upper bound date.

    Raises:
        ValueError: If ``start_date`` is later than ``end_date``.
    """
    if start_date and end_date and start_date > end_date:
        raise ValueError(DATE_RANGE_ERROR)


def parse_optional_boolean(raw_value):
    """Parse flexible query-string boolean values into Python bool or None.

    Args:
        raw_value (Any): Raw query parameter value.

    Returns:
        bool | None: Parsed boolean or None if omitted.

    Raises:
        ValueError: If the string cannot be interpreted as a boolean.
    """
    if raw_value is None or raw_value == "":
        return None
    if isinstance(raw_value, bool):
        return raw_value
    normalized = str(raw_value).strip().lower()
    if normalized in TRUTHY_STRINGS:
        return True
    if normalized in FALSY_STRINGS:
        return False
    raise ValueError(BOOLEAN_ERROR)


def clean_optional_text(raw_value):
    """Trim an optional string parameter and collapse blank values to None.

    Args:
        raw_value (Any): Raw query parameter value.

    Returns:
        str | None: Trimmed string or None.
    """
    if raw_value is None:
        return None
    cleaned = str(raw_value).strip()
    return cleaned if cleaned else None


def optional_top_field():
    """Build the shared optional ``top`` row-limit field.

    Returns:
        FieldInfo: Pydantic field bounded by the allowed top limits.
    """
    return Field(default=None, ge=MIN_QUERY_TOP_LIMIT, le=MAX_QUERY_TOP_LIMIT)


def required_top_field():
    """Build the shared ``top`` row-limit field with the default limit.

    Returns:
        FieldInfo: Pydantic field defaulting to ``DEFAULT_TOP_LIMIT``.
    """
    return Field(default=DEFAULT_TOP_LIMIT, ge=MIN_QUERY_TOP_LIMIT, le=MAX_QUERY_TOP_LIMIT)


def stock_limit_field():
    """Build the shared critical stock threshold field.

    Returns:
        FieldInfo: Pydantic field aliased as ``limite``.
    """
    return Field(
        default=DEFAULT_CRITICAL_STOCK_LIMIT, ge=MIN_STOCK_LIMIT, le=MAX_STOCK_LIMIT, alias="limite"
    )


class QueryModel(BaseModel):
    """Base schema accepting both Spanish aliases and English field names."""

    model_config = ConfigDict(populate_by_name=True)


class DateRangeFilter(QueryModel):
    """Reusable optional date range with chronological validation."""

    start_date: Optional[date] = Field(default=None, alias="fecha_inicio")
    end_date: Optional[date] = Field(default=None, alias="fecha_fin")

    @model_validator(mode="after")
    def verify_date_range(self):
        """Ensure the start date does not exceed the end date.

        Returns:
            DateRangeFilter: The validated model instance.

        Raises:
            ValueError: If ``start_date`` is later than ``end_date``.
        """
        validate_date_range(self.start_date, self.end_date)
        return self


class ActivityTypeFilter(QueryModel):
    """Reusable optional activity type filter."""

    activity_type: Optional[str] = Field(default=None, alias="tipo_actividad")

    @field_validator("activity_type", mode="before")
    @classmethod
    def sanitize_activity_type(query_schema_class, raw_value):
        """Strip whitespace from the optional activity type.

        Args:
            raw_value (Any): Raw query parameter value.

        Returns:
            str | None: Trimmed activity type or None.
        """
        return clean_optional_text(raw_value)


class SupplyTypeFilter(QueryModel):
    """Reusable optional supply category filter."""

    supply_type: Optional[str] = Field(default=None, alias="tipo_insumo")

    @field_validator("supply_type", mode="before")
    @classmethod
    def sanitize_supply_type(query_schema_class, raw_value):
        """Strip whitespace from the optional supply category.

        Args:
            raw_value (Any): Raw query parameter value.

        Returns:
            str | None: Trimmed supply category or None.
        """
        return clean_optional_text(raw_value)


class StockLimitQuery(QueryModel):
    """Query schema for endpoints accepting a critical stock threshold."""

    stock_limit: int = stock_limit_field()


class TopQuery(QueryModel):
    """Query schema for endpoints limiting the number of returned rows."""

    top: int = required_top_field()
