"""Parameterized SQL Server DataFrame query execution backed by the shared pool."""
import logging
import pandas as pd
from sqlalchemy import text
from sqlalchemy.exc import OperationalError, SQLAlchemyError
from app.database.sqlserver_connection import sqlserver_connection
from app.utils.exceptions import DatabaseConnectionError, DatabaseQueryError

logger = logging.getLogger(__name__)


class SQLServerDatabase:
    """Facade for SQL Server DataFrame reads and delegated pool health operations."""

    connection_manager = sqlserver_connection

    @classmethod
    def init_pool(sql_db_class):
        """Initialize the shared SQL Server connection pool.

        Returns:
            Engine | None: Configured SQLAlchemy engine or None on failure.
        """
        return sql_db_class.connection_manager.init_pool()

    @classmethod
    def read_dataframe(sql_db_class, query, params=None):
        """Execute a parameterized SELECT query and return a Pandas DataFrame.

        Args:
            query (str): Parameterized SQL SELECT statement.
            params (dict | None): Bind parameters for the query.

        Returns:
            pd.DataFrame: Query results as a DataFrame.

        Raises:
            DatabaseConnectionError: If SQL Server is unreachable or in backoff.
            DatabaseQueryError: If the SQL query fails to execute.
        """
        active_engine = sql_db_class.connection_manager.acquire_engine()
        try:
            with active_engine.connect() as connection:
                return pd.read_sql(text(query), connection, params=params or {})
        except OperationalError as operational_error:
            sql_db_class.connection_manager.register_connection_failure(operational_error)
            raise DatabaseConnectionError("SQL Server", str(operational_error.orig)) from operational_error
        except SQLAlchemyError as sqlalchemy_error:
            logger.error("SQL Server query failed: %s", sqlalchemy_error)
            raise DatabaseQueryError("SQL Server", "read_dataframe", str(sqlalchemy_error)) from sqlalchemy_error

    @classmethod
    def ping_status(sql_db_class):
        """Return structured liveness status for SQL Server.

        Returns:
            dict: Status dict with ``status`` ('UP'/'DOWN') and optional ``error``.
        """
        return sql_db_class.connection_manager.ping_status()


def read_sql_dataframe(query, params=None):
    """Execute a SQL Server SELECT query through the shared pool.

    Args:
        query (str): Parameterized SQL SELECT statement.
        params (dict | None): Bind parameters for the query.

    Returns:
        pd.DataFrame: Resulting DataFrame.
    """
    return SQLServerDatabase.read_dataframe(query, params=params)
