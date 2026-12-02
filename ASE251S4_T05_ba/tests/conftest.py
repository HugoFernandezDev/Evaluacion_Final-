"""Simulated SQL Server and MongoDB fixtures for deterministic offline tests."""
import pandas as pd
import pytest
from app.config.cache import cache
from app.main import create_app
from app.models.plot import normalize_plots
from app.models.supply import normalize_supplies
from app.models.user import normalize_users
from app.repositories.health_repository import health_repository
from app.repositories.mongodb.event_repository import event_repository
from app.repositories.mongodb.master_repository import master_repository
from app.repositories.mongodb.plot_repository import plot_repository
from app.repositories.mongodb.supply_repository import supply_repository
from app.repositories.sqlserver.transaction_repository import transaction_repository

MONGO_SUPPLIES_DOCS = [
    # Spring persists BigDecimal as string in MongoDB (e.g., "85.5")
    {
        "_id": "i1",
        "nombre": "Urea",
        "precio": "85.5",
        "stock": 150,
        "unidad_medida": "kg",
        "tipo_insumo": "FERTILIZANTE",
        "proveedor": "Fertisur",
        "estado": True,
    },
    {
        "_id": "i2",
        "nombre": "Glifosato",
        "precio": "120.00",
        "stock": 10,
        "unidad_medida": "L",
        "tipo_insumo": "HERBICIDA",
        "proveedor": "Bayer",
        "estado": True,
    },
    {
        "_id": "i3",
        "nombre": "Semilla Maíz",
        "precio": "300",
        "stock": 5,
        "unidad_medida": "saco",
        "tipo_insumo": "semilla",
        "proveedor": "INIA",
        "estado": True,
    },
    {
        "_id": "i4",
        "nombre": "Insumo eliminado",
        "precio": "50",
        "stock": 1,
        "unidad_medida": "kg",
        "tipo_insumo": "FERTILIZANTE",
        "proveedor": "X",
        "estado": False,
    },
]

MONGO_PLOTS_DOCS = [
    {
        "_id": "p1",
        "nombre": "Parcela Norte 1",
        "area_hectareas": "12.5",
        "tipo_suelo": "Arcilloso",
        "cultivo_actual": "Palta Hass",
        "fundo": "Fundo Norte",
        "produccion_estimada": "50 toneladas",
        "en_uso": True,
        "estado": True,
    },
    {
        "_id": "p2",
        "nombre": "Parcela Sur 2",
        "area_hectareas": "8",
        "tipo_suelo": "Arenoso",
        "cultivo_actual": "Maíz",
        "fundo": "Fundo Sur",
        "produccion_estimada": "1200 kg",
        "en_uso": False,
        "estado": True,
    },
]

MONGO_USERS_FRAME = pd.DataFrame(
    [
        {"_id": "u1", "nombre": "Hugo", "apellido": "Fernández", "correo": "hugo@agro.com", "rol": "ADMIN", "estado": True},
        {"_id": "u2", "nombre": "Ana", "apellido": "Félix", "correo": "ana@agro.com", "rol": "operario", "estado": True},
        {"_id": "u3", "nombre": "Axel", "apellido": "Huapaya", "correo": "axel@agro.com", "rol": "OPERARIO", "estado": False},
    ]
)

SQL_HARVESTS_FRAME = pd.DataFrame(
    [
        {"id_harvest": 1, "responsable": "Ana Félix", "fecha_cosecha": "2026-03-14", "id_harvest_detail": 1, "kilos_optimos": 900, "kilos_merma": 100, "id_cultivo": 1, "cultivo": "Palta Hass", "tipo_cultivo": "Frutal", "id_parcela": "p1"},
        {"id_harvest": 1, "responsable": "Ana Félix", "fecha_cosecha": "2026-03-14", "id_harvest_detail": 2, "kilos_optimos": 400, "kilos_merma": 100, "id_cultivo": 2, "cultivo": "Maíz", "tipo_cultivo": "Cereal", "id_parcela": "p2"},
        {"id_harvest": 2, "responsable": "Hugo Fernández", "fecha_cosecha": "2026-04-02", "id_harvest_detail": 3, "kilos_optimos": 500, "kilos_merma": 0, "id_cultivo": 1, "cultivo": "Palta Hass", "tipo_cultivo": "Frutal", "id_parcela": "p1"},
    ]
)

SQL_ACTIVITIES_FRAME = pd.DataFrame(
    [
        {"id_actividad": 1, "id_cultivo": 1, "tipo_actividad": "Fumigación", "fecha_actividad": "2026-03-01", "costo_total": 500, "completado": True, "cultivo": "Palta Hass"},
        {"id_actividad": 2, "id_cultivo": 1, "tipo_actividad": "Riego", "fecha_actividad": "2026-03-02", "costo_total": 200, "completado": False, "cultivo": "Palta Hass"},
        {"id_actividad": 3, "id_cultivo": 2, "tipo_actividad": "Fumigación", "fecha_actividad": "2026-03-05", "costo_total": 300, "completado": True, "cultivo": "Maíz"},
    ]
)

SQL_CONSUMPTION_FRAME = pd.DataFrame(
    [
        {"id_detalle": 1, "id_actividad": 1, "id_insumo": "i1", "cantidad": 50, "precio_unitario": 85.5, "subtotal": 4275, "tipo_actividad": "Fumigación"},
        {"id_detalle": 2, "id_actividad": 3, "id_insumo": "i1", "cantidad": 50, "precio_unitario": 85.5, "subtotal": 4275, "tipo_actividad": "Fumigación"},
        {"id_detalle": 3, "id_actividad": 1, "id_insumo": "i2", "cantidad": 10, "precio_unitario": 120, "subtotal": 1200, "tipo_actividad": "Fumigación"},
        {"id_detalle": 4, "id_actividad": 2, "id_insumo": "zz", "cantidad": 1, "precio_unitario": 10, "subtotal": 10, "tipo_actividad": "Riego"},
    ]
)

SQL_ASSIGNMENTS_FRAME = pd.DataFrame(
    [
        # Header 1 has two worker detail rows; header hours/cost must not be double-counted
        {"id_asignacion_cabecera": 1, "fecha_asignacion": "2026-03-01", "horas_trabajadas": 8, "costo_total_mano_obra": 200, "id_asignacion_detalle": 1, "id_usuario": "u1", "costo_mano_obra": 100, "tipo_actividad": "Fumigación"},
        {"id_asignacion_cabecera": 1, "fecha_asignacion": "2026-03-01", "horas_trabajadas": 8, "costo_total_mano_obra": 200, "id_asignacion_detalle": 2, "id_usuario": "u2", "costo_mano_obra": 100, "tipo_actividad": "Fumigación"},
        {"id_asignacion_cabecera": 2, "fecha_asignacion": "2026-04-10", "horas_trabajadas": 4, "costo_total_mano_obra": 80, "id_asignacion_detalle": 3, "id_usuario": "u1", "costo_mano_obra": 80, "tipo_actividad": "Riego"},
    ]
)


def _apply_date_range(records_dataframe, date_column, filters):
    """Filter fake rows by the optional date range, as the SQL repository does."""
    start_date = getattr(filters, "start_date", None)
    end_date = getattr(filters, "end_date", None)
    if start_date:
        records_dataframe = records_dataframe[records_dataframe[date_column] >= str(start_date)]
    if end_date:
        records_dataframe = records_dataframe[records_dataframe[date_column] <= str(end_date)]
    return records_dataframe


def _filter_harvests(filters=None):
    """Fake ``fetch_harvest_details`` honoring date, crop and supervisor filters."""
    harvest_dataframe = _apply_date_range(SQL_HARVESTS_FRAME.copy(), "fecha_cosecha", filters)
    crop = getattr(filters, "crop", None)
    supervisor = getattr(filters, "supervisor", None)
    if crop:
        harvest_dataframe = harvest_dataframe[
            harvest_dataframe["cultivo"].str.upper() == crop.strip().upper()
        ]
    if supervisor:
        harvest_dataframe = harvest_dataframe[
            harvest_dataframe["responsable"].str.upper() == supervisor.strip().upper()
        ]
    return harvest_dataframe


def _filter_activities(filters=None):
    """Fake ``fetch_activities`` honoring date, type and completion filters."""
    activities_dataframe = _apply_date_range(SQL_ACTIVITIES_FRAME.copy(), "fecha_actividad", filters)
    activity_type = getattr(filters, "activity_type", None)
    completed = getattr(filters, "completed", None)
    if activity_type:
        activities_dataframe = activities_dataframe[
            activities_dataframe["tipo_actividad"].str.upper() == activity_type.strip().upper()
        ]
    if completed is not None:
        activities_dataframe = activities_dataframe[
            activities_dataframe["completado"] == bool(completed)
        ]
    return activities_dataframe


def _filter_consumption(activity_type=None):
    """Fake ``fetch_supply_consumption`` honoring the activity type filter."""
    consumption_dataframe = SQL_CONSUMPTION_FRAME.copy()
    if activity_type and not consumption_dataframe.empty:
        consumption_dataframe = consumption_dataframe[
            consumption_dataframe["tipo_actividad"].str.upper() == activity_type.strip().upper()
        ]
    return consumption_dataframe


def _filter_assignments(filters=None):
    """Fake ``fetch_assignment_details`` honoring date and activity filters."""
    assignments_dataframe = _apply_date_range(
        SQL_ASSIGNMENTS_FRAME.copy(), "fecha_asignacion", filters
    )
    activity_type = getattr(filters, "activity_type", None)
    if activity_type:
        assignments_dataframe = assignments_dataframe[
            assignments_dataframe["tipo_actividad"].str.upper() == activity_type.strip().upper()
        ]
    return assignments_dataframe


def _find_supplies_below(threshold):
    """Fake ``find_below_stock_threshold`` over the in-memory supplies."""
    return [doc for doc in MONGO_SUPPLIES_DOCS if doc["stock"] < threshold]


def _patch_repositories(monkeypatch, saved_events):
    """Replace every repository call with in-memory fixtures."""
    supplies_frame = pd.DataFrame(MONGO_SUPPLIES_DOCS)
    plots_frame = pd.DataFrame(MONGO_PLOTS_DOCS)
    monkeypatch.setattr(master_repository, "fetch_supplies", lambda: normalize_supplies(supplies_frame))
    monkeypatch.setattr(master_repository, "fetch_plots", lambda: normalize_plots(plots_frame))
    monkeypatch.setattr(master_repository, "fetch_users", lambda: normalize_users(MONGO_USERS_FRAME))
    monkeypatch.setattr(transaction_repository, "fetch_harvest_details", _filter_harvests)
    monkeypatch.setattr(transaction_repository, "fetch_activities", _filter_activities)
    monkeypatch.setattr(transaction_repository, "fetch_supply_consumption", _filter_consumption)
    monkeypatch.setattr(transaction_repository, "fetch_assignment_details", _filter_assignments)
    monkeypatch.setattr(supply_repository, "find_all_with_positive_stock", lambda: list(MONGO_SUPPLIES_DOCS))
    monkeypatch.setattr(supply_repository, "find_below_stock_threshold", _find_supplies_below)
    monkeypatch.setattr(plot_repository, "find_all", lambda: list(MONGO_PLOTS_DOCS))
    monkeypatch.setattr(
        event_repository,
        "save",
        lambda document: saved_events.append(document) or f"e{len(saved_events)}",
    )
    monkeypatch.setattr(
        health_repository,
        "check_mongodb_connection",
        lambda: {"connected": True, "database": "agropacayales_test", "collections": ["insumos", "parcelas"]},
    )
    monkeypatch.setattr(
        health_repository,
        "check_databases_liveness",
        lambda: {"mongodb": {"status": "UP", "error": None}, "sqlserver": {"status": "UP", "error": None}},
    )


@pytest.fixture
def client(monkeypatch):
    """Build a Flask test client backed by deterministic in-memory repositories."""
    saved_events = []
    _patch_repositories(monkeypatch, saved_events)
    flask_app = create_app(connect_db=False)
    flask_app.config["TESTING"] = True
    with flask_app.app_context():
        cache.clear()
    test_client = flask_app.test_client()
    test_client.saved_events = saved_events
    return test_client


def extract_response_payload(response):
    """Assert HTTP 200 with ``success=True`` and return the response payload."""
    assert response.status_code == 200, response.get_json()
    body = response.get_json()
    assert body["success"] is True
    return body["data"]
