"""Business event ingestion and activity log query routes."""
from http import HTTPStatus
from flask import Blueprint, request
from app.config.cache import cache
from app.schemas.event_schema import EventBatchInput, EventInput
from app.schemas.query_schema import TopQuery
from app.services.event_service import event_service
from app.utils.constants import (
    DEFAULT_EVENTS_TOP_LIMIT,
    EVENTS_SUMMARY_CACHE_TIMEOUT_SECONDS,
)
from app.utils.response import success_response

event_bp = Blueprint("events", __name__)


@event_bp.post("")
def ingest_event():
    """Validate and persist a single business event sent by Backend 1.

    Returns:
        tuple[Response, int]: Created event identifier with HTTP 201 status.
    """
    event_input = EventInput(**(request.get_json(silent=True) or {}))
    event_id = event_service.ingest_event(event_input)
    return success_response({"id": event_id}, message="Evento ingerido", status_code=HTTPStatus.CREATED)


@event_bp.post("/lote")
def ingest_event_batch():
    """Validate and persist a batch of business events in MongoDB.

    Returns:
        tuple[Response, int]: Inserted event IDs and count with HTTP 201 status.
    """
    batch_input = EventBatchInput(**(request.get_json(silent=True) or {}))
    inserted_ids = event_service.ingest_batch(batch_input)
    return success_response(
        {"ids": inserted_ids, "total": len(inserted_ids)},
        message="Lote ingerido",
        status_code=HTTPStatus.CREATED,
    )


@event_bp.get("/resumen")
@cache.cached(timeout=EVENTS_SUMMARY_CACHE_TIMEOUT_SECONDS)
def events_summary():
    """Return aggregated event counts grouped by type, entity, and day.

    Returns:
        tuple[Response, int]: Standard success envelope with event summary.
    """
    return success_response(event_service.get_summary())


@event_bp.get("/ultimos")
def latest_events():
    """Return the most recent ingested business events ordered newest-first.

    Returns:
        tuple[Response, int]: Standard success envelope with latest events.
    """
    query = TopQuery(**{"top": DEFAULT_EVENTS_TOP_LIMIT, **request.args.to_dict()})
    return success_response(event_service.get_latest(query.top))
