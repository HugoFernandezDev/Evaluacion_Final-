"""Plot distribution analytics by soil type (MongoDB plots)."""
from app.repositories.mongodb.master_repository import master_repository
from app.utils.dataframe import apply_optional_top, compute_percentage, to_records


class PlotService:
    """Computes plot counts, hectares and estimated production by soil type."""

    def get_plots_by_soil(self, filters=None):
        """Group active MongoDB plots by soil type with hectare share percentages.

        Args:
            filters (PlotsBySoilQuery | None): Optional in-use flag and top limit.

        Returns:
            list[dict]: Plot counts, hectares, and estimated production by soil type.
        """
        plots_frame = master_repository.fetch_plots()
        active_plots = plots_frame[plots_frame["estado"]]
        in_use_filter = getattr(filters, "in_use", None)
        if in_use_filter is not None:
            active_plots = active_plots[active_plots["en_uso"] == bool(in_use_filter)]
        if active_plots.empty:
            return []
        grouped_frame = active_plots.groupby("tipo_suelo", as_index=False).agg(
            total_parcelas=("id", "count"),
            hectareas=("area_hectareas", "sum"),
            en_uso=("en_uso", "sum"),
            produccion_estimada_kg=("produccion_estimada_kg", "sum"),
        ).sort_values("hectareas", ascending=False)
        total_hectares = grouped_frame["hectareas"].sum()
        grouped_frame["porcentaje_hectareas"] = [
            compute_percentage(hectares, total_hectares) for hectares in grouped_frame["hectareas"]
        ]
        return to_records(apply_optional_top(grouped_frame, filters))


plot_service = PlotService()
