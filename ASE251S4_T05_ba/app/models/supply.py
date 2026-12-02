"""Supply master model normalization for MongoDB ``supplies`` collection."""
from app.models.base import ensure_columns, to_boolean_series, to_numeric_series, to_text_series
from app.utils.constants import DEFAULT_DECIMAL_PLACES

COLLECTION_NAME = "supplies"
SUPPLY_FIELD_MAP = {
    "_id": "id",
    "nombre": "nombre",
    "precio": "precio",
    "stock": "stock",
    "unidad_medida": "unidad_medida",
    "tipo_insumo": "tipo_insumo",
    "proveedor": "proveedor",
    "presentacion": "presentacion",
    "estado": "estado",
    "created_at": "created_at",
}
TEXT_COLUMNS = ("nombre", "tipo_insumo", "proveedor", "unidad_medida", "presentacion")


def normalize_supplies(supplies_dataframe):
    """Normalize raw supply documents into a typed analytics DataFrame.

    Args:
        supplies_dataframe (pd.DataFrame | None): Raw DataFrame loaded from MongoDB.

    Returns:
        pd.DataFrame: Normalized supply DataFrame with computed inventory value.
    """
    ordered_keys = list(SUPPLY_FIELD_MAP.keys())
    normalized = ensure_columns(supplies_dataframe, ordered_keys)[ordered_keys].rename(
        columns=SUPPLY_FIELD_MAP
    )
    normalized["precio"] = to_numeric_series(normalized["precio"])
    normalized["stock"] = to_numeric_series(normalized["stock"]).astype(int)
    normalized["estado"] = to_boolean_series(normalized["estado"])
    for column_name in TEXT_COLUMNS:
        normalized[column_name] = to_text_series(normalized[column_name])
    normalized["tipo_insumo"] = normalized["tipo_insumo"].str.upper()
    normalized["valor_inventario"] = (normalized["precio"] * normalized["stock"]).round(
        DEFAULT_DECIMAL_PLACES
    )
    return normalized
