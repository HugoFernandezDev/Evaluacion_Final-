"""Labor cost, worked hours, and monthly workforce evolution analytics."""
import pandas as pd
from app.repositories.mongodb.master_repository import master_repository
from app.repositories.sqlserver.transaction_repository import transaction_repository
from app.utils.constants import (
    DEFAULT_DECIMAL_PLACES,
    DEFAULT_GROUP_BY,
    DEFAULT_MISSING_LABEL,
    GROUP_BY_ACTIVITY,
    MONTH_PERIOD_FORMAT,
    ZERO_AMOUNT,
)
from app.utils.dataframe import apply_optional_top, coerce_numeric_columns, to_records


def load_labor_assignments(filters=None):
    """Load assignment rows and normalize hours, costs, dates, and activity type.

    Args:
        filters (WorkforceFilterQuery | None): Optional date and activity filters.

    Returns:
        pd.DataFrame: Normalized assignment rows.
    """
    assignments_dataframe = transaction_repository.fetch_assignment_details(filters=filters)
    assignments_dataframe = coerce_numeric_columns(
        assignments_dataframe, ["horas_trabajadas", "costo_total_mano_obra", "costo_mano_obra"]
    )
    assignments_dataframe["fecha_asignacion"] = pd.to_datetime(
        assignments_dataframe["fecha_asignacion"], errors="coerce"
    )
    assignments_dataframe["tipo_actividad"] = (
        assignments_dataframe["tipo_actividad"].fillna(DEFAULT_MISSING_LABEL).str.upper()
    )
    return assignments_dataframe


def deduplicate_assignment_headers(assignments_dataframe):
    """Keep one row per assignment header.

    Hours and total labor cost live on the header row, so detail rows would count them twice.

    Args:
        assignments_dataframe (pd.DataFrame): Assignment header and detail rows.

    Returns:
        pd.DataFrame: One row per ``id_asignacion_cabecera``.
    """
    return assignments_dataframe.drop_duplicates(subset=["id_asignacion_cabecera"])


def _append_hourly_rate(labor_totals_dataframe):
    """Round hours and cost and add the average cost per hour.

    Args:
        labor_totals_dataframe (pd.DataFrame): Labor totals with ``horas`` and ``costo``.

    Returns:
        pd.DataFrame: The same DataFrame with ``costo_promedio_hora`` (zero when no hours).
    """
    labor_totals_dataframe["horas"] = labor_totals_dataframe["horas"].round(DEFAULT_DECIMAL_PLACES)
    labor_totals_dataframe["costo"] = labor_totals_dataframe["costo"].round(DEFAULT_DECIMAL_PLACES)
    hourly_rates = labor_totals_dataframe["costo"] / labor_totals_dataframe["horas"]
    labor_totals_dataframe["costo_promedio_hora"] = (
        hourly_rates.replace([float("inf"), float("-inf")], ZERO_AMOUNT)
        .fillna(ZERO_AMOUNT)
        .round(DEFAULT_DECIMAL_PLACES)
    )
    return labor_totals_dataframe


class WorkforceLaborService:
    """Computes workforce KPI summary, labor cost by activity, and monthly evolution."""

    def get_summary(self, filters=None):
        """Compute summary KPI cards for workforce headcount and labor costs.

        Args:
            filters (WorkforceFilterQuery | None): Optional date and activity filters.

        Returns:
            dict: Active/inactive users, total assignments, hours, and labor costs.
        """
        users_dataframe = master_repository.fetch_users()
        headers_dataframe = deduplicate_assignment_headers(load_labor_assignments(filters))
        total_hours = (
            float(headers_dataframe["horas_trabajadas"].sum())
            if len(headers_dataframe)
            else ZERO_AMOUNT
        )
        total_cost = (
            float(headers_dataframe["costo_total_mano_obra"].sum())
            if len(headers_dataframe)
            else ZERO_AMOUNT
        )
        active_users = int(users_dataframe["estado"].sum()) if len(users_dataframe) else 0
        average_rate = (
            round(total_cost / total_hours, DEFAULT_DECIMAL_PLACES) if total_hours else ZERO_AMOUNT
        )
        return {
            "usuarios_registrados": int(len(users_dataframe)),
            "usuarios_activos": active_users,
            "usuarios_inactivos": int(len(users_dataframe)) - active_users,
            "total_asignaciones": int(len(headers_dataframe)),
            "horas_trabajadas_totales": round(total_hours, DEFAULT_DECIMAL_PLACES),
            "costo_total_mano_obra": round(total_cost, DEFAULT_DECIMAL_PLACES),
            "costo_promedio_hora": average_rate,
        }

    def get_labor_by_activity(self, filters=None):
        """Aggregate worked hours and labor cost by field activity type.

        Args:
            filters (WorkforceFilterQuery | None): Optional date and top filters.

        Returns:
            list[dict]: Labor cost breakdown sorted by cost descending.
        """
        headers_dataframe = deduplicate_assignment_headers(load_labor_assignments(filters))
        if headers_dataframe.empty:
            return []
        grouped_activities = (
            headers_dataframe.groupby("tipo_actividad", as_index=False)
            .agg(
                asignaciones=("id_asignacion_cabecera", "count"),
                horas=("horas_trabajadas", "sum"),
                costo=("costo_total_mano_obra", "sum"),
            )
            .sort_values("costo", ascending=False)
        )
        return to_records(apply_optional_top(grouped_activities, filters))

    def get_monthly_evolution(self, filters=None):
        """Aggregate labor hours and costs by month or by activity type.

        Args:
            filters (WorkforceMonthlyQuery | None): Optional date, activity, and group_by filters.

        Returns:
            list[dict]: Aggregated labor evolution rows with average hourly rate.
        """
        headers_dataframe = deduplicate_assignment_headers(
            load_labor_assignments(filters)
        ).dropna(subset=["fecha_asignacion"])
        if headers_dataframe.empty:
            return []
        group_by = getattr(filters, "group_by", DEFAULT_GROUP_BY)
        group_column = "tipo_actividad" if group_by == GROUP_BY_ACTIVITY else "periodo"
        if group_by != GROUP_BY_ACTIVITY:
            headers_dataframe = headers_dataframe.assign(
                periodo=headers_dataframe["fecha_asignacion"].dt.strftime(MONTH_PERIOD_FORMAT)
            )
        grouped_evolution = (
            headers_dataframe.groupby(group_column, as_index=False)
            .agg(
                asignaciones=("id_asignacion_cabecera", "count"),
                horas=("horas_trabajadas", "sum"),
                costo=("costo_total_mano_obra", "sum"),
            )
            .sort_values(group_column)
        )
        return to_records(_append_hourly_rate(grouped_evolution))


workforce_labor_service = WorkforceLaborService()
