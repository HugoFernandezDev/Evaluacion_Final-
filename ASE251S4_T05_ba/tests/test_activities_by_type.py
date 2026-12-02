"""Unit tests for the /api/v1/analytics/campo/actividades/por-tipo endpoint."""
from tests.conftest import extract_response_payload

ACTIVITIES_BY_TYPE_URL = "/api/v1/analytics/campo/actividades/por-tipo"


def test_activities_by_type_top_row_without_filters(client):
    """Verify Fumigacion ranks first with expected totals and completion rate."""
    rows = extract_response_payload(client.get(ACTIVITIES_BY_TYPE_URL))
    assert len(rows) == 2
    assert rows[0]["tipo_actividad"] == "FUMIGACIÓN"
    assert rows[0]["total_actividades"] == 2
    assert rows[0]["costo_total"] == 800.0
    assert rows[0]["porcentaje_completadas"] == 100.0


def test_activities_by_type_second_row_without_filters(client):
    """Verify Riego ranks second with expected average cost and 0% completion."""
    rows = extract_response_payload(client.get(ACTIVITIES_BY_TYPE_URL))
    assert rows[1]["tipo_actividad"] == "RIEGO"
    assert rows[1]["total_actividades"] == 1
    assert rows[1]["costo_total"] == 200.0
    assert rows[1]["costo_promedio"] == 200.0
    assert rows[1]["porcentaje_completadas"] == 0.0


def test_activities_by_type_valid_date_range(client):
    """Verify date range 2026-03-01 to 2026-03-03 includes only matching rows."""
    rows = extract_response_payload(client.get(f"{ACTIVITIES_BY_TYPE_URL}?fecha_inicio=2026-03-01&fecha_fin=2026-03-03"))
    assert len(rows) == 2
    fumigation = next(row for row in rows if row["tipo_actividad"] == "FUMIGACIÓN")
    assert fumigation["total_actividades"] == 1
    assert fumigation["costo_total"] == 500.0


def test_activities_by_type_existing_type_case_insensitive(client):
    """Verify lowercase activity type matches normalized records."""
    rows = extract_response_payload(client.get(f"{ACTIVITIES_BY_TYPE_URL}?tipo_actividad=fumigación"))
    assert len(rows) == 1
    assert rows[0]["tipo_actividad"] == "FUMIGACIÓN"
    assert rows[0]["total_actividades"] == 2


def test_activities_by_type_nonexistent_returns_empty_list(client):
    """Verify unknown activity type returns HTTP 200 with empty data and message."""
    response = client.get(f"{ACTIVITIES_BY_TYPE_URL}?tipo_actividad=COSECHA_MANUAL")
    body = response.get_json()
    assert response.status_code == 200
    assert body["success"] is True
    assert body["data"] == []
    assert "No se encontraron actividades" in body["message"]


def test_activities_by_type_completed_true(client):
    """Verify completado=true filters out incomplete activities."""
    rows = extract_response_payload(client.get(f"{ACTIVITIES_BY_TYPE_URL}?completado=true"))
    assert len(rows) == 1
    assert rows[0]["tipo_actividad"] == "FUMIGACIÓN"
    assert rows[0]["porcentaje_completadas"] == 100.0


def test_activities_by_type_invalid_date_returns_422(client):
    """Verify invalid date format returns HTTP 422."""
    response = client.get(f"{ACTIVITIES_BY_TYPE_URL}?fecha_inicio=01-03-2026")
    body = response.get_json()
    assert response.status_code == 422
    assert body["success"] is False
    assert "errors" in body


def test_activities_by_type_inverted_range_returns_422(client):
    """Verify start date after end date returns HTTP 422."""
    response = client.get(f"{ACTIVITIES_BY_TYPE_URL}?fecha_inicio=2026-03-10&fecha_fin=2026-03-01")
    body = response.get_json()
    assert response.status_code == 422
    assert body["success"] is False
    assert any(
        "fecha_inicio no puede ser mayor que fecha_fin" in str(validation_detail)
        for validation_detail in body["errors"]
    )


def test_activities_by_type_zero_top_returns_422(client):
    """Verify top=0 out-of-range parameter returns HTTP 422."""
    response = client.get(f"{ACTIVITIES_BY_TYPE_URL}?top=0")
    assert response.status_code == 422
    assert response.get_json()["success"] is False
