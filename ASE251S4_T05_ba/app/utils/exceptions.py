"""Domain-specific exception hierarchy for analytics and database errors."""
from http import HTTPStatus


class AnalyticsError(Exception):
    """Base exception for recoverable analytics service errors."""

    def __init__(self, message, status_code=HTTPStatus.INTERNAL_SERVER_ERROR):
        """Initialize the analytics error with message and HTTP status code.

        Args:
            message (str): Human-readable description of the error.
            status_code (int): HTTP status code associated with the failure.
        """
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class DatabaseConnectionError(AnalyticsError):
    """Raised when a required database backend is unreachable."""

    def __init__(self, backend_name, detail):
        """Initialize a connection error for a specific database backend.

        Args:
            backend_name (str): Name of the database backend (MongoDB or SQL Server).
            detail (str): Underlying error detail for diagnostics.
        """
        self.backend_name = backend_name
        self.detail = detail
        super().__init__(
            f"No se pudo conectar con {backend_name}: {detail}",
            status_code=HTTPStatus.SERVICE_UNAVAILABLE,
        )


class DatabaseQueryError(AnalyticsError):
    """Raised when executing a database query fails."""

    def __init__(self, backend_name, operation, detail):
        """Initialize a query execution error with operational context.

        Args:
            backend_name (str): Name of the database backend.
            operation (str): Query or collection operation that failed.
            detail (str): Underlying error detail.
        """
        self.backend_name = backend_name
        self.operation = operation
        self.detail = detail
        super().__init__(
            f"Error ejecutando {operation} en {backend_name}: {detail}",
            status_code=HTTPStatus.INTERNAL_SERVER_ERROR,
        )
