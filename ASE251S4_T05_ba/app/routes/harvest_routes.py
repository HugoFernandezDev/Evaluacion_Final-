"""Harvest yield and quality indicator routes."""
from flask import Blueprint, request
from app.config.cache import cache
from app.schemas.query_schema import HarvestFilterQuery
from app.services.harvest_service import harvest_service
from app.services.section_dashboard_service import section_dashboard_service
from app.utils.constants import DEFAULT_CACHE_TIMEOUT_SECONDS
from app.utils.response import success_response

harvest_bp = Blueprint("harvest", __name__)


def _parse_harvest_filters():
    """Validate the harvest query string shared by every harvest endpoint.

    Returns:
        HarvestFilterQuery: Validated harvest filters.
    """
    return HarvestFilterQuery(**request.args.to_dict())


@harvest_bp.get("/resumen")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS, query_string=True)
def harvest_summary():
    """Return KPI summary cards for harvest volume, spoilage, and efficiency.

    Returns:
        tuple[Response, int]: Standard success envelope with summary KPIs.
    """
    return success_response(harvest_service.get_summary(_parse_harvest_filters()))


@harvest_bp.get("/calidad")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS, query_string=True)
def harvest_quality():
    """Return optimal versus spoilage harvest distribution for pie charts.

    Returns:
        tuple[Response, int]: Standard success envelope with quality breakdown.
    """
    return success_response(harvest_service.get_quality_breakdown(_parse_harvest_filters()))


@harvest_bp.get("/por-cultivo")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS, query_string=True)
def harvest_by_crop():
    """Return harvest production and spoilage totals grouped by crop.

    Returns:
        tuple[Response, int]: Standard success envelope with crop breakdown.
    """
    return success_response(harvest_service.get_by_crop(_parse_harvest_filters()))


@harvest_bp.get("/mensual")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS, query_string=True)
def harvest_monthly():
    """Return chronological monthly evolution of harvested kilograms.

    Returns:
        tuple[Response, int]: Standard success envelope with monthly time series.
    """
    monthly_rows = harvest_service.get_monthly_series(_parse_harvest_filters())
    message = (
        "OK"
        if monthly_rows
        else "No se encontraron registros para los filtros seleccionados"
    )
    return success_response(monthly_rows, message=message)


@harvest_bp.get("/por-responsable")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS, query_string=True)
def harvest_by_supervisor():
    """Return harvest performance metrics grouped by supervisor.

    Returns:
        tuple[Response, int]: Standard success envelope with supervisor rows.
    """
    return success_response(harvest_service.get_by_supervisor(_parse_harvest_filters()))


@harvest_bp.get("/rendimiento-parcela")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS, query_string=True)
def harvest_yield_by_plot():
    """Return kg/ha yield per plot crossing SQL Server harvests and MongoDB plots.

    Returns:
        tuple[Response, int]: Standard success envelope with plot yield metrics.
    """
    return success_response(harvest_service.get_yield_by_plot(_parse_harvest_filters()))


@harvest_bp.get("/seccion")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS, query_string=True)
def harvest_section():
    """Return all harvest section indicators combined in one response.

    Returns:
        tuple[Response, int]: Standard success envelope with full section data.
    """
    return success_response(section_dashboard_service.get_harvest_section(_parse_harvest_filters()))
