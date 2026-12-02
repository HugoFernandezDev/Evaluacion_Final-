package pe.edu.vallegrande.agropacayales.config;

import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsWebFilter;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
public class CorsConfig {

    private static final long MAX_AGE_SECONDS = 3600L;
    private static final String ALL_PATHS = "/**";
    private static final String ANY_VALUE = "*";
    // Wildcard is safe because cross-origin credentials are disabled.
    private static final List<String> ALLOWED_ORIGINS = List.of(
            "http://localhost:4200", "http://34.231.123.147", "http://34.231.123.147:5001", ANY_VALUE);
    private static final List<String> ALLOWED_METHODS = List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS");

    @Bean
    @Order(Ordered.HIGHEST_PRECEDENCE)
    public CorsWebFilter corsWebFilter() {
        CorsConfiguration corsConfig = new CorsConfiguration();
        corsConfig.setAllowedOrigins(ALLOWED_ORIGINS);
        corsConfig.setMaxAge(MAX_AGE_SECONDS);
        corsConfig.setAllowedMethods(ALLOWED_METHODS);
        corsConfig.setAllowedHeaders(List.of(ANY_VALUE));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration(ALL_PATHS, corsConfig);

        return new CorsWebFilter(source);
    }
}
