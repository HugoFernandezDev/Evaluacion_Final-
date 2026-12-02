"""MongoDB repository for normalized master collections (supplies, plots, users)."""
from app.database.mongodb import mongo_db
from app.models import plot, supply, user


class MasterRepository:
    """Provides normalized DataFrame views over MongoDB master collections."""

    def fetch_supplies(self):
        """Load and normalize the supplies collection from MongoDB.

        Returns:
            pd.DataFrame: Normalized supplies DataFrame.
        """
        return supply.normalize_supplies(mongo_db.find_dataframe(supply.COLLECTION_NAME))

    def fetch_plots(self):
        """Load and normalize the plots collection from MongoDB.

        Returns:
            pd.DataFrame: Normalized plots DataFrame.
        """
        return plot.normalize_plots(mongo_db.find_dataframe(plot.COLLECTION_NAME))

    def fetch_users(self):
        """Load and normalize the users collection while excluding password hashes.

        Returns:
            pd.DataFrame: Normalized users DataFrame.
        """
        raw_frame = mongo_db.find_dataframe(user.COLLECTION_NAME, projection=user.USER_PROJECTION)
        return user.normalize_users(raw_frame)


master_repository = MasterRepository()
