"""Standardized JSON response helpers for Flask routes."""
from http import HTTPStatus
from flask import jsonify


def success_response(payload, message="OK", status_code=HTTPStatus.OK):
    """Build a standardized successful JSON API response.

    Args:
        payload (Any): Serializable data body for the response.
        message (str | None): Optional human-readable status message.
        status_code (int): HTTP status code to return.

    Returns:
        tuple[Response, int]: Flask JSON response and HTTP status code.
    """
    return jsonify({"success": True, "message": message, "data": payload}), status_code


def error_response(message, status_code=HTTPStatus.BAD_REQUEST, errors=None):
    """Build a standardized error JSON API response.

    Args:
        message (str): Human-readable summary of the error.
        status_code (int): HTTP status code to return.
        errors (list[dict] | None): Optional list of field-level error details.

    Returns:
        tuple[Response, int]: Flask JSON response and HTTP status code.
    """
    body = {"success": False, "message": message}
    if errors is not None:
        body["errors"] = errors
    return jsonify(body), status_code
