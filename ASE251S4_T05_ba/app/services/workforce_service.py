"""Facade unifying workforce labor cost and roster ranking services."""
from app.services.workforce_labor_service import workforce_labor_service
from app.services.workforce_roster_service import workforce_roster_service


class WorkforceService:
    """Delegates workforce indicator calculations to specialized labor and roster services."""

    def get_summary(self, filters=None):
        """Compute summary KPI cards for workforce headcount and labor costs.

        Args:
            filters (WorkforceFilterQuery | None): Optional date and activity filters.

        Returns:
            dict: Active/inactive users, total assignments, hours, and labor costs.
        """
        return workforce_labor_service.get_summary(filters)

    def get_by_role(self, filters=None):
        """Group users by organizational role with percentage shares.

        Args:
            filters (WorkforceRoleQuery | None): Optional active-status boolean filter.

        Returns:
            list[dict]: Role headcount and percentage share rows.
        """
        return workforce_roster_service.get_by_role(filters)

    def get_labor_by_activity(self, filters=None):
        """Aggregate worked hours and labor cost by field activity type.

        Args:
            filters (WorkforceFilterQuery | None): Optional date and top filters.

        Returns:
            list[dict]: Labor cost breakdown sorted by cost descending.
        """
        return workforce_labor_service.get_labor_by_activity(filters)

    def get_worker_ranking(self, filters=None):
        """Cross SQL Server assignment details with MongoDB users to rank workers.

        Args:
            filters (WorkerRankingQuery | None): Optional top, date, activity, and role filters.

        Returns:
            list[dict]: Top workers ordered by accumulated labor cost.
        """
        return workforce_roster_service.get_worker_ranking(filters)

    def get_monthly_evolution(self, filters=None):
        """Aggregate labor hours and costs by month or by activity type.

        Args:
            filters (WorkforceMonthlyQuery | None): Optional date, activity, and group_by filters.

        Returns:
            list[dict]: Aggregated labor evolution rows with average hourly rate.
        """
        return workforce_labor_service.get_monthly_evolution(filters)


workforce_service = WorkforceService()
