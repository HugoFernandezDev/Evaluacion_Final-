"""Plot master model normalization for MongoDB ``plots`` collection."""
from app.models.base import (
    ensure_columns,
    parse_production_to_kilos,
    to_boolean_series,
    to_numeric_series,
    to_text_series,
)

COLLECTION_NAME = "plots"
PLOT_FIELD_MAP = {
    "_id": "id",
    "nombre": "nombre",
    "ubicacion": "ubicacion",
    "area_hectareas": "area_hectareas",
    "tipo_suelo": "tipo_suelo",
    "responsable": "responsable",
    "estado_riego": "estado_riego",
    "produccion_estimada": "produccion_estimada",
    "cultivo_actual": "cultivo_actual",
    "en_uso": "en_uso",
    "estado": "estado",
}
TEXT_COLUMNS = ("nombre", "tipo_suelo", "responsable", "estado_riego", "cultivo_actual", "ubicacion")


def normalize_plots(plots_dataframe):
    """Normalize raw plot documents into a typed analytics DataFrame.

    Args:
        plots_dataframe (pd.DataFrame | None): Raw DataFrame loaded from MongoDB.

    Returns:
        pd.DataFrame: Normalized plot DataFrame with production expressed in kilos.
    """
    ordered_keys = list(PLOT_FIELD_MAP.keys())
    normalized = ensure_columns(plots_dataframe, ordered_keys)[ordered_keys].rename(
        columns=PLOT_FIELD_MAP
    )
    normalized["area_hectareas"] = to_numeric_series(normalized["area_hectareas"])
    normalized["produccion_estimada_kg"] = normalized["produccion_estimada"].apply(
        parse_production_to_kilos
    )
    normalized["en_uso"] = to_boolean_series(normalized["en_uso"], default_value=False)
    normalized["estado"] = to_boolean_series(normalized["estado"])
    for column_name in TEXT_COLUMNS:
        normalized[column_name] = to_text_series(normalized[column_name])
    return normalized
