"""Compatibility facade delegating the field operations section to SectionDashboardService."""
from app.services.section_dashboard_service import section_dashboard_service


class FieldOperationsService:
    """Delegates field operations section assembly to the shared presentation service."""

    def get_section_dashboard(self):
        """Return the assembled field operations section payload.

        Returns:
            dict: Complete field operations section dashboard dictionary.
        """
        return section_dashboard_service.get_field_operations_section()


field_operations_service = FieldOperationsService()
