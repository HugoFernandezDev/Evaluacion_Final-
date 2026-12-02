"""Flask application factory and blueprint wiring for AgroPacayales Analytics."""
import logging
from flasgger import Swagger
from flask import Flask
from flask_cors import CORS
from prometheus_client import CollectorRegistry
from prometheus_flask_exporter import PrometheusMetrics
from app.config.cache import cache
from app.config.error_handlers import register_error_handlers
from app.config.settings import settings
from app.config.swagger import swagger_bp
from app.database.mongodb import mongo_db
from app.database.sqlserver import SQLServerDatabase
from app.routes.analytics_routes import analytics_bp
from app.routes.dashboard_routes import dashboard_bp
from app.routes.event_routes import event_bp
from app.routes.field_operations_routes import field_operations_bp
from app.routes.harvest_routes import harvest_bp
from app.routes.status import status_bp
from app.routes.system_routes import system_bp
from app.routes.workforce_routes import workforce_bp
from app.utils.constants import (
    DASHBOARD_ROUTE_PREFIX,
    EVENTS_ROUTE_PREFIX,
    FIELD_OPERATIONS_ROUTE_PREFIX,
    HARVEST_ROUTE_PREFIX,
    WORKFORCE_ROUTE_PREFIX,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)

SWAGGER_CONFIG = {
    "title": "AgroPacayales Analytics API - Sprint 8",
    "description": (
        "Analytics Backend (Python + Flask + Pandas): domain indicators, "
        "executive dashboard, and event ingestion."
    ),
    "version": "2.0.0",
    "uiversion": 3,
}


def _configure_app(flask_app):
    """Apply CORS, Swagger, JSON, and cache configuration to the app.

    Args:
        flask_app (Flask): Application instance being configured.
    """
    CORS(flask_app, resources={r"/*": {"origins": "*"}})
    flask_app.config["SWAGGER"] = SWAGGER_CONFIG
    flask_app.json.ensure_ascii = False
    Swagger(flask_app)
    cache.init_app(flask_app)
    # Own registry: several apps coexist in one process (module-level app and WSGI app).
    PrometheusMetrics(flask_app, registry=CollectorRegistry(), group_by="url_rule")


def _initialize_databases():
    """Open the MongoDB client and the SQL Server connection pool."""
    mongo_db.connect()
    SQLServerDatabase.init_pool()


def _register_blueprints(flask_app):
    """Mount every analytics and system blueprint under its URL prefix.

    Args:
        flask_app (Flask): Application instance receiving the blueprints.
    """
    flask_app.register_blueprint(status_bp)
    flask_app.register_blueprint(system_bp)
    flask_app.register_blueprint(analytics_bp)
    flask_app.register_blueprint(swagger_bp)
    flask_app.register_blueprint(dashboard_bp, url_prefix=DASHBOARD_ROUTE_PREFIX)
    flask_app.register_blueprint(harvest_bp, url_prefix=HARVEST_ROUTE_PREFIX)
    flask_app.register_blueprint(field_operations_bp, url_prefix=FIELD_OPERATIONS_ROUTE_PREFIX)
    flask_app.register_blueprint(workforce_bp, url_prefix=WORKFORCE_ROUTE_PREFIX)
    flask_app.register_blueprint(event_bp, url_prefix=EVENTS_ROUTE_PREFIX)


def create_app(connect_db=True):
    """Create and configure the Flask analytics application instance.

    Args:
        connect_db (bool): Whether to eagerly initialize MongoDB and SQL Server pools.

    Returns:
        Flask: Fully configured Flask application with blueprints and error handlers.
    """
    flask_app = Flask(__name__)
    _configure_app(flask_app)
    if connect_db:
        _initialize_databases()
    _register_blueprints(flask_app)
    register_error_handlers(flask_app)
    return flask_app


app = create_app(connect_db=False)

if __name__ == "__main__":
    app = create_app(connect_db=True)
    app.run(host=settings.BIND_HOST, port=settings.FLASK_PORT, debug=settings.FLASK_DEBUG)
