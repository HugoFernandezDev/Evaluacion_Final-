"""Business event ingestion and aggregation service."""
from app.repositories.mongodb.event_repository import event_repository
from app.utils.constants import DAY_PERIOD_FORMAT, DEFAULT_EVENTS_TOP_LIMIT
from app.utils.dataframe import to_records


def _count_by_column(events_frame, column_name):
    """Count events per value of ``column_name``, most frequent first.

    Args:
        events_frame (pd.DataFrame): Normalized events.
        column_name (str): Column used to group events.

    Returns:
        list[dict]: Rows with the group value and its event total.
    """
    grouped = (
        events_frame.groupby(column_name, as_index=False)
        .agg(total=("id", "count"))
        .sort_values("total", ascending=False)
    )
    return to_records(grouped)


def _group_events_by_day(events_frame):
    """Count events per calendar day in chronological order.

    Args:
        events_frame (pd.DataFrame): Normalized events with ``fecha_evento``.

    Returns:
        list[dict]: Rows with the day and its event total; empty when no event is dated.
    """
    dated_events = events_frame.dropna(subset=["fecha_evento"])
    if dated_events.empty:
        return []
    dated_events = dated_events.assign(dia=dated_events["fecha_evento"].dt.strftime(DAY_PERIOD_FORMAT))
    daily_grouped = (
        dated_events.groupby("dia", as_index=False)
        .agg(total=("id", "count"))
        .sort_values("dia")
    )
    return to_records(daily_grouped)


class EventService:
    """Handles business event ingestion and summary reporting."""

    def ingest_event(self, event_input):
        """Persist a validated business event in MongoDB.

        Args:
            event_input (EventInput): Validated incoming event model.

        Returns:
            str: Persisted MongoDB document ID.
        """
        return event_repository.save(event_input.to_document())

    def ingest_batch(self, batch_input):
        """Persist a batch of validated business events.

        Args:
            batch_input (EventBatchInput): Batch container of events.

        Returns:
            list[str]: List of inserted document IDs.
        """
        return [self.ingest_event(event_item) for event_item in batch_input.events]

    def get_summary(self):
        """Aggregate stored business events by type, entity, and calendar day.

        Returns:
            dict: Event totals broken down by type, entity, and date.
        """
        events_frame = event_repository.fetch_all()
        return {
            "total_eventos": int(len(events_frame)),
            "por_tipo_evento": _count_by_column(events_frame, "tipo_evento"),
            "por_entidad": _count_by_column(events_frame, "entidad"),
            "por_dia": _group_events_by_day(events_frame),
        }

    def get_latest(self, top_limit=DEFAULT_EVENTS_TOP_LIMIT):
        """Return the most recent ingested business events.

        Args:
            top_limit (int): Maximum number of events to return.

        Returns:
            list[dict]: Latest event records sorted newest-first.
        """
        events_frame = event_repository.fetch_all()
        latest_frame = events_frame.sort_values("fecha_evento", ascending=False).head(top_limit)
        return to_records(latest_frame)


event_service = EventService()
