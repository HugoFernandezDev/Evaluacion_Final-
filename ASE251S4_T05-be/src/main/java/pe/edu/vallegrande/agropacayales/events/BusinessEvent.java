package pe.edu.vallegrande.agropacayales.events;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BusinessEvent {
    private String eventType;
    private String entity;
    private String entityId;
    private String username;
    private Map<String, Object> details;
}
