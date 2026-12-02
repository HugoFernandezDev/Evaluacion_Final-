"""MongoDB repository for raw supply catalog reads."""
from app.database.mongodb import mongo_db
from app.models.supply import COLLECTION_NAME


class SupplyRepository:
    """Reads raw supply documents from MongoDB without performing business calculations."""

    def find_all_with_positive_stock(self):
        """Fetch raw supply documents whose stock is strictly greater than zero.

        Returns:
            list[dict]: Raw MongoDB supply documents.
        """
        return mongo_db.find_documents(
            COLLECTION_NAME,
            query={"stock": {"$exists": True, "$gt": 0}},
        )

    def find_below_stock_threshold(self, threshold):
        """Fetch raw supply documents with positive stock at or below ``threshold``.

        Args:
            threshold (int): Maximum stock units to include.

        Returns:
            list[dict]: Raw MongoDB supply documents matching the threshold.
        """
        return mongo_db.find_documents(
            COLLECTION_NAME,
            query={"stock": {"$exists": True, "$lte": threshold, "$gt": 0}},
        )


supply_repository = SupplyRepository()
