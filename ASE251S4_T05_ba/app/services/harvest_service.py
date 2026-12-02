"""Facade unifying harvest metrics and cross-database breakdown services."""
from app.services.harvest_breakdown_service import harvest_breakdown_service
from app.services.harvest_metrics_service import harvest_metrics_service


class HarvestService:
    """Delegates harvest indicator calculations to specialized metric and breakdown services."""

    def get_summary(self, filters=None):
        """Compute KPI summary totals for optimal, spoilage, and efficiency metrics.

        Args:
            filters (HarvestFilterQuery | None): Optional harvest filters.

        Returns:
            dict: Aggregated harvest KPI card metrics.
        """
        return harvest_metrics_service.get_summary(filters)

    def get_quality_breakdown(self, filters=None):
        """Compute exportable versus spoilage harvest proportions.

        Args:
            filters (HarvestFilterQuery | None): Optional harvest filters.

        Returns:
            list[dict]: Two-element quality breakdown list.
        """
        return harvest_metrics_service.get_quality_breakdown(filters)

    def get_by_crop(self, filters=None):
        """Aggregate harvest volumes and spoilage rates grouped by crop.

        Args:
            filters (HarvestFilterQuery | None): Optional date, supervisor, and top filters.

        Returns:
            list[dict]: Crop yield rows sorted by total kilos descending.
        """
        return harvest_metrics_service.get_by_crop(filters)

    def get_monthly_series(self, filters=None):
        """Aggregate harvest volumes by YYYY-MM period.

        Args:
            filters (HarvestFilterQuery | None): Optional date, crop, and supervisor filters.

        Returns:
            list[dict]: Chronologically ordered monthly harvest series.
        """
        return harvest_metrics_service.get_monthly_series(filters)

    def get_by_supervisor(self, filters=None):
        """Aggregate harvest performance metrics grouped by supervisor.

        Args:
            filters (HarvestFilterQuery | None): Optional date, crop, and top filters.

        Returns:
            list[dict]: Supervisor harvest performance rows.
        """
        return harvest_breakdown_service.get_by_supervisor(filters)

    def get_yield_by_plot(self, filters=None):
        """Cross SQL Server harvests with MongoDB plots to compute kg/ha yield.

        Args:
            filters (HarvestFilterQuery | None): Optional date, crop, and top filters.

        Returns:
            list[dict]: Yield metrics per agricultural plot.
        """
        return harvest_breakdown_service.get_yield_by_plot(filters)


harvest_service = HarvestService()
