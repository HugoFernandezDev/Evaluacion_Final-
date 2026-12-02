"""Workforce, labor cost, and plot soil indicator routes."""
from flask import Blueprint, request
from app.config.cache import cache
from app.schemas.query_schema import (
    PlotsBySoilQuery,
    WorkerRankingQuery,
    WorkforceFilterQuery,
    WorkforceMonthlyQuery,
    WorkforceRoleQuery,
)
from app.services.plot_service import plot_service
from app.services.section_dashboard_service import section_dashboard_service
from app.services.workforce_service import workforce_service
from app.utils.constants import DEFAULT_CACHE_TIMEOUT_SECONDS
from app.utils.response import success_response

workforce_bp = Blueprint("workforce", __name__)


@workforce_bp.get("/resumen")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS, query_string=True)
def workforce_summary():
    """Return KPI summary cards for headcount, worked hours, and labor costs.

    Returns:
        tuple[Response, int]: Standard success envelope with workforce summary.
    """
    filters = WorkforceFilterQuery(**request.args.to_dict())
    return success_response(workforce_service.get_summary(filters))


@workforce_bp.get("/por-rol")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS, query_string=True)
def workforce_by_role():
    """Return active or inactive workforce distribution grouped by role.

    Returns:
        tuple[Response, int]: Standard success envelope with role counts.
    """
    filters = WorkforceRoleQuery(**request.args.to_dict())
    return success_response(workforce_service.get_by_role(filters))


@workforce_bp.get("/mano-obra-por-actividad")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS, query_string=True)
def labor_by_activity():
    """Return worked hours and labor cost grouped by field activity type.

    Returns:
        tuple[Response, int]: Standard success envelope with activity labor rows.
    """
    filters = WorkforceFilterQuery(**request.args.to_dict())
    return success_response(workforce_service.get_labor_by_activity(filters))


@workforce_bp.get("/ranking-trabajadores")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS, query_string=True)
def worker_ranking():
    """Return top workers ranked by accumulated labor cost across databases.

    Returns:
        tuple[Response, int]: Standard success envelope with worker rankings.
    """
    filters = WorkerRankingQuery(**request.args.to_dict())
    return success_response(workforce_service.get_worker_ranking(filters))


@workforce_bp.get("/mensual")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS, query_string=True)
def workforce_monthly():
    """Return monthly or activity-grouped evolution of hours and labor costs.

    Returns:
        tuple[Response, int]: Standard success envelope with labor evolution series.
    """
    filters = WorkforceMonthlyQuery(**request.args.to_dict())
    evolution_rows = workforce_service.get_monthly_evolution(filters)
    message = (
        "OK"
        if evolution_rows
        else "No se encontraron registros para los filtros seleccionados"
    )
    return success_response(evolution_rows, message=message)


@workforce_bp.get("/parcelas-por-suelo")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS, query_string=True)
def plots_by_soil():
    """Return active plot counts, acreage, and estimated yield by soil type.

    Returns:
        tuple[Response, int]: Standard success envelope with soil breakdown.
    """
    filters = PlotsBySoilQuery(**request.args.to_dict())
    return success_response(plot_service.get_plots_by_soil(filters))


@workforce_bp.get("/seccion")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS)
def workforce_section():
    """Return all workforce section indicators combined in one response.

    Returns:
        tuple[Response, int]: Standard success envelope with full section data.
    """
    return success_response(section_dashboard_service.get_workforce_section())
