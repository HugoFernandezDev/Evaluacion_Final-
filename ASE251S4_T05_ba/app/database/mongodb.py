"""MongoDB connection manager and data access helpers."""
import logging
import pandas as pd
from pymongo import MongoClient
from pymongo.errors import ConnectionFailure, PyMongoError, ServerSelectionTimeoutError
from app.config.settings import settings
from app.utils.constants import MONGO_SERVER_TIMEOUT_MS
from app.utils.exceptions import DatabaseConnectionError, DatabaseQueryError

logger = logging.getLogger(__name__)

COLLECTION_ALIASES = {
    "supplies": "insumos",
    "insumos": "supplies",
    "plots": "parcelas",
    "parcelas": "plots",
    "users": "usuarios",
    "usuarios": "users",
    "business_events": "eventos_negocio",
    "eventos_negocio": "business_events",
}


class MongoDatabase:
    """Manages the MongoDB client lifecycle and raw collection queries."""

    client = None
    database = None

    @classmethod
    def connect(mongo_db_class):
        """Initialize the MongoDB client and verify server reachability.

        Returns:
            Database | None: Active MongoDB database instance, or None on failure.
        """
        try:
            mongo_db_class.client = MongoClient(
                settings.MONGO_URI,
                serverSelectionTimeoutMS=MONGO_SERVER_TIMEOUT_MS,
            )
            mongo_db_class.database = mongo_db_class.client[settings.MONGO_DATABASE]
            mongo_db_class.client.admin.command("ping")
            logger.info("Connected to MongoDB database '%s'", settings.MONGO_DATABASE)
            return mongo_db_class.database
        except (ConnectionFailure, ServerSelectionTimeoutError, PyMongoError) as pymongo_error:
            logger.warning("MongoDB connection unavailable: %s", pymongo_error)
            return None

    @classmethod
    def get_database(mongo_db_class):
        """Return the active MongoDB database instance, connecting lazily if needed.

        Returns:
            Database | None: Active MongoDB database handle.
        """
        if mongo_db_class.database is None:
            mongo_db_class.connect()
        return mongo_db_class.database

    @classmethod
    def resolve_collection_name(mongo_db_class, active_db, collection_name):
        """Resolve bilingual collection aliases between Spanish and English names.

        Args:
            active_db (Database): Active MongoDB database handle.
            collection_name (str): Preferred collection name.

        Returns:
            str: Existing collection name in the database or the preferred default.
        """
        existing_collections = active_db.list_collection_names()
        if collection_name in existing_collections:
            return collection_name
        fallback_name = COLLECTION_ALIASES.get(collection_name)
        if fallback_name and fallback_name in existing_collections:
            return fallback_name
        return collection_name

    @staticmethod
    def _stringify_document_ids(documents):
        """Convert ObjectId values to strings so documents are JSON serializable.

        Args:
            documents (list[dict]): Raw MongoDB documents, modified in place.

        Returns:
            list[dict]: The same documents with string ``_id`` values.
        """
        for document in documents:
            if "_id" in document:
                document["_id"] = str(document["_id"])
        return documents

    @classmethod
    def find_documents(mongo_db_class, collection_name, query=None, projection=None):
        """Fetch raw documents from a MongoDB collection.

        Args:
            collection_name (str): Target collection name.
            query (dict | None): Optional MongoDB filter document.
            projection (dict | None): Optional field projection specification.

        Returns:
            list[dict]: Documents with stringified ``_id`` values.

        Raises:
            DatabaseConnectionError: If the client is not initialized or MongoDB is unreachable.
            DatabaseQueryError: If MongoDB rejects the query.
        """
        active_db = mongo_db_class.get_database()
        if active_db is None:
            raise DatabaseConnectionError("MongoDB", "Cliente no inicializado")
        try:
            target_name = mongo_db_class.resolve_collection_name(active_db, collection_name)
            documents = list(active_db[target_name].find(query or {}, projection))
            return mongo_db_class._stringify_document_ids(documents)
        except (ConnectionFailure, ServerSelectionTimeoutError) as connection_error:
            logger.error("MongoDB unreachable during find on '%s': %s", collection_name, connection_error)
            raise DatabaseConnectionError("MongoDB", str(connection_error)) from connection_error
        except PyMongoError as pymongo_error:
            logger.error("MongoDB query error on '%s': %s", collection_name, pymongo_error)
            raise DatabaseQueryError("MongoDB", f"find({collection_name})", str(pymongo_error)) from pymongo_error

    @classmethod
    def find_dataframe(mongo_db_class, collection_name, query=None, projection=None):
        """Read a MongoDB collection into a Pandas DataFrame.

        Args:
            collection_name (str): Target collection name.
            query (dict | None): Optional MongoDB filter document.
            projection (dict | None): Optional field projection specification.

        Returns:
            pd.DataFrame: DataFrame containing matching documents.

        Raises:
            DatabaseConnectionError: If MongoDB is unreachable.
            DatabaseQueryError: If the find operation fails.
        """
        documents = mongo_db_class.find_documents(collection_name, query=query, projection=projection)
        return pd.DataFrame(documents)

    @classmethod
    def insert_one(mongo_db_class, collection_name, document):
        """Insert a single document into a MongoDB collection.

        Args:
            collection_name (str): Target collection name.
            document (dict): Document payload to persist.

        Returns:
            str: String representation of the inserted document ID.

        Raises:
            DatabaseConnectionError: If MongoDB is unavailable.
            DatabaseQueryError: If the insert operation fails.
        """
        active_db = mongo_db_class.get_database()
        if active_db is None:
            raise DatabaseConnectionError("MongoDB", "Base de datos no disponible")
        try:
            target_name = mongo_db_class.resolve_collection_name(active_db, collection_name)
            insert_result = active_db[target_name].insert_one(document)
            return str(insert_result.inserted_id)
        except PyMongoError as pymongo_error:
            logger.error("MongoDB insert failed on '%s': %s", collection_name, pymongo_error)
            raise DatabaseQueryError("MongoDB", f"insert_one({collection_name})", str(pymongo_error)) from pymongo_error

    @classmethod
    def check_connection(mongo_db_class):
        """Verify connectivity with MongoDB and list available collections.

        Returns:
            dict: Connection status metadata including collections or error context.
        """
        active_db = mongo_db_class.get_database()
        if mongo_db_class.client is None or active_db is None:
            return {"status": "error", "connected": False, "message": "Cliente de MongoDB no inicializado"}
        try:
            mongo_db_class.client.admin.command("ping")
            collections = active_db.list_collection_names()
            return {
                "status": "success",
                "connected": True,
                "database": settings.MONGO_DATABASE,
                "collections_count": len(collections),
                "collections": collections,
                "message": "Conexión a MongoDB Atlas establecida exitosamente",
            }
        except (ConnectionFailure, ServerSelectionTimeoutError, PyMongoError) as pymongo_error:
            logger.error("MongoDB connectivity check failed: %s", pymongo_error)
            return {
                "status": "error",
                "connected": False,
                "error": str(pymongo_error),
                "message": "No se pudo establecer conexión con MongoDB Atlas",
            }

    @classmethod
    def ping_status(mongo_db_class):
        """Return structured liveness state for MongoDB.

        Returns:
            dict: Status dict with ``status`` ('UP'/'DOWN') and optional ``error``.
        """
        status_info = mongo_db_class.check_connection()
        if status_info.get("connected"):
            return {"status": "UP"}
        return {"status": "DOWN", "error": status_info.get("error", status_info.get("message"))}


mongo_db = MongoDatabase()


def get_database():
    """Return the active MongoDB database instance.

    Returns:
        Database | None: Active MongoDB database handle.
    """
    return mongo_db.get_database()


def check_connection():
    """Run a MongoDB connection check and return its diagnostic summary.

    Returns:
        dict: Connection diagnostics dictionary.
    """
    return mongo_db.check_connection()
