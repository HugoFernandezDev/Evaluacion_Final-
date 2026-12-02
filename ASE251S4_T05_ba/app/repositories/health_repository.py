"""Repository delegating connectivity checks to the database adapters."""
from app.database.mongodb import mongo_db
from app.database.sqlserver import SQLServerDatabase


class HealthRepository:
    """Encapsulates connectivity probes against MongoDB and SQL Server."""

    def check_mongodb_connection(self):
        """Retrieve MongoDB connectivity diagnostics and collection metadata.

        Returns:
            dict: MongoDB connection status dictionary.
        """
        return mongo_db.check_connection()

    def check_databases_liveness(self):
        """Retrieve structured liveness status for MongoDB and SQL Server.

        Returns:
            dict: Liveness status dictionary per database backend.
        """
        return {
            "mongodb": mongo_db.ping_status(),
            "sqlserver": SQLServerDatabase.ping_status(),
        }


health_repository = HealthRepository()
