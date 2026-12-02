FROM python:3.12-slim

# Sin .pyc el contenedor queda inmutable, y sin buffer los logs llegan al instante a docker/kubectl logs.
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app

WORKDIR /app

# curl solo se instala porque lo necesita el HEALTHCHECK; la imagen slim no lo trae.
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

# requirements.txt va antes que el código para reutilizar la capa de dependencias entre builds.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app/ ./app/
COPY wsgi.py .
COPY .env.example .

# Un usuario sin privilegios limita el daño si el proceso web es comprometido.
RUN adduser --disabled-password --gecos "" appuser && chown -R appuser:appuser /app
USER appuser

EXPOSE 5000

# start-period cubre la conexión inicial a MongoDB y SQL Server antes de marcar el contenedor como fallido.
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:5000/health || exit 1

# 4 workers atienden en paralelo los cálculos de Pandas, que bloquean un worker mientras se ejecutan.
CMD ["gunicorn", "-w", "4", "-b", "0.0.0.0:5000", "wsgi:app"]
