"""Unit tests for query/event schema aliases and the split analytics services."""
from datetime import date
import pytest
from pydantic import ValidationError
from app.schemas.event_schema import EventInput
from app.schemas.query_schema import ActivityFilterQuery, WorkforceMonthlyQuery
from app.services.analytics.crop_acreage_service import CropAcreageService
from app.services.analytics.restock_service import RestockService
from app.services.analytics.supply_budget_service import SupplyBudgetService
from app.utils.constants import (
    DEFAULT_LEAD_SUPPLY_CATEGORY,
    FALLBACK_RESTOCK_TARGET,
    FALLBACK_RESTOCK_THRESHOLD,
    NO_CROP_LABEL,
)

PLOTS_BY_SOIL_URL = "/api/v1/analytics/personal/parcelas-por-suelo"
# Between the default and fallback restock thresholds, so only the fallback applies.
LOW_BUT_NOT_CRITICAL_STOCK = 20


class FakeSupplyRepository:
    """In-memory supply repository returning documents only above a threshold."""

    def __init__(self, documents, visible_from_threshold):
        """Store the fake documents and the threshold from which they become visible.

        Args:
            documents (list[dict]): Supply documents to return.
            visible_from_threshold (int): Smallest threshold that returns the documents.
        """
        self.documents = documents
        self.visible_from_threshold = visible_from_threshold

    def find_all_with_positive_stock(self):
        """Return every fake supply document.

        Returns:
            list[dict]: Fake documents.
        """
        return list(self.documents)

    def find_below_stock_threshold(self, threshold):
        """Return the documents only when ``threshold`` is wide enough.

        Args:
            threshold (int): Requested stock threshold.

        Returns:
            list[dict]: Fake documents or an empty list.
        """
        return list(self.documents) if threshold >= self.visible_from_threshold else []


class FakePlotRepository:
    """In-memory plot repository with no registered plots."""

    def find_all(self):
        """Return an empty plot list.

        Returns:
            list[dict]: No documents.
        """
        return []


def test_activity_filter_accepts_spanish_aliases():
    """Verify Spanish query parameters populate the English schema fields."""
    filters = ActivityFilterQuery(
        fecha_inicio="2024-01-01", fecha_fin="2024-02-01", tipo_actividad=" riego ", completado="si"
    )
    assert filters.start_date == date(2024, 1, 1)
    assert filters.end_date == date(2024, 2, 1)
    assert filters.activity_type == "riego"
    assert filters.completed is True


def test_date_range_validation_is_shared():
    """Verify the shared date range mixin rejects inverted ranges."""
    with pytest.raises(ValidationError):
        WorkforceMonthlyQuery(fecha_inicio="2024-03-01", fecha_fin="2024-01-01")


def test_event_document_keeps_spanish_keys():
    """Verify events are stored with the Spanish keys of the integration contract."""
    document = EventInput(tipo_evento="CREACION", entidad=" insumo ").to_document()
    assert document["tipo_evento"] == "CREACION"
    assert document["entidad"] == "INSUMO"
    assert document["fecha_evento"] is not None
    assert "fecha_ingesta" in document


def test_supply_budget_without_supplies_uses_default_category():
    """Verify an empty inventory reports the default leading category."""
    payload = SupplyBudgetService(FakeSupplyRepository([], 0)).get_supply_budget_by_category()
    assert payload["categoria_con_mas_gasto"] is None
    assert DEFAULT_LEAD_SUPPLY_CATEGORY in payload["toma_de_decision"]


def test_crop_acreage_without_plots_uses_no_crop_label():
    """Verify an empty plot collection reports the no-crop label."""
    payload = CropAcreageService(FakePlotRepository()).get_plot_hectares_by_crop()
    assert payload["total_hectareas"] == 0
    assert NO_CROP_LABEL in payload["toma_de_decision"]


def test_restock_falls_back_to_wider_threshold():
    """Verify restock uses the fallback threshold and target when none is strictly critical."""
    supplies = [{"_id": "s1", "nombre": "Urea", "precio": "10", "stock": LOW_BUT_NOT_CRITICAL_STOCK}]
    service = RestockService(FakeSupplyRepository(supplies, FALLBACK_RESTOCK_THRESHOLD))
    payload = service.get_critical_stock_restock_budget()
    assert payload["insumos_con_stock_bajo"] == 1
    expected_units = FALLBACK_RESTOCK_TARGET - LOW_BUT_NOT_CRITICAL_STOCK
    assert payload["insumos_a_comprar"][0]["unidades_a_comprar"] == expected_units


def test_plots_by_soil_endpoint_filters_in_use(client):
    """Verify the plots-by-soil route applies the Spanish ``en_uso`` filter."""
    response = client.get(PLOTS_BY_SOIL_URL, query_string={"en_uso": "true"})
    rows = response.get_json()["data"]
    assert response.status_code == 200
    assert [row["tipo_suelo"] for row in rows] == ["Arcilloso"]
