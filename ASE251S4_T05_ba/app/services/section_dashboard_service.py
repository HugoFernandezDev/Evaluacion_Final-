"""Shared presentation assembler for domain section dashboards."""
from app.services.activity_analytics_service import activity_analytics_service
from app.services.harvest_service import harvest_service
from app.services.plot_service import plot_service
from app.services.supply_inventory_service import supply_inventory_service
from app.services.workforce_service import workforce_service

HARVEST_OWNER = "Ana Félix"
HARVEST_SECTION_TITLE = "Cosechas y Rendimiento"
FIELD_OPERATIONS_OWNER = "Hugo Fernández"
FIELD_OPERATIONS_SECTION_TITLE = "Actividades de Campo e Insumos"
WORKFORCE_OWNER = "Axel Huapaya"
WORKFORCE_SECTION_TITLE = "Personal y Mano de Obra"


def build_section_payload(student_name, section_title, widget_blocks, extra_blocks=None):
    """Compose the standardized section dashboard payload shared across all domains.

    Args:
        student_name (str): Responsible team member displayed on the section.
        section_title (str): Human-readable section title.
        widget_blocks (dict): Core visual widgets (cards, pie, bar, and table).
        extra_blocks (dict | None): Optional domain-specific extra blocks.

    Returns:
        dict: Standardized section dashboard dictionary.
    """
    section_payload = {
        "estudiante": student_name,
        "seccion": section_title,
        "cards": widget_blocks["cards"],
        "grafico_circular": widget_blocks["grafico_circular"],
        "grafico_barras": widget_blocks["grafico_barras"],
        "tabla": widget_blocks["tabla"],
    }
    if extra_blocks:
        section_payload.update(extra_blocks)
    return section_payload


class SectionDashboardService:
    """Presentation service assembling section dashboards from domain analytics services."""

    def get_harvest_section(self, filters=None):
        """Assemble the harvest analytics section dashboard.

        Args:
            filters (HarvestFilterQuery | None): Optional harvest filters.

        Returns:
            dict: Complete harvest section dashboard dictionary.
        """
        widget_blocks = {
            "cards": harvest_service.get_summary(filters),
            "grafico_circular": harvest_service.get_quality_breakdown(filters),
            "grafico_barras": harvest_service.get_by_crop(filters),
            "tabla": harvest_service.get_by_supervisor(filters),
        }
        extra_blocks = {
            "serie_mensual": harvest_service.get_monthly_series(filters),
            "rendimiento_parcelas": harvest_service.get_yield_by_plot(filters),
        }
        return build_section_payload(
            HARVEST_OWNER, HARVEST_SECTION_TITLE, widget_blocks, extra_blocks
        )

    def get_field_operations_section(self):
        """Assemble the field operations and supply inventory section dashboard.

        Returns:
            dict: Complete field operations section dashboard dictionary.
        """
        widget_blocks = {
            "cards": {
                **activity_analytics_service.get_activities_summary(),
                **supply_inventory_service.get_supplies_summary(),
            },
            "grafico_circular": supply_inventory_service.get_supplies_by_type(),
            "grafico_barras": activity_analytics_service.get_activities_by_type(),
            "tabla": supply_inventory_service.get_critical_stock(),
        }
        extra_blocks = {"consumo_insumos": supply_inventory_service.get_supply_consumption()}
        return build_section_payload(
            FIELD_OPERATIONS_OWNER, FIELD_OPERATIONS_SECTION_TITLE, widget_blocks, extra_blocks
        )

    def get_workforce_section(self):
        """Assemble the workforce and labor assignment section dashboard.

        Returns:
            dict: Complete workforce section dashboard dictionary.
        """
        widget_blocks = {
            "cards": workforce_service.get_summary(),
            "grafico_circular": workforce_service.get_by_role(),
            "grafico_barras": workforce_service.get_labor_by_activity(),
            "tabla": workforce_service.get_worker_ranking(),
        }
        extra_blocks = {
            "serie_mensual": workforce_service.get_monthly_evolution(),
            "parcelas_por_suelo": plot_service.get_plots_by_soil(),
        }
        return build_section_payload(
            WORKFORCE_OWNER, WORKFORCE_SECTION_TITLE, widget_blocks, extra_blocks
        )


section_dashboard_service = SectionDashboardService()
