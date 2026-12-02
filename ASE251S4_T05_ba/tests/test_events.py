"""Unit tests for business event ingestion endpoints."""
EVENTS_URL = "/api/v1/analytics/eventos"


def test_ingest_valid_event(client):
    """Verify single valid business event is normalized and stored."""
    response = client.post(
        EVENTS_URL,
        json={
            "tipo_evento": "CREACION",
            "entidad": "insumo",
            "entidad_id": "i1",
            "detalle": {"nombre": "Urea"},
        },
    )
    assert response.status_code == 201
    saved_doc = client.saved_events[0]
    assert saved_doc["entidad"] == "INSUMO"
    assert saved_doc["fecha_evento"] is not None
    assert saved_doc["fecha_ingesta"] is not None


def test_ingest_invalid_event_returns_422(client):
    """Verify unsupported event type returns HTTP 422 with field details."""
    response = client.post(
        EVENTS_URL,
        json={"tipo_evento": "BORRADO_TOTAL", "entidad": "INSUMO"},
    )
    assert response.status_code == 422
    assert response.get_json()["errors"][0]["campo"] == "tipo_evento"


def test_ingest_event_batch(client):
    """Verify batch ingestion stores every event and returns total count."""
    response = client.post(
        f"{EVENTS_URL}/lote",
        json={
            "eventos": [
                {"tipo_evento": "IMPORTACION", "entidad": "INSUMO"},
                {"tipo_evento": "ELIMINACION", "entidad": "PARCELA"},
            ]
        },
    )
    assert response.status_code == 201
    assert response.get_json()["data"]["total"] == 2
