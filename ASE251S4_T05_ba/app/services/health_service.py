"""Service layer for database health and liveness diagnostics."""
from app.repositories.health_repository import health_repository


class HealthService:
    """Coordinates connectivity checks through the health repository."""

    def get_database_status(self):
        """Return MongoDB connectivity diagnostics for the status endpoint.

        Returns:
            dict: MongoDB connection status and collection list.
        """
        return health_repository.check_mongodb_connection()

    def get_service_health(self):
        """Return combined application and database liveness summary.

        Returns:
            dict: Overall ``UP`` state plus per-database connectivity details.
        """
        db_checks = health_repository.check_databases_liveness()
        return {
            "status": "UP",
            "mongodb": db_checks["mongodb"]["status"],
            "sqlserver": db_checks["sqlserver"]["status"],
            "details": db_checks,
        }


health_service = HealthService()
