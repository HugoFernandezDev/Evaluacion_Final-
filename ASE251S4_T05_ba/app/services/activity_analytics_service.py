"""Field activity execution and cost analytics service (SQL Server)."""
from app.repositories.sqlserver.transaction_repository import transaction_repository
from app.utils.constants import DEFAULT_DECIMAL_PLACES, DEFAULT_MISSING_LABEL, ZERO_AMOUNT
from app.utils.dataframe import apply_optional_top, coerce_numeric_columns, compute_percentage, to_records


def _enrich_activity_metrics(grouped_frame):
    """Round costs and add the completion percentage per activity group.

    Args:
        grouped_frame (pd.DataFrame): Activities grouped by type.

    Returns:
        pd.DataFrame: The same frame with rounded costs, completion rate and alias columns.
    """
    grouped_frame["costo_total"] = grouped_frame["costo_total"].round(DEFAULT_DECIMAL_PLACES)
    grouped_frame["costo_promedio"] = grouped_frame["costo_promedio"].round(DEFAULT_DECIMAL_PLACES)
    grouped_frame["porcentaje_completadas"] = [
        compute_percentage(completed, total)
        for completed, total in zip(grouped_frame["completadas"], grouped_frame["total_actividades"])
    ]
    # Preserve legacy alias keys consumed by existing dashboard charts
    grouped_frame["total"] = grouped_frame["total_actividades"]
    grouped_frame["costo_acumulado"] = grouped_frame["costo_total"]
    grouped_frame["tasa_cumplimiento_pct"] = grouped_frame["porcentaje_completadas"]
    return grouped_frame


class ActivityAnalyticsService:
    """Computes field activity execution, completion, and cost metrics."""

    def _load_activities(self, filters=None):
        """Load field activities and normalize their cost, completion and type columns.

        Args:
            filters (ActivityFilterQuery | None): Optional date, type and completion filters.

        Returns:
            pd.DataFrame: Normalized activity rows.
        """
        activities_dataframe = transaction_repository.fetch_activities(filters=filters)
        activities_dataframe = coerce_numeric_columns(activities_dataframe, ["costo_total"])
        activities_dataframe["completado"] = (
            activities_dataframe["completado"].fillna(False).astype(bool)
        )
        activities_dataframe["tipo_actividad"] = (
            activities_dataframe["tipo_actividad"].fillna(DEFAULT_MISSING_LABEL).str.upper()
        )
        return activities_dataframe

    def get_activities_summary(self, filters=None):
        """Compute summary KPI cards for field activities.

        Args:
            filters (ActivityFilterQuery | None): Optional date, type, and completion filters.

        Returns:
            dict: Activity count, completion rate, and cost summary.
        """
        activities_frame = self._load_activities(filters)
        total_count = len(activities_frame)
        completed_count = int(activities_frame["completado"].sum())
        total_cost = round(float(activities_frame["costo_total"].sum()), DEFAULT_DECIMAL_PLACES)
        average_cost = (
            round(float(activities_frame["costo_total"].mean()), DEFAULT_DECIMAL_PLACES)
            if total_count
            else ZERO_AMOUNT
        )
        return {
            "total_actividades": total_count,
            "actividades_completadas": completed_count,
            "actividades_pendientes": total_count - completed_count,
            "tasa_cumplimiento_pct": compute_percentage(completed_count, total_count),
            "costo_total_acumulado": total_cost,
            "costo_promedio_actividad": average_cost,
        }

    def get_activities_by_type(self, filters=None):
        """Aggregate activity counts, costs, and completion rates by activity type.

        Args:
            filters (ActivityFilterQuery | None): Optional activity filter query.

        Returns:
            list[dict]: Activity breakdown rows sorted by total cost descending.
        """
        activities_frame = self._load_activities(filters)
        if activities_frame.empty:
            return []
        grouped_frame = (
            activities_frame.groupby("tipo_actividad", as_index=False)
            .agg(
                total_actividades=("id_actividad", "count"),
                costo_total=("costo_total", "sum"),
                costo_promedio=("costo_total", "mean"),
                completadas=("completado", "sum"),
            )
            .sort_values("costo_total", ascending=False)
        )
        enriched_frame = _enrich_activity_metrics(grouped_frame)
        return to_records(apply_optional_top(enriched_frame, filters))


activity_analytics_service = ActivityAnalyticsService()
