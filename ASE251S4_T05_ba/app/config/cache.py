"""In-memory cache instance used for expensive analytical queries."""
from flask_caching import Cache
from app.utils.constants import DEFAULT_CACHE_TIMEOUT_SECONDS

cache = Cache(
    config={
        "CACHE_TYPE": "SimpleCache",
        "CACHE_DEFAULT_TIMEOUT": DEFAULT_CACHE_TIMEOUT_SECONDS,
    }
)
