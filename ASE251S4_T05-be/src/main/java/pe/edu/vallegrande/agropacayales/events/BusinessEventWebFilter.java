package pe.edu.vallegrande.agropacayales.events;

import pe.edu.vallegrande.agropacayales.events.BusinessEventRouteResolver.ResolvedRoute;
import pe.edu.vallegrande.agropacayales.security.AuthWebFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

import java.util.HashMap;
import java.util.Map;

@Component
@Order(BusinessEventWebFilter.FILTER_ORDER)
@RequiredArgsConstructor
public class BusinessEventWebFilter implements WebFilter {

    // After AuthWebFilter, so the user email is already resolved.
    static final int FILTER_ORDER = 10;

    private static final int DEFAULT_SUCCESS_STATUS = 200;
    private static final String DETAIL_METHOD = "metodo";
    private static final String DETAIL_PATH = "ruta";
    private static final String DETAIL_STATUS = "status";

    private final ObjectProvider<BusinessEventPublisher> publisher;
    // Stateless, so the filter owns it instead of requiring a bean that @WebFluxTest slices do not load.
    private final BusinessEventRouteResolver routeResolver = new BusinessEventRouteResolver();

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        return chain.filter(exchange).doOnSuccess(ignored -> registerEvent(exchange));
    }

    private void registerEvent(ServerWebExchange exchange) {
        HttpStatusCode status = exchange.getResponse().getStatusCode();
        if (isSuccessful(status)) {
            publishIfTracked(exchange, status);
        }
    }

    // A missing status means the handler set none, which WebFlux answers as 200.
    private static boolean isSuccessful(HttpStatusCode status) {
        return status == null || status.is2xxSuccessful();
    }

    private void publishIfTracked(ServerWebExchange exchange, HttpStatusCode status) {
        String path = exchange.getRequest().getPath().value();
        routeResolver.resolve(exchange.getRequest().getMethod(), path)
                .ifPresent(route -> publishEvent(exchange, route, path, status));
    }

    private void publishEvent(
            ServerWebExchange exchange, ResolvedRoute route, String path, HttpStatusCode status) {
        BusinessEvent event = BusinessEvent.builder()
                .eventType(route.eventType())
                .entity(route.entity())
                .entityId(route.entityId())
                .username(exchange.getAttribute(AuthWebFilter.ATTR_EMAIL))
                .details(buildDetails(exchange, path, status))
                .build();
        publisher.ifAvailable(eventPublisher -> eventPublisher.publish(event));
    }

    private Map<String, Object> buildDetails(ServerWebExchange exchange, String path, HttpStatusCode status) {
        Map<String, Object> detailMap = new HashMap<>();
        detailMap.put(DETAIL_METHOD, String.valueOf(exchange.getRequest().getMethod()));
        detailMap.put(DETAIL_PATH, path);
        detailMap.put(DETAIL_STATUS, status == null ? DEFAULT_SUCCESS_STATUS : status.value());
        return detailMap;
    }
}
