package pe.edu.vallegrande.agropacayales.security;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

@Component
@Order(AuthWebFilter.FILTER_ORDER)
public class AuthWebFilter implements WebFilter {

    static final int FILTER_ORDER = 0;

    public static final String ATTR_EMAIL = "auth.correo";
    public static final String ATTR_ROLE = "auth.rol";
    private static final String BEARER_PREFIX = "Bearer ";
    private static final int BEARER_PREFIX_LENGTH = BEARER_PREFIX.length();
    private static final String ADMIN_ROLE = "ADMIN";
    private static final String CLAIM_SUBJECT = "sub";
    private static final String CLAIM_ROLE = "rol";
    private static final String CORS_ALLOW_ALL = "*";
    private static final String API_PREFIX = "/api/";
    private static final String AUTH_PREFIX = "/api/auth/";
    private static final String UNAUTHORIZED_MESSAGE = "Token ausente, inválido o expirado. Inicie sesión en /api/auth/login";
    private static final String FORBIDDEN_MESSAGE = "La operación requiere rol ADMIN";
    private static final String ERROR_BODY_TEMPLATE = "{\"status\":%d,\"error\":\"%s\",\"message\":\"%s\"}";
    private static final List<String> ADMIN_ROUTE_MARKERS = List.of(
            "/eliminar", "/restaurar", "/importar/"
    );

    private final ObjectProvider<JwtUtil> jwtUtilProvider;
    private final boolean enforce;

    // Optional so @WebFluxTest slices can start without JwtUtil.
    public AuthWebFilter(ObjectProvider<JwtUtil> jwtUtilProvider, @Value("${security.enforce:false}") boolean enforce) {
        this.jwtUtilProvider = jwtUtilProvider;
        this.enforce = enforce;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        JwtUtil jwtUtil = jwtUtilProvider.getIfAvailable();
        if (jwtUtil == null) {
            return chain.filter(exchange);
        }
        // Claims are always resolved so handlers can read the caller even when access is not enforced.
        Map<String, Object> claims = resolveClaims(exchange, jwtUtil);
        return enforce ? authorize(exchange, chain, claims) : chain.filter(exchange);
    }

    private Mono<Void> authorize(ServerWebExchange exchange, WebFilterChain chain, Map<String, Object> claims) {
        String path = exchange.getRequest().getPath().value();
        HttpMethod method = exchange.getRequest().getMethod();
        if (isPublicRoute(path, method)) {
            return chain.filter(exchange);
        }
        if (claims == null) {
            return reject(exchange, HttpStatus.UNAUTHORIZED, UNAUTHORIZED_MESSAGE);
        }
        if (isAdminRoute(path, method) && !hasAdminRole(claims)) {
            return reject(exchange, HttpStatus.FORBIDDEN, FORBIDDEN_MESSAGE);
        }
        return chain.filter(exchange);
    }

    private static boolean hasAdminRole(Map<String, Object> claims) {
        return ADMIN_ROLE.equalsIgnoreCase(String.valueOf(claims.get(CLAIM_ROLE)));
    }

    private Map<String, Object> resolveClaims(ServerWebExchange exchange, JwtUtil jwtUtil) {
        String header = exchange.getRequest().getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith(BEARER_PREFIX)) {
            Map<String, Object> claims = jwtUtil.validateToken(header.substring(BEARER_PREFIX_LENGTH)).orElse(null);
            if (claims != null) {
                exchange.getAttributes().put(ATTR_EMAIL, String.valueOf(claims.get(CLAIM_SUBJECT)));
                exchange.getAttributes().put(ATTR_ROLE, String.valueOf(claims.get(CLAIM_ROLE)));
                return claims;
            }
        }
        return null;
    }

    private boolean isPublicRoute(String path, HttpMethod method) {
        return !path.startsWith(API_PREFIX) || path.startsWith(AUTH_PREFIX)
                || HttpMethod.GET.equals(method) || HttpMethod.OPTIONS.equals(method);
    }

    private boolean isAdminRoute(String path, HttpMethod method) {
        if (HttpMethod.DELETE.equals(method)) {
            return true;
        }
        return ADMIN_ROUTE_MARKERS.stream().anyMatch(path::contains);
    }

    private Mono<Void> reject(ServerWebExchange exchange, HttpStatus status, String message) {
        exchange.getResponse().setStatusCode(status);
        exchange.getResponse().getHeaders().setContentType(MediaType.APPLICATION_JSON);
        exchange.getResponse().getHeaders().set(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, CORS_ALLOW_ALL);
        String jsonPayload = String.format(ERROR_BODY_TEMPLATE, status.value(), status.getReasonPhrase(), message);
        DataBuffer buffer = exchange.getResponse().bufferFactory().wrap(jsonPayload.getBytes(StandardCharsets.UTF_8));
        return exchange.getResponse().writeWith(Mono.just(buffer));
    }
}
