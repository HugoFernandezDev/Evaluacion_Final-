"""Unit tests for SQLServerConnectionManager, SQLServerDatabase, and error handlers."""
import time
import pytest
from sqlalchemy.exc import OperationalError, SQLAlchemyError
from app.config.error_handlers import handle_internal_error
from app.database.sqlserver import SQLServerDatabase
from app.database.sqlserver_connection import SQLServerConnectionManager
from app.utils.exceptions import DatabaseConnectionError, DatabaseQueryError


def test_sqlserver_connection_manager_rejects_during_backoff():
    """Verify acquire_engine raises DatabaseConnectionError while backoff is active."""
    manager = SQLServerConnectionManager()
    manager.engine = object()
    manager.retry_after_timestamp = time.time() + 60
    with pytest.raises(DatabaseConnectionError):
        manager.acquire_engine()


def test_sqlserver_connection_manager_registers_failure_backoff():
    """Verify register_connection_failure moves retry_after_timestamp into the future."""
    manager = SQLServerConnectionManager()
    operational_error = OperationalError("SELECT 1", {}, Exception("connection refused"))
    before_timestamp = time.time()
    manager.register_connection_failure(operational_error)
    assert manager.retry_after_timestamp > before_timestamp


def test_sqlserver_connection_manager_ping_down_when_pool_uninitialized(monkeypatch):
    """Verify ping_status reports DOWN when engine initialization returns None."""
    manager = SQLServerConnectionManager()
    monkeypatch.setattr(manager, "init_pool", lambda: None)
    status = manager.ping_status()
    assert status["status"] == "DOWN"
    assert "error" in status


def test_sqlserver_read_dataframe_translates_sqlalchemy_error(monkeypatch):
    """Verify SQLAlchemyError during query execution is converted into DatabaseQueryError."""

    class _FailingEngine:
        """Minimal fake engine whose connect method raises SQLAlchemyError."""

        def connect(self):
            """Simulate a SQLAlchemy query failure."""
            raise SQLAlchemyError("syntax failure")

    monkeypatch.setattr(SQLServerDatabase.connection_manager, "acquire_engine", lambda: _FailingEngine())
    with pytest.raises(DatabaseQueryError):
        SQLServerDatabase.read_dataframe("SELECT 1")


def test_internal_error_handler_hides_detail_when_not_debug(client):
    """Verify unhandled internal errors return HTTP 500 with a sanitized message."""
    with client.application.app_context():
        response, status_code = handle_internal_error(RuntimeError("sensitive stack info"))
    body = response.get_json()
    assert status_code == 500
    assert body["success"] is False
    assert "error_detail" in body["errors"]
