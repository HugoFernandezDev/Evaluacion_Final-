"""Unit tests for the /api/v1/analytics/cosechas/mensual endpoint."""
from tests.conftest import extract_response_payload

MONTHLY_HARVEST_URL = "/api/v1/analytics/cosechas/mensual"


def test_monthly_harvest_without_filters(client):
    """Verify full monthly harvest series with optimal, spoilage, and rate columns."""
    rows = extract_response_payload(client.get(MONTHLY_HARVEST_URL))
    assert len(rows) == 2
    assert rows[0]["periodo"] == "2026-03"
    assert rows[0]["kilos_optimos"] == 1300.0
    assert rows[0]["kilos_merma"] == 200.0
    assert rows[0]["tasa_merma_pct"] == 13.33


def test_monthly_harvest_second_period_totals(client):
    """Verify April period totals and zero spoilage rate without filters."""
    rows = extract_response_payload(client.get(MONTHLY_HARVEST_URL))
    assert rows[1]["periodo"] == "2026-04"
    assert rows[1]["kilos_optimos"] == 500.0
    assert rows[1]["kilos_merma"] == 0.0
    assert rows[1]["kilos_totales"] == 500.0
    assert rows[1]["tasa_merma_pct"] == 0.0


def test_monthly_harvest_valid_date_range(client):
    """Verify date range filter restricts output to matching months."""
    rows = extract_response_payload(client.get(f"{MONTHLY_HARVEST_URL}?fecha_inicio=2026-03-01&fecha_fin=2026-03-31"))
    assert len(rows) == 1
    assert rows[0]["periodo"] == "2026-03"
    assert rows[0]["kilos_totales"] == 1500.0
    assert rows[0]["tasa_merma_pct"] == 13.33


def test_monthly_harvest_existing_crop(client):
    """Verify crop filter returns only harvests for the requested crop."""
    rows = extract_response_payload(client.get(f"{MONTHLY_HARVEST_URL}?cultivo=Palta%20Hass"))
    assert len(rows) == 2
    assert rows[0]["kilos_optimos"] == 900.0
    assert rows[0]["kilos_merma"] == 100.0
    assert rows[1]["kilos_optimos"] == 500.0


def test_monthly_harvest_nonexistent_crop(client):
    """Verify unknown crop returns HTTP 200 with empty list and descriptive message."""
    response = client.get(f"{MONTHLY_HARVEST_URL}?cultivo=CULTIVO_INEXISTENTE")
    body = response.get_json()
    assert response.status_code == 200
    assert body["success"] is True
    assert body["data"] == []
    assert "No se encontraron" in body["message"]


def test_monthly_harvest_invalid_date_format(client):
    """Verify malformed start date returns HTTP 422 with field error."""
    response = client.get(f"{MONTHLY_HARVEST_URL}?fecha_inicio=2026-13-45")
    body = response.get_json()
    assert response.status_code == 422
    assert body["success"] is False
    assert any("fecha_inicio" in validation_detail["campo"] for validation_detail in body["errors"])


def test_monthly_harvest_inverted_date_range(client):
    """Verify start date after end date returns HTTP 422."""
    response = client.get(f"{MONTHLY_HARVEST_URL}?fecha_inicio=2026-05-01&fecha_fin=2026-04-01")
    body = response.get_json()
    assert response.status_code == 422
    assert body["success"] is False
    assert any(
        "fecha_inicio no puede ser mayor que fecha_fin" in validation_detail["detalle"]
        for validation_detail in body["errors"]
    )
