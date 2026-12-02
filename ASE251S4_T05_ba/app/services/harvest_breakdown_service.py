"""Supervisor performance and plot yield harvest analytics (SQL Server + MongoDB)."""
from app.repositories.mongodb.master_repository import master_repository
from app.services.harvest_metrics_service import append_spoilage_rate, load_harvest_details
from app.utils.constants import DEFAULT_DECIMAL_PLACES, MISSING_PLOT_LABEL, ZERO_AMOUNT
from app.utils.dataframe import apply_optional_top, to_records


def _append_plot_yield(merged_plot_dataframe):
    """Add kg/ha yield for each plot, treating plots without area as zero yield.

    Args:
        merged_plot_dataframe (pd.DataFrame): Harvest totals merged with plot areas.

    Returns:
        pd.DataFrame: Plot rows with yield, sorted by total kilos descending.
    """
    merged_plot_dataframe["nombre"] = merged_plot_dataframe["nombre"].fillna(MISSING_PLOT_LABEL)
    merged_plot_dataframe["area_hectareas"] = merged_plot_dataframe["area_hectareas"].fillna(
        ZERO_AMOUNT
    )
    merged_plot_dataframe["rendimiento_kg_ha"] = [
        round(optimal_kg / area_ha, DEFAULT_DECIMAL_PLACES) if area_ha else ZERO_AMOUNT
        for optimal_kg, area_ha in zip(
            merged_plot_dataframe["kilos_optimos"], merged_plot_dataframe["area_hectareas"]
        )
    ]
    return merged_plot_dataframe.rename(columns={"nombre": "parcela"}).sort_values(
        "kilos_totales", ascending=False
    )


class HarvestBreakdownService:
    """Computes supervisor harvest rankings and cross-database kg/ha plot yields."""

    def get_by_supervisor(self, filters=None):
        """Aggregate harvest performance metrics grouped by supervisor.

        Args:
            filters (HarvestFilterQuery | None): Optional date, crop, and top filters.

        Returns:
            list[dict]: Supervisor harvest performance rows.
        """
        harvest_dataframe = load_harvest_details(filters)
        grouped_supervisors = (
            harvest_dataframe.groupby("responsable", as_index=False)
            .agg(
                total_cosechas=("id_harvest", "nunique"),
                kilos_optimos=("kilos_optimos", "sum"),
                kilos_merma=("kilos_merma", "sum"),
                kilos_totales=("kilos_totales", "sum"),
            )
            .sort_values("kilos_totales", ascending=False)
        )
        return to_records(append_spoilage_rate(apply_optional_top(grouped_supervisors, filters)))

    def get_yield_by_plot(self, filters=None):
        """Cross SQL Server harvests with MongoDB plots to compute kg/ha yield.

        Args:
            filters (HarvestFilterQuery | None): Optional date, crop, and top filters.

        Returns:
            list[dict]: Yield metrics per agricultural plot.
        """
        harvest_dataframe = load_harvest_details(filters)
        plot_harvests = harvest_dataframe[harvest_dataframe["id_parcela"].notna()]
        grouped_plots = plot_harvests.groupby("id_parcela", as_index=False).agg(
            kilos_optimos=("kilos_optimos", "sum"),
            kilos_merma=("kilos_merma", "sum"),
            kilos_totales=("kilos_totales", "sum"),
        )
        plots_dataframe = master_repository.fetch_plots()[
            ["id", "nombre", "area_hectareas", "tipo_suelo"]
        ]
        merged_plots = grouped_plots.merge(
            plots_dataframe, how="left", left_on="id_parcela", right_on="id"
        ).drop(columns=["id"])
        ranked_plots = _append_plot_yield(merged_plots)
        return to_records(apply_optional_top(ranked_plots, filters))


harvest_breakdown_service = HarvestBreakdownService()
