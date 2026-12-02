"""SQL Server connection pool lifecycle, retry backoff, and liveness checks."""
import logging
import time
import urllib.parse
from sqlalchemy import create_engine, text
from sqlalchemy.exc import SQLAlchemyError
from app.config.settings import settings
from app.utils.constants import (
    SQL_LOGIN_TIMEOUT_SECONDS,
    SQL_MAX_OVERFLOW,
    SQL_POOL_RECYCLE_SECONDS,
    SQL_POOL_SIZE,
    SQL_POOL_TIMEOUT_SECONDS,
    SQL_QUERY_TIMEOUT_SECONDS,
    SQL_RETRY_BACKOFF_SECONDS,
)
from app.utils.exceptions import DatabaseConnectionError

logger = logging.getLogger(__name__)

TEMPORARILY_UNAVAILABLE_MESSAGE = "Servidor temporalmente no disponible"
POOL_UNINITIALIZED_MESSAGE = "Pool de SQL Server no inicializado"
HEALTH_CHECK_QUERY = "SELECT 1"


class SQLServerConnectionManager:
    """Owns SQLAlchemy pool creation, backoff gating, and SQL Server liveness checks."""

    def __init__(self):
        """Initialize empty pool state with no active retry backoff."""
        self.engine = None
        self.retry_after_timestamp = 0.0

    def _build_connection_url(self):
        """Build the SQLAlchemy connection URL for SQL Server from settings.

        Returns:
            str: ``mssql+pymssql`` URL with the password URL-encoded.
        """
        encoded_password = urllib.parse.quote_plus(settings.SQL_PASSWORD)
        return (
            f"mssql+pymssql://{settings.SQL_USER}:{encoded_password}@"
            f"{settings.SQL_SERVER}:{settings.SQL_PORT}/{settings.SQL_DATABASE}"
        )

    def init_pool(self):
        """Initialize the SQLAlchemy engine pool for SQL Server.

        Returns:
            Engine | None: Configured SQLAlchemy engine or None if initialization fails.
        """
        try:
            self.engine = create_engine(
                self._build_connection_url(),
                pool_size=SQL_POOL_SIZE,
                max_overflow=SQL_MAX_OVERFLOW,
                pool_timeout=SQL_POOL_TIMEOUT_SECONDS,
                pool_recycle=SQL_POOL_RECYCLE_SECONDS,
                pool_pre_ping=True,
                connect_args={
                    "login_timeout": SQL_LOGIN_TIMEOUT_SECONDS,
                    "timeout": SQL_QUERY_TIMEOUT_SECONDS,
                },
            )
            logger.info("SQL Server connection pool initialized")
            return self.engine
        except SQLAlchemyError as sqlalchemy_error:
            logger.warning("SQL Server pool initialization failed: %s", sqlalchemy_error)
            return None

    def acquire_engine(self):
        """Return a ready SQLAlchemy engine or raise if SQL Server is in backoff.

        Returns:
            Engine: Ready SQLAlchemy engine instance.

        Raises:
            DatabaseConnectionError: If the pool cannot initialize or backoff is active.
        """
        if self.engine is None:
            self.init_pool()
        if self.engine is None or time.time() < self.retry_after_timestamp:
            raise DatabaseConnectionError("SQL Server", TEMPORARILY_UNAVAILABLE_MESSAGE)
        return self.engine

    def register_connection_failure(self, operational_error):
        """Start the retry backoff window after an unreachable SQL Server error.

        Args:
            operational_error (OperationalError): Connectivity failure from SQLAlchemy.
        """
        self.retry_after_timestamp = time.time() + SQL_RETRY_BACKOFF_SECONDS
        logger.warning(
            "SQL Server unreachable; backing off %ss: %s",
            SQL_RETRY_BACKOFF_SECONDS,
            operational_error.orig,
        )

    def ping_status(self):
        """Return structured liveness status for SQL Server.

        Returns:
            dict: Status dict with ``status`` ('UP'/'DOWN') and optional ``error``.
        """
        if self.engine is None:
            self.init_pool()
        if self.engine is None:
            return {"status": "DOWN", "error": POOL_UNINITIALIZED_MESSAGE}
        try:
            with self.engine.connect() as connection:
                connection.execute(text(HEALTH_CHECK_QUERY))
            return {"status": "UP"}
        except SQLAlchemyError as sqlalchemy_error:
            logger.warning("SQL Server health ping failed: %s", sqlalchemy_error)
            return {"status": "DOWN", "error": str(sqlalchemy_error)}


sqlserver_connection = SQLServerConnectionManager()
