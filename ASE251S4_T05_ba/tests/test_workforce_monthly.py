"""Unit tests for the /api/v1/analytics/personal/mensual endpoint."""
from tests.conftest import extract_response_payload

WORKFORCE_MONTHLY_URL = "/api/v1/analytics/personal/mensual"


def test_workforce_monthly_without_filters(client):
    """Verify full monthly labor series without filters."""
    rows = extract_response_payload(client.get(WORKFORCE_MONTHLY_URL))
    assert len(rows) == 2
    assert rows[0]["periodo"] == "2026-03"
    assert rows[0]["horas"] == 8.0
    assert rows[0]["costo"] == 200.0
    assert rows[0]["costo_promedio_hora"] == 25.0


def test_workforce_monthly_valid_date_range(client):
    """Verify date range restricts monthly labor rows."""
    rows = extract_response_payload(client.get(f"{WORKFORCE_MONTHLY_URL}?fecha_inicio=2026-03-01&fecha_fin=2026-03-31"))
    assert len(rows) == 1
    assert rows[0]["periodo"] == "2026-03"
    assert rows[0]["asignaciones"] == 1
    assert rows[0]["costo_promedio_hora"] == 25.0


def test_workforce_monthly_existing_activity_type(client):
    """Verify activity type filter restricts labor series."""
    rows = extract_response_payload(client.get(f"{WORKFORCE_MONTHLY_URL}?tipo_actividad=fumigaci%C3%B3n"))
    assert len(rows) == 1
    assert rows[0]["periodo"] == "2026-03"
    assert rows[0]["horas"] == 8.0
    assert rows[0]["costo"] == 200.0


def test_workforce_monthly_nonexistent_activity_type(client):
    """Verify unknown activity type returns HTTP 200 with empty list and message."""
    response = client.get(f"{WORKFORCE_MONTHLY_URL}?tipo_actividad=COSECHA_INEXISTENTE")
    body = response.get_json()
    assert response.status_code == 200
    assert body["success"] is True
    assert body["data"] == []
    assert "No se encontraron" in body["message"]


def test_workforce_monthly_invalid_date_format(client):
    """Verify malformed date returns HTTP 422."""
    response = client.get(f"{WORKFORCE_MONTHLY_URL}?fecha_inicio=2026-13-45")
    body = response.get_json()
    assert response.status_code == 422
    assert body["success"] is False
    assert any("fecha_inicio" in validation_detail["campo"] for validation_detail in body["errors"])


def test_workforce_monthly_inverted_date_range(client):
    """Verify start date after end date returns HTTP 422."""
    response = client.get(f"{WORKFORCE_MONTHLY_URL}?fecha_inicio=2026-05-01&fecha_fin=2026-04-01")
    body = response.get_json()
    assert response.status_code == 422
    assert body["success"] is False
    assert any(
        "fecha_inicio no puede ser mayor que fecha_fin" in validation_detail["detalle"]
        for validation_detail in body["errors"]
    )


def test_workforce_monthly_invalid_group_by(client):
    """Verify unsupported agrupar_por value returns HTTP 422."""
    response = client.get(f"{WORKFORCE_MONTHLY_URL}?agrupar_por=semana")
    body = response.get_json()
    assert response.status_code == 422
    assert body["success"] is False
    assert any("agrupar_por" in validation_detail["campo"] for validation_detail in body["errors"])


def test_workforce_monthly_group_by_activity(client):
    """Verify agrupar_por=actividad aggregates labor by activity type."""
    rows = extract_response_payload(client.get(f"{WORKFORCE_MONTHLY_URL}?agrupar_por=actividad"))
    assert len(rows) == 2
    fumigation = next(row for row in rows if row["tipo_actividad"] == "FUMIGACIÓN")
    assert fumigation["asignaciones"] == 1
    assert fumigation["horas"] == 8.0
    assert fumigation["costo_promedio_hora"] == 25.0
