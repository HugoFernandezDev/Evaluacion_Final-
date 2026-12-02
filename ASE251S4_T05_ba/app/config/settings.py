"""Application settings loaded from environment variables."""
import os
from dotenv import load_dotenv

load_dotenv()

DEFAULT_MONGO_URI = "mongodb://localhost:27017/agropacayales_db"
DEFAULT_DATABASE_NAME = "agropacayales_db"
DEFAULT_SQL_SERVER = "localhost"
DEFAULT_SQL_PORT = "1433"
DEFAULT_SQL_USER = "sa"
DEFAULT_FLASK_PORT = 5000
DEFAULT_FLASK_ENV = "development"
DEFAULT_FLASK_DEBUG_VALUE = "False"
TRUTHY_DEBUG_VALUES = ("true", "1", "t")
DEFAULT_BIND_HOST = "0.0.0.0"


class Settings:
    """Centralized runtime configuration for databases and Flask."""

    MONGO_URI = os.getenv("MONGO_URI", DEFAULT_MONGO_URI)
    MONGO_DATABASE = os.getenv("MONGO_DATABASE", os.getenv("MONGO_DB_NAME", DEFAULT_DATABASE_NAME))
    MONGO_DB_NAME = MONGO_DATABASE

    SQL_SERVER = os.getenv("SQL_SERVER", DEFAULT_SQL_SERVER)
    SQL_PORT = os.getenv("SQL_PORT", DEFAULT_SQL_PORT)
    SQL_DATABASE = os.getenv("SQL_DATABASE", DEFAULT_DATABASE_NAME)
    SQL_USER = os.getenv("SQL_USER", DEFAULT_SQL_USER)
    SQL_PASSWORD = os.getenv("SQL_PASSWORD", "")

    PORT = int(os.getenv("PORT", os.getenv("FLASK_PORT", DEFAULT_FLASK_PORT)))
    FLASK_PORT = PORT
    FLASK_ENV = os.getenv("FLASK_ENV", DEFAULT_FLASK_ENV)
    FLASK_DEBUG = os.getenv("FLASK_DEBUG", DEFAULT_FLASK_DEBUG_VALUE).lower() in TRUTHY_DEBUG_VALUES
    BIND_HOST = os.getenv("FLASK_HOST", DEFAULT_BIND_HOST)


settings = Settings()
