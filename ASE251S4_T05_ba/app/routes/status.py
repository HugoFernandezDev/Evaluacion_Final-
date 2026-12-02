"""Health and service status blueprint delegating database checks to HealthService."""
from http import HTTPStatus
from flask import Blueprint, jsonify
from app.services.health_service import health_service
from app.utils.constants import (
    DATABASE_STATUS_ROUTE,
    ROOT_STATUS_ROUTE,
    SERVICE_VERSION,
    SWAGGER_DOCS_ROUTE,
)

status_bp = Blueprint("status", __name__)


@status_bp.route(ROOT_STATUS_ROUTE, methods=["GET"])
def root_status():
    """Return operational metadata for the analytics backend root route.

    Returns:
        Response: JSON payload confirming service status and documentation path.
    """
    return jsonify(
        {
            "estado": "Operativo",
            "servicio": "Backend Analítico AgroPacayales",
            "asignatura": "PIT - Proyectos de Innovación Tecnológica",
            "equipo": "Grupo T05",
            "version": SERVICE_VERSION,
            "swagger_docs": SWAGGER_DOCS_ROUTE,
            "mensaje": "Backend Analitico funcionando correctamente",
        }
    )


@status_bp.route(DATABASE_STATUS_ROUTE, methods=["GET"])
def database_status():
    """Validate MongoDB connectivity and list available collections via HealthService.

    Returns:
        tuple[Response, int]: Diagnostics JSON payload and HTTP status code.
    """
    database_status_report = health_service.get_database_status()
    status_code = HTTPStatus.OK if database_status_report.get("connected") else HTTPStatus.INTERNAL_SERVER_ERROR
    return jsonify(database_status_report), status_code
