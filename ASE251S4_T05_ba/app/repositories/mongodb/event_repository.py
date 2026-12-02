"""MongoDB repository for persisting and reading business audit events."""
from app.database.mongodb import mongo_db
from app.models import event


class EventRepository:
    """Manages persistence and retrieval of business events in MongoDB."""

    def save(self, document):
        """Persist a single business event document.

        Args:
            document (dict): Event document payload.

        Returns:
            str: Inserted MongoDB identifier.
        """
        return mongo_db.insert_one(event.COLLECTION_NAME, document)

    def fetch_all(self):
        """Read and normalize all business event documents.

        Returns:
            pd.DataFrame: Normalized business events DataFrame.
        """
        return event.normalize_events(mongo_db.find_dataframe(event.COLLECTION_NAME))


event_repository = EventRepository()
