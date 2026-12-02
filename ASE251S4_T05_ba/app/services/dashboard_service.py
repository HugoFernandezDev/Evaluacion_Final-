"""Executive dashboard service aggregating metrics across all three domains."""
from app.schemas.query_schema import SupplyConsumptionQuery
from app.services.activity_analytics_service import activity_analytics_service
from app.services.supply_inventory_service import supply_inventory_service
from app.services.harvest_service import harvest_service
from app.services.workforce_service import workforce_service
from app.utils.constants import DASHBOARD_TOP_SUPPLIES_LIMIT


def _build_overview_cards(harvest_summary, activities_summary, supplies_summary, workforce_summary):
    """Pick the headline KPIs of each domain for the overview cards.

    Args:
        harvest_summary (dict): Harvest KPI summary.
        activities_summary (dict): Field activity KPI summary.
        supplies_summary (dict): Supply inventory KPI summary.
        workforce_summary (dict): Workforce KPI summary.

    Returns:
        dict: Overview card values keyed by indicator.
    """
    return {
        "kilos_cosechados": harvest_summary["kilos_totales"],
        "eficiencia_cosecha_pct": harvest_summary["eficiencia_cosecha_pct"],
        "valor_inventario": supplies_summary["valor_total_inventario"],
        "insumos_stock_critico": supplies_summary["insumos_stock_critico"],
        "tasa_cumplimiento_actividades_pct": activities_summary["tasa_cumplimiento_pct"],
        "costo_total_mano_obra": workforce_summary["costo_total_mano_obra"],
        "usuarios_activos": workforce_summary["usuarios_activos"],
    }


def _build_operating_costs(activities_summary, supplies_summary, workforce_summary):
    """List the operating cost categories shown in the cost chart.

    Args:
        activities_summary (dict): Field activity KPI summary.
        supplies_summary (dict): Supply inventory KPI summary.
        workforce_summary (dict): Workforce KPI summary.

    Returns:
        list[dict]: Cost category rows with their amounts.
    """
    return [
        {"categoria": "Actividades de campo", "monto": activities_summary["costo_total_acumulado"]},
        {"categoria": "Mano de obra", "monto": workforce_summary["costo_total_mano_obra"]},
        {"categoria": "Inventario de insumos", "monto": supplies_summary["valor_total_inventario"]},
    ]


class DashboardService:
    """Combines harvest, field operations, and workforce KPIs for the overview."""

    def get_general_overview(self):
        """Build the executive dashboard payload aggregating key cross-domain KPIs.

        Returns:
            dict: Overview cards, cost distribution chart, crop yield bars, and top supplies.
        """
        harvest_summary = harvest_service.get_summary()
        activities_summary = activity_analytics_service.get_activities_summary()
        supplies_summary = supply_inventory_service.get_supplies_summary()
        workforce_summary = workforce_service.get_summary()
        top_filter = SupplyConsumptionQuery(top=DASHBOARD_TOP_SUPPLIES_LIMIT)
        return {
            "cards": _build_overview_cards(
                harvest_summary, activities_summary, supplies_summary, workforce_summary
            ),
            "grafico_circular": _build_operating_costs(
                activities_summary, supplies_summary, workforce_summary
            ),
            "grafico_barras": harvest_service.get_by_crop(),
            "tabla": supply_inventory_service.get_supply_consumption(top_filter),
            "secciones": {
                "ana_felix_cosechas": harvest_summary,
                "hugo_fernandez_actividades_insumos": {**activities_summary, **supplies_summary},
                "axel_huapaya_personal": workforce_summary,
            },
        }


dashboard_service = DashboardService()
