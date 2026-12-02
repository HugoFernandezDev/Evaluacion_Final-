"""Unit tests covering all 18 domain indicators, section dashboards, and edge cases."""
import pandas as pd
from app.repositories.sqlserver.transaction_repository import transaction_repository
from tests.conftest import extract_response_payload

API_PREFIX = "/api/v1/analytics"


def test_a1_harvest_summary(client):
    """Verify harvest KPI summary totals, spoilage rate, and efficiency."""
    payload = extract_response_payload(client.get(f"{API_PREFIX}/cosechas/resumen"))
    assert payload["total_cosechas"] == 2
    assert payload["kilos_totales"] == 2000
    assert payload["tasa_merma_pct"] == 10.0
    assert payload["eficiencia_cosecha_pct"] == 90.0


def test_a2_harvest_quality(client):
    """Verify harvest quality pie chart proportions."""
    payload = extract_response_payload(client.get(f"{API_PREFIX}/cosechas/calidad"))
    assert [row["porcentaje"] for row in payload] == [90.0, 10.0]


def test_a3_harvest_by_crop(client):
    """Verify harvest breakdown grouped by crop."""
    payload = extract_response_payload(client.get(f"{API_PREFIX}/cosechas/por-cultivo"))
    assert payload[0]["cultivo"] == "Palta Hass"
    assert payload[0]["kilos_totales"] == 1500
    assert payload[1]["tasa_merma_pct"] == 20.0


def test_a4_harvest_monthly(client):
    """Verify monthly harvest time series periods."""
    payload = extract_response_payload(client.get(f"{API_PREFIX}/cosechas/mensual"))
    assert [row["periodo"] for row in payload] == ["2026-03", "2026-04"]


def test_a5_harvest_by_supervisor(client):
    """Verify harvest totals grouped by supervisor."""
    payload = extract_response_payload(client.get(f"{API_PREFIX}/cosechas/por-responsable"))
    assert payload[0]["responsable"] == "Ana Félix"
    assert payload[0]["total_cosechas"] == 1


def test_a6_yield_by_plot_crosses_sql_and_mongo(client):
    """Verify kg/ha yield crosses SQL Server harvests with MongoDB plots."""
    payload = extract_response_payload(client.get(f"{API_PREFIX}/cosechas/rendimiento-parcela"))
    north_plot = next(row for row in payload if row["id_parcela"] == "p1")
    assert north_plot["parcela"] == "Parcela Norte 1"
    assert north_plot["rendimiento_kg_ha"] == round(1400 / 12.5, 2)


def test_h1_activities_summary(client):
    """Verify field activity counts and total cost."""
    payload = extract_response_payload(client.get(f"{API_PREFIX}/campo/actividades/resumen"))
    assert payload["total_actividades"] == 3
    assert payload["actividades_completadas"] == 2
    assert payload["costo_total_acumulado"] == 1000


def test_h2_activities_by_type(client):
    """Verify activity aggregation ordered by accumulated cost."""
    payload = extract_response_payload(client.get(f"{API_PREFIX}/campo/actividades/por-tipo"))
    assert payload[0]["tipo_actividad"] == "FUMIGACIÓN"
    assert payload[0]["costo_acumulado"] == 800


def test_h3_supplies_summary_parses_text_prices(client):
    """Verify string prices are coerced to float and inactive supplies excluded."""
    payload = extract_response_payload(client.get(f"{API_PREFIX}/campo/insumos/resumen"))
    assert payload["total_insumos"] == 3
    assert payload["valor_total_inventario"] == round(85.5 * 150 + 120 * 10 + 300 * 5, 2)
    assert payload["insumos_stock_critico"] == 2


def test_h4_supplies_by_type(client):
    """Verify supply distribution categories and 100% percentage sum."""
    payload = extract_response_payload(client.get(f"{API_PREFIX}/campo/insumos/por-tipo"))
    assert {row["tipo_insumo"] for row in payload} == {"FERTILIZANTE", "HERBICIDA", "SEMILLA"}
    assert round(sum(row["porcentaje_valor"] for row in payload)) == 100


def test_h5_critical_stock_with_limit(client):
    """Verify critical stock endpoint respects the custom limit parameter."""
    payload = extract_response_payload(client.get(f"{API_PREFIX}/campo/insumos/stock-critico?limite=5"))
    assert [row["nombre"] for row in payload] == ["Semilla Maíz"]


def test_h6_supply_consumption_crosses_sql_and_mongo(client):
    """Verify supply consumption crosses SQL Server usage with MongoDB catalog."""
    payload = extract_response_payload(client.get(f"{API_PREFIX}/campo/insumos/consumo"))
    assert payload[0]["nombre"] == "Urea"
    assert payload[0]["cantidad_consumida"] == 100
    assert any(row["nombre"] == "Insumo no encontrado en MongoDB" for row in payload)


def test_x1_workforce_summary_deduplicates_headers(client):
    """Verify assignment headers are not double-counted across worker detail rows."""
    payload = extract_response_payload(client.get(f"{API_PREFIX}/personal/resumen"))
    assert payload["usuarios_activos"] == 2
    assert payload["usuarios_inactivos"] == 1
    assert payload["horas_trabajadas_totales"] == 12
    assert payload["costo_total_mano_obra"] == 280


def test_x2_workforce_by_role(client):
    """Verify active users grouped by normalized role."""
    payload = extract_response_payload(client.get(f"{API_PREFIX}/personal/por-rol"))
    assert {row["rol"]: row["total"] for row in payload} == {"ADMIN": 1, "OPERARIO": 1}


def test_x3_labor_by_activity(client):
    """Verify labor cost breakdown by activity type."""
    payload = extract_response_payload(client.get(f"{API_PREFIX}/personal/mano-obra-por-actividad"))
    assert payload[0]["tipo_actividad"] == "FUMIGACIÓN"
    assert payload[0]["costo"] == 200


def test_x4_worker_ranking_crosses_sql_and_mongo(client):
    """Verify worker ranking joins SQL Server details with MongoDB users."""
    payload = extract_response_payload(client.get(f"{API_PREFIX}/personal/ranking-trabajadores?top=1"))
    assert len(payload) == 1
    assert payload[0]["trabajador"] == "Hugo Fernández"
    assert payload[0]["costo_mano_obra"] == 180


def test_x5_workforce_monthly(client):
    """Verify monthly worked hours series."""
    payload = extract_response_payload(client.get(f"{API_PREFIX}/personal/mensual"))
    assert [row["horas"] for row in payload] == [8, 4]


def test_x6_plots_by_soil(client):
    """Verify soil type aggregation converts tons to kilograms."""
    payload = extract_response_payload(client.get(f"{API_PREFIX}/personal/parcelas-por-suelo"))
    clay_soil = next(row for row in payload if row["tipo_suelo"] == "Arcilloso")
    assert clay_soil["produccion_estimada_kg"] == 50000


def test_section_dashboards_include_standard_widgets(client):
    """Verify all three section dashboards expose cards, charts, and table."""
    for section_path in ("cosechas/seccion", "campo/seccion", "personal/seccion"):
        payload = extract_response_payload(client.get(f"{API_PREFIX}/{section_path}"))
        assert len(payload["cards"]) >= 3
        assert {"grafico_circular", "grafico_barras", "tabla"}.issubset(payload.keys())


def test_general_dashboard(client):
    """Verify consolidated executive dashboard exposes all visual blocks."""
    payload = extract_response_payload(client.get(f"{API_PREFIX}/dashboard/general"))
    assert len(payload["cards"]) >= 3
    assert len(payload["grafico_circular"]) == 3
    assert payload["grafico_barras"]
    assert payload["tabla"]


def test_indicator_catalog_lists_18_items(client):
    """Verify indicator catalog exposes all 18 domain endpoints."""
    payload = extract_response_payload(client.get(f"{API_PREFIX}/indicadores"))
    assert sum(len(domain_indicators) for domain_indicators in payload.values()) == 18


def test_invalid_query_returns_422(client):
    """Verify invalid integer query parameters return HTTP 422."""
    response = client.get(f"{API_PREFIX}/campo/insumos/stock-critico?limite=abc")
    assert response.status_code == 422


def test_empty_dataframes_return_zero_kpis(client, monkeypatch):
    """Verify empty SQL Server results degrade gracefully to zero KPIs."""
    empty_frame = pd.DataFrame(
        columns=[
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
    )
    monkeypatch.setattr(transaction_repository, "fetch_harvest_details", lambda filters=None: empty_frame)
    payload = extract_response_payload(client.get(f"{API_PREFIX}/cosechas/seccion"))
    assert payload["cards"]["total_cosechas"] == 0
