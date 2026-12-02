package pe.edu.vallegrande.agropacayales.events;

import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.Map;

final class BusinessEventPayload {

    private static final String EVENT_ORIGIN = "backend-transaccional";
    private static final String KEY_EVENT_TYPE = "tipo_evento";
    private static final String KEY_ENTITY = "entidad";
    private static final String KEY_ENTITY_ID = "entidad_id";
    private static final String KEY_ORIGIN = "origen";
    private static final String KEY_USER = "usuario";
    private static final String KEY_DETAIL = "detalle";
    private static final String KEY_EVENT_DATE = "fecha_evento";

    private BusinessEventPayload() {
    }

    static Map<String, Object> from(BusinessEvent event) {
        Map<String, Object> payload = new HashMap<>();
        payload.put(KEY_EVENT_TYPE, event.getEventType());
        payload.put(KEY_ENTITY, event.getEntity());
        payload.put(KEY_ENTITY_ID, event.getEntityId());
        payload.put(KEY_ORIGIN, EVENT_ORIGIN);
        payload.put(KEY_USER, event.getUsername());
        payload.put(KEY_DETAIL, event.getDetails());
        payload.put(KEY_EVENT_DATE, OffsetDateTime.now().toString());
        return payload;
    }
}
