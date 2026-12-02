"""Core harvest volume, quality, crop, and monthly analytics (SQL Server)."""
import pandas as pd
from app.repositories.sqlserver.transaction_repository import transaction_repository
from app.utils.constants import (
    DEFAULT_DECIMAL_PLACES,
    DEFAULT_MISSING_CROP_LABEL,
    DEFAULT_MISSING_LABEL,
    MONTH_PERIOD_FORMAT,
)
from app.utils.dataframe import (
    apply_optional_top,
    coerce_numeric_columns,
    compute_percentage,
    to_records,
)


def load_harvest_details(filters=None):
    """Load harvest detail rows and normalize kilos, dates, and text labels.

    Args:
        filters (HarvestFilterQuery | None): Optional date, crop, and supervisor filters.

    Returns:
        pd.DataFrame: Normalized harvest rows including ``kilos_totales``.
    """
    harvest_dataframe = transaction_repository.fetch_harvest_details(filters=filters)
    harvest_dataframe = coerce_numeric_columns(harvest_dataframe, ["kilos_optimos", "kilos_merma"])
    harvest_dataframe["kilos_totales"] = (
        harvest_dataframe["kilos_optimos"] + harvest_dataframe["kilos_merma"]
    )
    harvest_dataframe["fecha_cosecha"] = pd.to_datetime(
        harvest_dataframe["fecha_cosecha"], errors="coerce"
    )
    harvest_dataframe["cultivo"] = harvest_dataframe["cultivo"].fillna(DEFAULT_MISSING_CROP_LABEL)
    harvest_dataframe["responsable"] = harvest_dataframe["responsable"].fillna(DEFAULT_MISSING_LABEL)
    return harvest_dataframe


def append_spoilage_rate(grouped_harvest_dataframe):
    """Add the spoilage percentage of each harvest group.

    Args:
        grouped_harvest_dataframe (pd.DataFrame): Harvest totals with ``kilos_merma`` and ``kilos_totales``.

    Returns:
        pd.DataFrame: The same DataFrame with ``tasa_merma_pct``.
    """
    grouped_harvest_dataframe["tasa_merma_pct"] = [
        compute_percentage(spoilage_kg, total_kg)
        for spoilage_kg, total_kg in zip(
            grouped_harvest_dataframe["kilos_merma"], grouped_harvest_dataframe["kilos_totales"]
        )
    ]
    return grouped_harvest_dataframe


class HarvestMetricsService:
    """Computes core harvest KPIs, quality shares, crop totals, and monthly series."""

    def get_summary(self, filters=None):
        """Compute KPI summary totals for optimal, spoilage, and efficiency metrics.

        Args:
            filters (HarvestFilterQuery | None): Optional harvest filters.

        Returns:
            dict: Aggregated harvest KPI card metrics.
        """
        harvest_dataframe = load_harvest_details(filters)
        optimal_kilos = float(harvest_dataframe["kilos_optimos"].sum())
        spoilage_kilos = float(harvest_dataframe["kilos_merma"].sum())
        total_kilos = optimal_kilos + spoilage_kilos
        return {
            "total_cosechas": int(harvest_dataframe["id_harvest"].nunique()),
            "kilos_optimos": round(optimal_kilos, DEFAULT_DECIMAL_PLACES),
            "kilos_merma": round(spoilage_kilos, DEFAULT_DECIMAL_PLACES),
            "kilos_totales": round(total_kilos, DEFAULT_DECIMAL_PLACES),
            "tasa_merma_pct": compute_percentage(spoilage_kilos, total_kilos),
            "eficiencia_cosecha_pct": compute_percentage(optimal_kilos, total_kilos),
        }

    def get_quality_breakdown(self, filters=None):
        """Compute exportable versus spoilage harvest proportions.

        Args:
            filters (HarvestFilterQuery | None): Optional harvest filters.

        Returns:
            list[dict]: Two-element quality breakdown list.
        """
        harvest_dataframe = load_harvest_details(filters)
        optimal_kilos = float(harvest_dataframe["kilos_optimos"].sum())
        spoilage_kilos = float(harvest_dataframe["kilos_merma"].sum())
        total_kilos = optimal_kilos + spoilage_kilos
        return [
            {
                "categoria": "Óptimo (exportable)",
                "kilos": round(optimal_kilos, DEFAULT_DECIMAL_PLACES),
                "porcentaje": compute_percentage(optimal_kilos, total_kilos),
            },
            {
                "categoria": "Merma",
                "kilos": round(spoilage_kilos, DEFAULT_DECIMAL_PLACES),
                "porcentaje": compute_percentage(spoilage_kilos, total_kilos),
            },
        ]

    def get_by_crop(self, filters=None):
        """Aggregate harvest volumes and spoilage rates grouped by crop.

        Args:
            filters (HarvestFilterQuery | None): Optional date, supervisor, and top filters.

        Returns:
            list[dict]: Crop yield rows sorted by total kilos descending.
        """
        harvest_dataframe = load_harvest_details(filters)
        valid_details = harvest_dataframe[harvest_dataframe["id_harvest_detail"].notna()]
        grouped_crops = (
            valid_details.groupby("cultivo", as_index=False)
            .agg(
                kilos_optimos=("kilos_optimos", "sum"),
                kilos_merma=("kilos_merma", "sum"),
                kilos_totales=("kilos_totales", "sum"),
                registros=("id_harvest_detail", "count"),
            )
            .sort_values("kilos_totales", ascending=False)
        )
        return to_records(append_spoilage_rate(apply_optional_top(grouped_crops, filters)))

    def get_monthly_series(self, filters=None):
        """Aggregate harvest volumes by YYYY-MM period.

        Args:
            filters (HarvestFilterQuery | None): Optional date, crop, and supervisor filters.

        Returns:
            list[dict]: Chronologically ordered monthly harvest series.
        """
        dated_harvests = load_harvest_details(filters).dropna(subset=["fecha_cosecha"])
        if dated_harvests.empty:
            return []
        dated_harvests["periodo"] = dated_harvests["fecha_cosecha"].dt.strftime(MONTH_PERIOD_FORMAT)
        monthly_totals = (
            dated_harvests.groupby("periodo", as_index=False)
            .agg(
                total_cosechas=("id_harvest", "nunique"),
                kilos_optimos=("kilos_optimos", "sum"),
                kilos_merma=("kilos_merma", "sum"),
                kilos_totales=("kilos_totales", "sum"),
            )
            .sort_values("periodo")
        )
        return to_records(append_spoilage_rate(monthly_totals))


harvest_metrics_service = HarvestMetricsService()
