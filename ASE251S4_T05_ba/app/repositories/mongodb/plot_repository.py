"""MongoDB repository for raw agricultural plot reads."""
from app.database.mongodb import mongo_db
from app.models.plot import COLLECTION_NAME


class PlotRepository:
    """Reads raw plot documents from MongoDB without performing business calculations."""

    def find_all(self):
        """Fetch all raw plot documents from the configured collection.

        Returns:
            list[dict]: Raw MongoDB plot documents.
        """
        return mongo_db.find_documents(COLLECTION_NAME)


plot_repository = PlotRepository()
