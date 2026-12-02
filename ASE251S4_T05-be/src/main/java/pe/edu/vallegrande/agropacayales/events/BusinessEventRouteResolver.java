package pe.edu.vallegrande.agropacayales.events;

import org.springframework.http.HttpMethod;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class BusinessEventRouteResolver {

    private static final int ENTITY_GROUP_INDEX = 1;
    private static final int SECOND_SEGMENT_INDEX = 2;
    private static final int THIRD_SEGMENT_INDEX = 3;
    private static final String DELETE_SEGMENT = "eliminar";
    private static final String RESTORE_SEGMENT = "restaurar";
    private static final String DELETION_EVENT = "ELIMINACION";
    private static final String UPDATE_EVENT = "ACTUALIZACION";
    private static final String ACTION_SEGMENTS_REGEX =
            "importar|exportar|login|buscar|filtrar|estado|registrar|eliminar|restaurar|listar|actividad|parcela";
    private static final Pattern ROUTE_PATTERN =
            Pattern.compile("^/api/([a-z\\-]+)(?:/([^/]+))?(?:/([^/]+))?(?:/([^/]+))?$");

    private static final Map<String, String> ENTITY_MAPPINGS = Map.of(
            "insumos", "INSUMO",
            "parcelas", "PARCELA",
            "usuarios", "USUARIO",
            "harvest", "COSECHA",
            "actividades-cultivos", "ACTIVIDAD",
            "asignaciones-trabajadores", "ASIGNACION",
            "auth", "SESION"
    );

    private static final List<Map.Entry<String, String>> PATH_EVENT_RULES = List.of(
            Map.entry("/importar/", "IMPORTACION"),
            Map.entry("/exportar/", "EXPORTACION"),
            Map.entry("/login", "LOGIN"),
            Map.entry("/" + RESTORE_SEGMENT, "RESTAURACION"),
            Map.entry("/" + DELETE_SEGMENT, DELETION_EVENT)
    );

    private static final Map<HttpMethod, String> METHOD_EVENT_TYPES = Map.of(
            HttpMethod.DELETE, DELETION_EVENT,
            HttpMethod.POST, "CREACION",
            HttpMethod.PUT, UPDATE_EVENT,
            HttpMethod.PATCH, UPDATE_EVENT
    );

    public record ResolvedRoute(String eventType, String entity, String entityId) {
    }

    public Optional<ResolvedRoute> resolve(HttpMethod method, String path) {
        Matcher routeMatcher = ROUTE_PATTERN.matcher(path);
        if (!routeMatcher.matches()) {
            return Optional.empty();
        }
        String entity = ENTITY_MAPPINGS.get(routeMatcher.group(ENTITY_GROUP_INDEX));
        String eventType = entity == null ? null : resolveEventType(method, path);
        if (eventType == null) {
            return Optional.empty();
        }
        return Optional.of(new ResolvedRoute(eventType, entity, extractEntityId(routeMatcher)));
    }

    private String extractEntityId(Matcher routeMatcher) {
        String secondSegment = routeMatcher.group(SECOND_SEGMENT_INDEX);
        boolean isEntityId = secondSegment != null && !secondSegment.matches(ACTION_SEGMENTS_REGEX);
        if (isEntityId) {
            return secondSegment;
        }
        boolean isActionTarget = DELETE_SEGMENT.equals(secondSegment) || RESTORE_SEGMENT.equals(secondSegment);
        return isActionTarget ? routeMatcher.group(THIRD_SEGMENT_INDEX) : null;
    }

    // Path first: logical deletes use PATCH or PUT, not DELETE.
    private String resolveEventType(HttpMethod method, String path) {
        for (Map.Entry<String, String> rule : PATH_EVENT_RULES) {
            if (path.contains(rule.getKey())) {
                return rule.getValue();
            }
        }
        return METHOD_EVENT_TYPES.get(method);
    }
}
