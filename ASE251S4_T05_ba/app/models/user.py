"""User master model normalization for MongoDB ``users`` collection."""
from app.models.base import ensure_columns, to_boolean_series, to_text_series

COLLECTION_NAME = "users"
USER_PROJECTION = {"password": 0}
USER_FIELD_MAP = {
    "_id": "id",
    "nombre": "nombre",
    "apellido": "apellido",
    "correo": "correo",
    "rol": "rol",
    "estado": "estado",
}


def normalize_users(users_dataframe):
    """Normalize raw user documents without exposing password credentials.

    Args:
        users_dataframe (pd.DataFrame | None): Raw DataFrame loaded from MongoDB.

    Returns:
        pd.DataFrame: Normalized user DataFrame with full name and upper-cased role.
    """
    ordered_keys = list(USER_FIELD_MAP.keys())
    normalized = ensure_columns(users_dataframe, ordered_keys)[ordered_keys].rename(
        columns=USER_FIELD_MAP
    )
    normalized["estado"] = to_boolean_series(normalized["estado"])
    normalized["rol"] = to_text_series(normalized["rol"]).str.upper()
    first_names = to_text_series(normalized["nombre"], "")
    last_names = to_text_series(normalized["apellido"], "")
    normalized["nombre_completo"] = (first_names + " " + last_names).str.strip()
    return normalized
