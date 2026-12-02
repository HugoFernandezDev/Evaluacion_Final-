"""Cultivated acreage analytics grouped by current crop (MongoDB plots)."""
from collections import defaultdict
from app.repositories.mongodb.plot_repository import plot_repository
from app.utils.constants import (
    COMPANY_NAME,
    DEFAULT_DECIMAL_PLACES,
    DEFAULT_LOCATION_LABEL,
    NO_CROP_LABEL,
    PERCENTAGE_ONE_DECIMAL,
    ZERO_AMOUNT,
    ZERO_PERCENT_LABEL,
)
from app.utils.dataframe import compute_percentage
from app.utils.documents import format_percentage, parse_float


def _extract_plot_crop(document):
    """Read the current crop name, which may be a plain string or an embedded variety.

    Args:
        document (dict): Raw plot document.

    Returns:
        str: Crop name or ``NO_CROP_LABEL`` when the plot is empty.
    """
    crop_value = document.get("cultivo_actual") or document.get("cultivoActual")
    if isinstance(crop_value, dict):
        crop_value = crop_value.get("variedad")
    return crop_value or NO_CROP_LABEL


def _extract_plot_hectares(document):
    """Read the plot area accepting every field name used by the transactional backend.

    Args:
        document (dict): Raw plot document.

    Returns:
        float: Plot area in hectares.
    """
    raw_area = (
        document.get("area_hectareas")
        or document.get("areaHectareas")
        or document.get("hectareas")
    )
    return parse_float(raw_area)


def _aggregate_plots_by_crop(documents):
    """Accumulate lot count, hectares and farms per crop.

    Args:
        documents (list[dict]): Raw plot documents.

    Returns:
        list[tuple[str, dict]]: Crop metrics sorted by hectares, largest first.
    """
    buckets = defaultdict(lambda: {"lots": 0, "hectares": 0.0, "farms": set()})
    for document in documents:
        bucket = buckets[_extract_plot_crop(document)]
        bucket["lots"] += 1
        bucket["hectares"] += _extract_plot_hectares(document)
        bucket["farms"].add(
            document.get("fundo") or document.get("ubicacion") or DEFAULT_LOCATION_LABEL
        )
    return sorted(buckets.items(), key=lambda pair: pair[1]["hectares"], reverse=True)


def _build_crop_row(crop_name, metrics, total_hectares):
    """Build the report row for one crop.

    Args:
        crop_name (str): Crop name.
        metrics (dict): Aggregated metrics for the crop.
        total_hectares (float): Hectares across all crops.

    Returns:
        dict: Crop row with hectare share and farm list.
    """
    hectares = round(metrics["hectares"], DEFAULT_DECIMAL_PLACES)
    share_pct = compute_percentage(hectares, total_hectares, decimals=PERCENTAGE_ONE_DECIMAL)
    return {
        "cultivo": crop_name,
        "cantidad_parcelas": metrics["lots"],
        "hectareas": hectares,
        "porcentaje": format_percentage(share_pct),
        "fundos": sorted(metrics["farms"]),
    }


def _summarize_leading_crop(breakdown):
    """Extract the crop with most hectares from the sorted breakdown.

    Args:
        breakdown (list[dict]): Crop rows sorted by hectares.

    Returns:
        dict | None: Leading crop summary, or None when there are no plots.
    """
    if not breakdown:
        return None
    top_row = breakdown[0]
    return {
        "cultivo": top_row["cultivo"],
        "hectareas": top_row["hectareas"],
        "porcentaje_del_terreno": top_row["porcentaje"],
    }


class CropAcreageService:
    """Computes cultivated hectares and plot counts by current crop."""

    def __init__(self, plots_repo=None):
        """Initialize the service with the plot repository.

        Args:
            plots_repo (PlotRepository | None): Optional repository override for tests.
        """
        self.plot_repo = plots_repo or plot_repository

    def get_plot_hectares_by_crop(self):
        """Compute total cultivated acreage grouped by current crop.

        Returns:
            dict: Total hectares, lot counts, leading crop, breakdown, and recommendation.
        """
        sorted_buckets = _aggregate_plots_by_crop(self.plot_repo.find_all())
        total_hectares = sum(metrics["hectares"] for _, metrics in sorted_buckets)
        breakdown = [_build_crop_row(name, metrics, total_hectares) for name, metrics in sorted_buckets]
        leading_crop = _summarize_leading_crop(breakdown)
        lead_crop = leading_crop["cultivo"] if leading_crop else NO_CROP_LABEL
        lead_ha = leading_crop["hectareas"] if leading_crop else ZERO_AMOUNT
        lead_pct = leading_crop["porcentaje_del_terreno"] if leading_crop else ZERO_PERCENT_LABEL
        return {
            "titulo": "Hectáreas y Presupuesto por Cultivo",
            "empresa": COMPANY_NAME,
            "total_hectareas": round(total_hectares, DEFAULT_DECIMAL_PLACES),
            "total_parcelas_registradas": sum(metrics["lots"] for _, metrics in sorted_buckets),
            "cultivo_con_mas_hectareas": leading_crop,
            "detalle_cultivos": breakdown,
            "toma_de_decision": (
                f"El cultivo de '{lead_crop}' concentra {lead_ha} ha ({lead_pct} del total). "
                "La decisión agronómica es concentrar la programación de fertirriego y el "
                "personal de cuadrilla en este cultivo para maximizar el rendimiento exportable."
            ),
        }


crop_acreage_service = CropAcreageService()
