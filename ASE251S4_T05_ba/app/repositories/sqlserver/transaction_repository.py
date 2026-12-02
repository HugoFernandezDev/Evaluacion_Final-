"""SQL Server repository for transactional harvests, activities, and assignments."""
import pandas as pd
from app.database.sqlserver import read_sql_dataframe
from app.utils.constants import SQL_FALSE_BIT, SQL_TRUE_BIT

HARVEST_COLUMNS = [
    "id_harvest",
    "responsable",
    "fecha_cosecha",
    "id_harvest_detail",
    "kilos_optimos",
    "kilos_merma",
    "id_cultivo",
    "cultivo",
    "tipo_cultivo",
    "id_parcela",
]
ACTIVITY_COLUMNS = [
    "id_actividad",
    "id_cultivo",
    "tipo_actividad",
    "fecha_actividad",
    "costo_total",
    "completado",
    "cultivo",
]
CONSUMPTION_COLUMNS = [
    "id_detalle",
    "id_actividad",
    "id_insumo",
    "cantidad",
    "precio_unitario",
    "subtotal",
    "tipo_actividad",
]
ASSIGNMENT_COLUMNS = [
    "id_asignacion_cabecera",
    "fecha_asignacion",
    "horas_trabajadas",
    "costo_total_mano_obra",
    "id_asignacion_detalle",
    "id_usuario",
    "costo_mano_obra",
    "tipo_actividad",
]


def ensure_result_columns(query_dataframe, expected_columns):
    """Return an empty DataFrame with expected columns when a query yields no rows.

    Args:
        query_dataframe (pd.DataFrame): Raw SQL query result.
        expected_columns (list[str]): Expected column names.

    Returns:
        pd.DataFrame: Non-empty DataFrame or empty DataFrame with schema preserved.
    """
    return pd.DataFrame(columns=expected_columns) if query_dataframe.empty else query_dataframe


def build_where_clause(base_condition, filter_specs):
    """Assemble a parameterized SQL WHERE clause from optional filter pairs.

    Args:
        base_condition (str): Always-applied base SQL condition (e.g., active flag).
        filter_specs (list[tuple[str, str, Any]]): List of ``(sql_expr, param_key, value)``.

    Returns:
        tuple[str, dict]: Composed ``WHERE ...`` clause and bound parameter dict.
    """
    conditions = [base_condition]
    params = {}
    for expression, param_key, filter_value in filter_specs:
        if filter_value is not None:
            conditions.append(expression)
            params[param_key] = filter_value
    return " WHERE " + " AND ".join(conditions), params


def _normalize_upper(text_value):
    """Trim and uppercase an optional text filter for case-insensitive SQL matching.

    Args:
        text_value (str | None): Raw filter value.

    Returns:
        str | None: Normalized value, or None when empty.
    """
    return text_value.strip().upper() if text_value else None


def _stringify_date(date_value):
    """Convert an optional date into the ISO string bound to SQL parameters.

    Args:
        date_value (date | None): Filter date.

    Returns:
        str | None: ISO date string, or None when empty.
    """
    return str(date_value) if date_value else None


class TransactionRepository:
    """Data-access repository for transactional tables stored in SQL Server."""

    def fetch_harvest_details(self, filters=None):
        """Query harvest header and detail rows joined with crop metadata.

        Args:
            filters (HarvestFilterQuery | None): Optional date, crop, and supervisor filters.

        Returns:
            pd.DataFrame: Harvest detail rows matching the criteria.
        """
        filter_specs = [
            ("h.fecha_cosecha >= :fecha_inicio", "fecha_inicio", _stringify_date(getattr(filters, "start_date", None))),
            ("h.fecha_cosecha <= :fecha_fin", "fecha_fin", _stringify_date(getattr(filters, "end_date", None))),
            ("UPPER(c.nombre) = :cultivo", "cultivo", _normalize_upper(getattr(filters, "crop", None))),
            ("UPPER(h.responsable) = :responsable", "responsable", _normalize_upper(getattr(filters, "supervisor", None))),
        ]
        where_clause, params = build_where_clause("h.estado = 1", filter_specs)
        query = f"""
            SELECT h.id_harvest, h.responsable, h.fecha_cosecha,
                   d.id_harvest_detail, d.kilos_optimos, d.kilos_merma,
                   c.id_cultivo, c.nombre AS cultivo, c.tipo_cultivo, c.id_parcela
            FROM dbo.harvest h
            LEFT JOIN dbo.harvest_planting_cycle d ON d.id_harvest = h.id_harvest
            LEFT JOIN dbo.cultivos c ON c.id_cultivo = d.id_cultivo
            {where_clause}
        """
        return ensure_result_columns(read_sql_dataframe(query, params=params or None), HARVEST_COLUMNS)

    def fetch_activities(self, filters=None):
        """Query active field activity records joined with crop names.

        Args:
            filters (ActivityFilterQuery | None): Optional date, type, and completion filters.

        Returns:
            pd.DataFrame: Field activity rows matching the criteria.
        """
        completed_flag = getattr(filters, "completed", None)
        completed_param = None if completed_flag is None else (SQL_TRUE_BIT if completed_flag else SQL_FALSE_BIT)
        filter_specs = [
            ("a.fecha_actividad >= :fecha_inicio", "fecha_inicio", _stringify_date(getattr(filters, "start_date", None))),
            ("a.fecha_actividad <= :fecha_fin", "fecha_fin", _stringify_date(getattr(filters, "end_date", None))),
            ("UPPER(a.tipo_actividad) = :tipo_actividad", "tipo_actividad", _normalize_upper(getattr(filters, "activity_type", None))),
            ("a.completado = :completado", "completado", completed_param),
        ]
        where_clause, params = build_where_clause("a.estado = 1", filter_specs)
        query = f"""
            SELECT a.id_actividad, a.id_cultivo, a.tipo_actividad, a.fecha_actividad,
                   a.costo_total, a.completado, c.nombre AS cultivo
            FROM dbo.actividad_cultivo a
            LEFT JOIN dbo.cultivos c ON c.id_cultivo = a.id_cultivo
            {where_clause}
        """
        return ensure_result_columns(read_sql_dataframe(query, params=params or None), ACTIVITY_COLUMNS)

    def fetch_supply_consumption(self, activity_type=None):
        """Query supply consumption detail lines joined with activity headers.

        Args:
            activity_type (str | None): Optional activity type filter.

        Returns:
            pd.DataFrame: Supply consumption rows.
        """
        filter_specs = [
            ("UPPER(a.tipo_actividad) = :tipo_actividad", "tipo_actividad", _normalize_upper(activity_type)),
        ]
        where_clause, params = build_where_clause("a.estado = 1", filter_specs)
        query = f"""
            SELECT d.id_detalle, d.id_actividad, d.id_insumo, d.cantidad,
                   d.precio_unitario, d.subtotal, a.tipo_actividad
            FROM dbo.detalle_actividad d
            INNER JOIN dbo.actividad_cultivo a ON a.id_actividad = d.id_actividad
            {where_clause}
        """
        return ensure_result_columns(read_sql_dataframe(query, params=params or None), CONSUMPTION_COLUMNS)

    def fetch_assignment_details(self, filters=None):
        """Query worker assignment headers joined with operator details and activity types.

        Args:
            filters (WorkforceFilterQuery | None): Optional date and activity filters.

        Returns:
            pd.DataFrame: Assignment detail rows matching the criteria.
        """
        filter_specs = [
            ("ac.fecha_asignacion >= :fecha_inicio", "fecha_inicio", _stringify_date(getattr(filters, "start_date", None))),
            ("ac.fecha_asignacion <= :fecha_fin", "fecha_fin", _stringify_date(getattr(filters, "end_date", None))),
            ("UPPER(a.tipo_actividad) = :tipo_actividad", "tipo_actividad", _normalize_upper(getattr(filters, "activity_type", None))),
        ]
        where_clause, params = build_where_clause("ac.estado = 1", filter_specs)
        query = f"""
            SELECT ac.id_asignacion_cabecera, ac.fecha_asignacion, ac.horas_trabajadas,
                   ac.costo_total_mano_obra, ad.id_asignacion_detalle, ad.id_usuario,
                   ad.costo_mano_obra, a.tipo_actividad
            FROM dbo.asignacion_cabecera ac
            LEFT JOIN dbo.asignacion_detalle ad ON ad.id_asignacion_cabecera = ac.id_asignacion_cabecera
            LEFT JOIN dbo.actividad_cultivo a ON a.id_actividad = ac.id_actividad
            {where_clause}
        """
        return ensure_result_columns(read_sql_dataframe(query, params=params or None), ASSIGNMENT_COLUMNS)


transaction_repository = TransactionRepository()
