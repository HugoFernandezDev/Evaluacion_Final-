package pe.edu.vallegrande.agropacayales.events;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.apache.kafka.clients.producer.RecordMetadata;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import java.util.Map;

@Slf4j
@Component
@ConditionalOnProperty(name = "analytics.events.kafka-enabled", havingValue = "true")
public class KafkaEventProducer {

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;
    private final String topic;

    public KafkaEventProducer(KafkaTemplate<String, String> kafkaTemplate,
                              ObjectMapper objectMapper,
                              @Value("${analytics.events.topic}") String topic) {
        this.kafkaTemplate = kafkaTemplate;
        this.objectMapper = objectMapper;
        this.topic = topic;
    }

    // Keyed by entity so events of the same entity keep their order inside one partition.
    public void send(String entity, Map<String, Object> payload) throws JsonProcessingException {
        String json = objectMapper.writeValueAsString(payload);
        kafkaTemplate.send(topic, entity, json).whenComplete((result, error) -> {
            if (error != null) {
                log.warn("[KAFKA] Evento {} no publicado: {}", entity, error.getMessage());
                return;
            }
            RecordMetadata metadata = result.getRecordMetadata();
            log.info("[KAFKA PUBLICADO] topic={} partition={} offset={} payload={}",
                    metadata.topic(), metadata.partition(), metadata.offset(), json);
        });
    }
}
