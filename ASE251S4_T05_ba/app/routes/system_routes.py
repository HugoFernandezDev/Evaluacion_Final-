"""System routes for static dashboard page, indicator catalog, and health checks."""
from flask import Blueprint, current_app, send_from_directory
from app.config.indicator_catalog import INDICATOR_CATALOG
from app.services.health_service import health_service
from app.utils.constants import (
    HEALTH_CHECK_ROUTE,
    INDICATOR_CATALOG_ROUTE,
    STATIC_DASHBOARD_FILENAME,
    STATIC_DASHBOARD_ROUTE,
)
from app.utils.response import success_response

system_bp = Blueprint("system", __name__)


@system_bp.get(STATIC_DASHBOARD_ROUTE)
def static_dashboard():
    """Serve the embedded static analytics dashboard page.

    Returns:
        Response: The static ``dashboard.html`` file.
    """
    return send_from_directory(current_app.static_folder, STATIC_DASHBOARD_FILENAME)


@system_bp.get(INDICATOR_CATALOG_ROUTE)
def indicator_catalog():
    """Return the catalog of all domain analytics indicators.

    Returns:
        tuple[Response, int]: Standard success envelope with the catalog.
    """
    return success_response(INDICATOR_CATALOG)


@system_bp.get(HEALTH_CHECK_ROUTE)
def health_check():
    """Return Kubernetes liveness/readiness status via HealthService.

    Returns:
        tuple[Response, int]: Standard success envelope with service health.
    """
    return success_response(
        health_service.get_service_health(),
        message="Backend analítico operando correctamente",
    )
