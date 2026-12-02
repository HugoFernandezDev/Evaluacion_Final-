"""Executive dashboard overview route."""
from flask import Blueprint
from app.config.cache import cache
from app.services.dashboard_service import dashboard_service
from app.utils.constants import DEFAULT_CACHE_TIMEOUT_SECONDS
from app.utils.response import success_response

dashboard_bp = Blueprint("dashboard", __name__)


@dashboard_bp.get("/general")
@cache.cached(timeout=DEFAULT_CACHE_TIMEOUT_SECONDS)
def general_dashboard():
    """Return the consolidated executive dashboard across all three domains.

    Returns:
        tuple[Response, int]: Standard success envelope with executive KPIs.
    """
    return success_response(
        dashboard_service.get_general_overview(),
        message="Dashboard general generado",
    )
