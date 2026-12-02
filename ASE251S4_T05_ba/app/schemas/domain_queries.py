"""Domain-specific Pydantic query schemas for harvest, field, and workforce endpoints."""
from typing import Literal, Optional
from pydantic import Field, field_validator
from app.schemas.query_base import (
    ActivityTypeFilter,
    DateRangeFilter,
    QueryModel,
    SupplyTypeFilter,
    clean_optional_text,
    optional_top_field,
    parse_optional_boolean,
    required_top_field,
    stock_limit_field,
)
from app.utils.constants import DEFAULT_GROUP_BY, GROUP_BY_ACTIVITY, GROUP_BY_MONTH


class HarvestFilterQuery(DateRangeFilter):
    """Query filter schema for harvest analytics indicators."""

    crop: Optional[str] = Field(default=None, alias="cultivo")
    supervisor: Optional[str] = Field(default=None, alias="responsable")
    top: Optional[int] = optional_top_field()

    @field_validator("crop", "supervisor", mode="before")
    @classmethod
    def sanitize_text_filters(query_schema_class, raw_value):
        """Strip whitespace from optional text filters.

        Args:
            raw_value (Any): Raw query parameter value.

        Returns:
            str | None: Trimmed text or None.
        """
        return clean_optional_text(raw_value)


class ActivityFilterQuery(DateRangeFilter, ActivityTypeFilter):
    """Query filter schema for field activity analytics indicators."""

    completed: Optional[bool] = Field(default=None, alias="completado")
    top: Optional[int] = optional_top_field()

    @field_validator("completed", mode="before")
    @classmethod
    def sanitize_completed_flag(query_schema_class, raw_value):
        """Parse the optional boolean completion filter.

        Args:
            raw_value (Any): Raw query parameter value.

        Returns:
            bool | None: Parsed flag or None.
        """
        return parse_optional_boolean(raw_value)


class SupplySummaryQuery(SupplyTypeFilter):
    """Query filter schema for supply inventory summary."""

    stock_limit: int = stock_limit_field()


class SupplyByTypeQuery(SupplyTypeFilter):
    """Query filter schema for supply breakdown by category."""

    top: Optional[int] = optional_top_field()


class CriticalStockQuery(SupplyTypeFilter):
    """Query filter schema for critical stock alert listings."""

    stock_limit: int = stock_limit_field()
    top: Optional[int] = optional_top_field()


class SupplyConsumptionQuery(ActivityTypeFilter):
    """Query filter schema for supply consumption rankings."""

    top: int = required_top_field()


class WorkforceFilterQuery(DateRangeFilter, ActivityTypeFilter):
    """Query filter schema for workforce summary and labor breakdowns."""

    top: Optional[int] = optional_top_field()


class WorkforceRoleQuery(QueryModel):
    """Query filter schema for workforce distribution by role."""

    active: Optional[bool] = Field(default=None, alias="estado")

    @field_validator("active", mode="before")
    @classmethod
    def sanitize_active_flag(query_schema_class, raw_value):
        """Parse the optional boolean active-status filter.

        Args:
            raw_value (Any): Raw query parameter value.

        Returns:
            bool | None: Parsed flag or None.
        """
        return parse_optional_boolean(raw_value)


class WorkerRankingQuery(DateRangeFilter, ActivityTypeFilter):
    """Query filter schema for worker cost rankings."""

    top: int = required_top_field()
    role: Optional[str] = Field(default=None, alias="rol")

    @field_validator("role", mode="before")
    @classmethod
    def sanitize_role(query_schema_class, raw_value):
        """Strip whitespace from the optional role filter.

        Args:
            raw_value (Any): Raw query parameter value.

        Returns:
            str | None: Trimmed role or None.
        """
        return clean_optional_text(raw_value)


class WorkforceMonthlyQuery(DateRangeFilter, ActivityTypeFilter):
    """Query filter schema for monthly or activity-grouped labor evolution."""

    group_by: Literal[GROUP_BY_MONTH, GROUP_BY_ACTIVITY] = Field(default=DEFAULT_GROUP_BY, alias="agrupar_por")

    @field_validator("group_by", mode="before")
    @classmethod
    def sanitize_group_by(query_schema_class, raw_value):
        """Normalize the grouping criterion to lowercase.

        Args:
            raw_value (Any): Raw query parameter value.

        Returns:
            str: Lowercase criterion, ``DEFAULT_GROUP_BY`` when omitted.
        """
        cleaned = clean_optional_text(raw_value)
        return cleaned.lower() if cleaned else DEFAULT_GROUP_BY


class PlotsBySoilQuery(QueryModel):
    """Query filter schema for plot distribution by soil type."""

    in_use: Optional[bool] = Field(default=None, alias="en_uso")
    top: Optional[int] = optional_top_field()

    @field_validator("in_use", mode="before")
    @classmethod
    def sanitize_in_use_flag(query_schema_class, raw_value):
        """Parse the optional boolean in-use filter.

        Args:
            raw_value (Any): Raw query parameter value.

        Returns:
            bool | None: Parsed flag or None.
        """
        return parse_optional_boolean(raw_value)
