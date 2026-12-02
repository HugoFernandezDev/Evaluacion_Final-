"""WSGI entry point for production servers (Gunicorn / Waitress)."""
from app.config.settings import settings
from app.main import create_app

app = create_app(connect_db=True)

if __name__ == "__main__":
    app.run(host=settings.BIND_HOST, port=settings.FLASK_PORT, debug=settings.FLASK_DEBUG)
