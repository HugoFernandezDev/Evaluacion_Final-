"""Field activity execution and supply inventory indicator routes."""
from flask import Blueprint, request
from app.config.cache import cache
from app.schemas.query_schema import (
    ActivityFilterQuery,
    CriticalStockQuery,
    SupplyByTypeQuery,
    SupplyConsumptionQuery,
    SupplySummaryQuery,
)
from app.services.activity_analytics_service import activity_analytics_service
from app.services.section_dashboard_service import section_dashboard_service
from app.services.supply_inventory_service import supply_inventory_service
from app.utils.constants import (
    CRITICAL_STOCK_CACHE_TIMEOUT_SECONDS,
    DEFAULT_CACHE_TIMEOUT_SECONDS,
)
from app.utils.response import success_response

field_operations_bp = Blueprint("field_operations", __name__)


@field_operations_bp.get("/actividades/resumen")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS, query_string=True)
def activities_summary():
    """Return KPI summary cards for field activity counts, compliance, and cost.

    Returns:
        tuple[Response, int]: Standard success envelope with activity summary.
    """
    filters = ActivityFilterQuery(**request.args.to_dict())
    return success_response(activity_analytics_service.get_activities_summary(filters))


@field_operations_bp.get("/actividades/por-tipo")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS, query_string=True)
def activities_by_type():
    """Return activity cost and completion breakdown grouped by activity type.

    Returns:
        tuple[Response, int]: Standard success envelope with activity type rows.
    """
    filters = ActivityFilterQuery(**request.args.to_dict())
    activity_rows = activity_analytics_service.get_activities_by_type(filters)
    message = (
        "OK"
        if activity_rows
        else "No se encontraron actividades para los filtros especificados"
    )
    return success_response(activity_rows, message=message)


@field_operations_bp.get("/insumos/resumen")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS, query_string=True)
def supplies_summary():
    """Return KPI summary cards for active supply inventory and valuation.

    Returns:
        tuple[Response, int]: Standard success envelope with inventory summary.
    """
    filters = SupplySummaryQuery(**request.args.to_dict())
    return success_response(supply_inventory_service.get_supplies_summary(filters))


@field_operations_bp.get("/insumos/por-tipo")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS, query_string=True)
def supplies_by_type():
    """Return supply inventory distribution grouped by supply category.

    Returns:
        tuple[Response, int]: Standard success envelope with category valuation.
    """
    filters = SupplyByTypeQuery(**request.args.to_dict())
    return success_response(supply_inventory_service.get_supplies_by_type(filters))


@field_operations_bp.get("/insumos/stock-critico")
@cache.cached(timeout=CRITICAL_STOCK_CACHE_TIMEOUT_SECONDS, query_string=True)
def critical_stock():
    """Return active supplies whose stock is at or below the critical threshold.

    Returns:
        tuple[Response, int]: Standard success envelope with low-stock items.
    """
    filters = CriticalStockQuery(**request.args.to_dict())
    return success_response(supply_inventory_service.get_critical_stock(filters))


@field_operations_bp.get("/insumos/consumo")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS, query_string=True)
def supply_consumption():
    """Return top consumed supplies crossing SQL Server usage and MongoDB stock.

    Returns:
        tuple[Response, int]: Standard success envelope with supply consumption rows.
    """
    filters = SupplyConsumptionQuery(**request.args.to_dict())
    return success_response(supply_inventory_service.get_supply_consumption(filters))


@field_operations_bp.get("/seccion")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS)
def field_operations_section():
    """Return all field activity and supply indicators combined in one response.

    Returns:
        tuple[Response, int]: Standard success envelope with full section data.
    """
    return success_response(section_dashboard_service.get_field_operations_section())
