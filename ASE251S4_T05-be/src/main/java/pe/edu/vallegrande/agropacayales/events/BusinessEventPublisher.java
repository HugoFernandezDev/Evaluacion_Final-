package pe.edu.vallegrande.agropacayales.events;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

import java.time.Duration;
import java.util.Map;

@Slf4j
@Component
public class BusinessEventPublisher {

    private static final String DEFAULT_ANALYTICS_URL = "http://localhost:5000";
    private static final int REQUEST_TIMEOUT_SECONDS = 3;
    private static final String ANALYTICS_EVENTS_URI = "/api/v1/analytics/eventos";

    private final WebClient webClient;
    private final boolean enabled;
    private final ObjectProvider<KafkaEventProducer> kafkaProducer;

    public BusinessEventPublisher(WebClient.Builder builder,
                                  @Value("${analytics.url:" + DEFAULT_ANALYTICS_URL + "}") String analyticsUrl,
                                  @Value("${analytics.events.enabled:true}") boolean enabled,
                                  ObjectProvider<KafkaEventProducer> kafkaProducer) {
        this.kafkaProducer = kafkaProducer;
        this.webClient = builder.baseUrl(analyticsUrl).build();
        this.enabled = enabled;
    }

    // Fire-and-forget: analytics must never fail a business request.
    public void publish(BusinessEvent event) {
        if (!enabled || event == null) {
            return;
        }
        Map<String, Object> payload = BusinessEventPayload.from(event);
        KafkaEventProducer producer = kafkaProducer.getIfAvailable();
        if (producer != null) {
            publishToKafka(producer, event, payload);
            return;
        }
        Mono.defer(() -> send(payload))
                .subscribeOn(Schedulers.boundedElastic())
                .subscribe(
                        response -> log.debug("Evento {} {} enviado al backend analítico", event.getEventType(), event.getEntity()),
                        error -> log.warn("No se pudo enviar el evento {} {} al backend analítico: {}",
                                event.getEventType(), event.getEntity(), error.getMessage()));
    }

    // KafkaTemplate.send blocks while fetching metadata, so it must not run on the event loop.
    private void publishToKafka(KafkaEventProducer producer, BusinessEvent event, Map<String, Object> payload) {
        Mono.fromCallable(() -> {
                    producer.send(event.getEntity(), payload);
                    return true;
                })
                .subscribeOn(Schedulers.boundedElastic())
                .subscribe(
                        sent -> log.debug("Evento {} {} entregado al productor Kafka", event.getEventType(), event.getEntity()),
                        error -> log.warn("No se pudo publicar el evento {} {} en Kafka: {}",
                                event.getEventType(), event.getEntity(), error.getMessage()));
    }

    private Mono<ResponseEntity<Void>> send(Map<String, Object> payload) {
        return webClient.post()
                .uri(ANALYTICS_EVENTS_URI)
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(payload)
                .retrieve()
                .toBodilessEntity()
                .timeout(Duration.ofSeconds(REQUEST_TIMEOUT_SECONDS));
    }
}
