"""Business event master model normalization for MongoDB ``business_events``."""
import pandas as pd
from app.models.base import ensure_columns, to_text_series

COLLECTION_NAME = "business_events"
EVENT_FIELDS = [
    "_id",
    "tipo_evento",
    "entidad",
    "entidad_id",
    "origen",
    "usuario",
    "detalle",
    "fecha_evento",
]


def normalize_events(events_dataframe):
    """Normalize raw event documents into a typed analytics DataFrame.

    Args:
        events_dataframe (pd.DataFrame | None): Raw DataFrame loaded from MongoDB.

    Returns:
        pd.DataFrame: Normalized event DataFrame with parsed timestamps.
    """
    normalized = ensure_columns(events_dataframe, EVENT_FIELDS)[EVENT_FIELDS].rename(
        columns={"_id": "id"}
    )
    normalized["tipo_evento"] = to_text_series(normalized["tipo_evento"]).str.upper()
    normalized["entidad"] = to_text_series(normalized["entidad"]).str.upper()
    normalized["origen"] = to_text_series(normalized["origen"])
    normalized["fecha_evento"] = pd.to_datetime(normalized["fecha_evento"], errors="coerce")
    return normalized
