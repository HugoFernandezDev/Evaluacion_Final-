"""Kafka consumer: business events -> Pandas -> MongoDB, run as ``python -m app.kafka_consumer``."""
import json
import logging
import os
import time
from collections import deque
import pandas as pd
from confluent_kafka import Consumer, KafkaError, KafkaException, Producer
from prometheus_client import Counter, Gauge, start_http_server
from pydantic import ValidationError
from pymongo.errors import PyMongoError
from app.database.mongodb import mongo_db
from app.models.event import COLLECTION_NAME
from app.schemas.event_schema import EventInput

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("kafka-consumer")

BOOTSTRAP_SERVERS = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")
EVENTS_TOPIC = os.getenv("KAFKA_TOPIC", "agropacayales-business-events")
RESULTS_TOPIC = os.getenv("KAFKA_RESULTS_TOPIC", "agropacayales-analytics-results")
CONSUMER_GROUP = os.getenv("KAFKA_GROUP", "agropacayales-analytics-consumer")
METRICS_PORT = int(os.getenv("CONSUMER_METRICS_PORT", "9101"))
RETRY_SECONDS = 5
POLL_SECONDS = 1.0
WINDOW_SIZE = 500

EVENTS_CONSUMED = Counter(
    "agro_kafka_events_consumed_total", "Business events stored in MongoDB", ["entidad", "tipo_evento"]
)
EVENTS_INVALID = Counter("agro_kafka_events_invalid_total", "Events discarded by validation")
CONSUMER_UP = Gauge("agro_kafka_consumer_up", "1 when the consumer is connected to Kafka")

recent_events = deque(maxlen=WINDOW_SIZE)


def build_document(message, event_input):
    """Build the MongoDB document of one Kafka message.

    The identifier comes from the message coordinates, so a redelivery overwrites instead of duplicating.
    """
    document = event_input.to_document()
    document["_id"] = f"EVT-KAFKA-{message.partition()}-{message.offset()}-{message.timestamp()[1]}"
    document["entidad_id"] = document["entidad_id"] or "N/A"
    details = document["detalle"]
    document["detalle"] = json.dumps(details, ensure_ascii=False) if details else None
    return document


def summarize(document):
    """Aggregate the recent event window with Pandas.

    Returns:
        dict: Event totals by entity and by type.
    """
    recent_events.append({"entidad": document["entidad"], "tipo_evento": document["tipo_evento"]})
    frame = pd.DataFrame(recent_events)
    return {
        "ultimo_evento": document["_id"],
        "eventos_en_ventana": int(len(frame)),
        "por_entidad": {key: int(total) for key, total in frame["entidad"].value_counts().items()},
        "por_tipo": {key: int(total) for key, total in frame["tipo_evento"].value_counts().items()},
    }


def store_document(document):
    """Persist the event, retrying until MongoDB accepts it so no message is lost."""
    while True:
        try:
            database = mongo_db.get_database()
            if database is not None:
                database[COLLECTION_NAME].replace_one({"_id": document["_id"]}, document, upsert=True)
                return
        except PyMongoError as error:
            logger.error("[MONGO] %s; reintento en %ss", error, RETRY_SECONDS)
        time.sleep(RETRY_SECONDS)


def process(message, producer):
    """Validate, store, and summarize one Kafka message."""
    try:
        event_input = EventInput(**json.loads(message.value()))
    except (ValueError, TypeError, ValidationError) as error:
        EVENTS_INVALID.inc()
        logger.warning("[DESCARTADO] offset=%s: %s", message.offset(), error)
        return
    document = build_document(message, event_input)
    store_document(document)
    summary = summarize(document)
    EVENTS_CONSUMED.labels(document["entidad"], document["tipo_evento"]).inc()
    logger.info(
        "[KAFKA CONSUMIDO] topic=%s partition=%s offset=%s entidad=%s tipo=%s -> MongoDB %s",
        message.topic(), message.partition(), message.offset(),
        document["entidad"], document["tipo_evento"], document["_id"],
    )
    producer.produce(RESULTS_TOPIC, json.dumps(summary, ensure_ascii=False).encode("utf-8"))
    producer.poll(0)


def track_connection(error):
    """Mirror broker reachability reported by librdkafka, which reconnects by itself."""
    if error.code() == KafkaError._ALL_BROKERS_DOWN:
        CONSUMER_UP.set(0)
    logger.warning("[KAFKA] %s", error)


def consume():
    """Open the Kafka clients and process messages until a fatal client error."""
    producer = Producer({"bootstrap.servers": BOOTSTRAP_SERVERS})
    consumer = Consumer({
        "bootstrap.servers": BOOTSTRAP_SERVERS,
        "group.id": CONSUMER_GROUP,
        "auto.offset.reset": "earliest",
        "enable.auto.commit": False,
        "topic.metadata.refresh.interval.ms": 10000,
        "error_cb": track_connection,
    })
    try:
        consumer.subscribe([EVENTS_TOPIC], on_assign=lambda _client, _partitions: CONSUMER_UP.set(1))
        logger.info("[KAFKA] Suscrito a %s en %s", EVENTS_TOPIC, BOOTSTRAP_SERVERS)
        while True:
            message = consumer.poll(POLL_SECONDS)
            if message is None:
                continue
            if message.error():
                logger.warning("[KAFKA] %s", message.error())
                continue
            CONSUMER_UP.set(1)
            process(message, producer)
            consumer.commit(message=message, asynchronous=False)
    finally:
        CONSUMER_UP.set(0)
        consumer.close()
        producer.flush(RETRY_SECONDS)


def main():
    """Expose metrics and keep the consumer alive across Kafka outages."""
    start_http_server(METRICS_PORT)
    while True:
        try:
            consume()
        except KafkaException as error:
            logger.warning("[KAFKA] %s; reintento en %ss", error, RETRY_SECONDS)
        time.sleep(RETRY_SECONDS)


if __name__ == "__main__":
    main()
