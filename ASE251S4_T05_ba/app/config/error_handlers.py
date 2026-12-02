"""Centralized Flask error handlers for validation, domain, 404, and 500 errors."""
from http import HTTPStatus
import logging
from pydantic import ValidationError
from app.config.settings import settings
from app.utils.exceptions import AnalyticsError
from app.utils.response import error_response

logger = logging.getLogger("AgroPacayalesAnalytics")

VALIDATION_ERROR_MESSAGE = "Datos de entrada inválidos"
NOT_FOUND_ERROR_MESSAGE = "El endpoint analítico solicitado no existe"
INTERNAL_ERROR_MESSAGE = "Error Interno del Servidor Analítico"
GENERIC_INTERNAL_DETAIL = "Ocurrió un error inesperado en el backend analítico."


def handle_validation_error(validation_error):
    """Translate a Pydantic validation error into an HTTP 422 response.

    Args:
        validation_error (ValidationError): Validation error raised by a schema.

    Returns:
        tuple[Response, int]: Error envelope listing each invalid field.
    """
    field_errors = [
        {"campo": ".".join(map(str, field_issue["loc"])), "detalle": field_issue["msg"]}
        for field_issue in validation_error.errors()
    ]
    return error_response(
        VALIDATION_ERROR_MESSAGE,
        status_code=HTTPStatus.UNPROCESSABLE_ENTITY,
        errors=field_errors,
    )


def handle_analytics_error(analytics_error):
    """Translate a domain error into its declared HTTP status.

    Args:
        analytics_error (AnalyticsError): Domain error carrying message and status code.

    Returns:
        tuple[Response, int]: Error envelope with the domain status code.
    """
    logger.error("Analytics domain error (%s): %s", analytics_error.status_code, analytics_error.message)
    return error_response(analytics_error.message, status_code=analytics_error.status_code)


def handle_not_found_error(_not_found_error):
    """Return a 404 envelope for unknown analytics endpoints.

    Args:
        _not_found_error (NotFound): Unused Werkzeug HTTP 404 exception.

    Returns:
        tuple[Response, int]: Error envelope with HTTP 404.
    """
    return error_response(NOT_FOUND_ERROR_MESSAGE, status_code=HTTPStatus.NOT_FOUND)


def handle_internal_error(internal_error):
    """Log an unexpected error and return an HTTP 500 envelope.

    Args:
        internal_error (Exception): Unhandled runtime exception.

    Returns:
        tuple[Response, int]: Error envelope; details are only exposed in debug mode.
    """
    logger.error("Unhandled internal server error: %s", internal_error, exc_info=True)
    detail = str(internal_error) if settings.FLASK_DEBUG else GENERIC_INTERNAL_DETAIL
    return error_response(
        INTERNAL_ERROR_MESSAGE,
        status_code=HTTPStatus.INTERNAL_SERVER_ERROR,
        errors={"error_detail": detail},
    )


def register_error_handlers(flask_app):
    """Register validation, domain, 404, and 500 error handlers on a Flask app.

    Args:
        flask_app (Flask): Application instance receiving the handlers.
    """
    flask_app.register_error_handler(ValidationError, handle_validation_error)
    flask_app.register_error_handler(AnalyticsError, handle_analytics_error)
    flask_app.register_error_handler(HTTPStatus.NOT_FOUND, handle_not_found_error)
    flask_app.register_error_handler(HTTPStatus.INTERNAL_SERVER_ERROR, handle_internal_error)
