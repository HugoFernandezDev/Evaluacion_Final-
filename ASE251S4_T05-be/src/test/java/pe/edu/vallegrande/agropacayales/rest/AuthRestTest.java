package pe.edu.vallegrande.agropacayales.rest;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.reactive.server.WebTestClient;
import pe.edu.vallegrande.agropacayales.exception.GlobalExceptionHandler;
import pe.edu.vallegrande.agropacayales.repository.mongo.UserRepository;
import pe.edu.vallegrande.agropacayales.security.JwtUtil;
import pe.edu.vallegrande.agropacayales.service.impl.AuthServiceImpl;
import reactor.core.publisher.Mono;

import java.util.Map;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AuthRestTest {

    @Test
    void unknownAccountReturnsUnauthorizedWithTheExistingErrorBody() {
        String email = "missing@example.com";
        UserRepository repository = mock(UserRepository.class);
        when(repository.findByEmailIgnoreCase(email)).thenReturn(Mono.empty());
        AuthServiceImpl service = new AuthServiceImpl(repository, mock(JwtUtil.class));
        WebTestClient client = WebTestClient.bindToController(new AuthRest(service))
                .controllerAdvice(new GlobalExceptionHandler())
                .build();

        client.post().uri("/api/auth/login")
                .bodyValue(Map.of("correo", email, "password", "sample-password"))
                .exchange()
                .expectStatus().isUnauthorized()
                .expectBody()
                .jsonPath("$.status").isEqualTo(401)
                .jsonPath("$.message").isEqualTo("Correo o contraseña incorrectos, o usuario inactivo.");
    }
}
