"""Endpoint tests for status, health, farm analytics budgets, and error handlers."""
from app.repositories.mongodb.supply_repository import supply_repository
from app.utils.exceptions import DatabaseConnectionError, DatabaseQueryError


def test_root_status_endpoint(client):
    """Verify the root endpoint reports operational metadata."""
    response = client.get("/")
    payload = response.get_json()
    assert response.status_code == 200
    assert payload["estado"] == "Operativo"
    assert payload["swagger_docs"] == "/docs"


def test_database_status_endpoint(client):
    """Verify /status/database returns MongoDB diagnostics through HealthService."""
    response = client.get("/status/database")
    payload = response.get_json()
    assert response.status_code == 200
    assert payload["connected"] is True
    assert "insumos" in payload["collections"]


def test_health_endpoint(client):
    """Verify /health reports UP status for service and databases."""
    response = client.get("/health")
    body = response.get_json()
    assert response.status_code == 200
    assert body["success"] is True
    assert body["data"]["mongodb"] == "UP"
    assert body["data"]["sqlserver"] == "UP"


def test_supply_budget_by_category_endpoint(client):
    """Verify supply budget analytics computes category totals in the service layer."""
    response = client.get("/analytics/presupuesto/insumos-categoria")
    payload = response.get_json()
    assert response.status_code == 200
    assert payload["presupuesto_total_insumos_pen"] > 0
    assert len(payload["detalle_por_categoria"]) == 3
    assert "toma_de_decision" in payload


def test_plot_hectares_by_crop_endpoint(client):
    """Verify plot acreage analytics groups hectares by crop in the service layer."""
    response = client.get("/analytics/presupuesto/parcelas-cultivo")
    payload = response.get_json()
    assert response.status_code == 200
    assert payload["total_hectareas"] == 20.5
    assert payload["cultivo_con_mas_hectareas"]["cultivo"] == "Palta Hass"


def test_critical_stock_restock_endpoint(client):
    """Verify critical stock restock endpoint projects purchase costs."""
    response = client.get("/analytics/presupuesto/stock-critico")
    payload = response.get_json()
    assert response.status_code == 200
    assert payload["insumos_con_stock_bajo"] == 3
    assert payload["presupuesto_total_necesario_pen"] > 0


def test_database_connection_error_returns_503(client, monkeypatch):
    """Verify DatabaseConnectionError is translated into HTTP 503."""
    def _raise_unavailable():
        """Simulate MongoDB being unreachable."""
        raise DatabaseConnectionError("MongoDB", "server unreachable")

    monkeypatch.setattr(supply_repository, "find_all_with_positive_stock", _raise_unavailable)
    response = client.get("/analytics/presupuesto/insumos-categoria")
    assert response.status_code == 503
    assert response.get_json()["success"] is False


def test_database_query_error_returns_500(client, monkeypatch):
    """Verify DatabaseQueryError is translated into HTTP 500."""
    def _raise_query_failure():
        """Simulate MongoDB rejecting the query."""
        raise DatabaseQueryError("MongoDB", "find_all_with_positive_stock", "timeout")

    monkeypatch.setattr(supply_repository, "find_all_with_positive_stock", _raise_query_failure)
    response = client.get("/analytics/presupuesto/insumos-categoria")
    assert response.status_code == 500
    assert response.get_json()["success"] is False


def test_unknown_route_returns_404(client):
    """Verify missing endpoints return standardized HTTP 404 JSON."""
    response = client.get("/api/v1/analytics/non-existent")
    assert response.status_code == 404
    assert response.get_json()["success"] is False
