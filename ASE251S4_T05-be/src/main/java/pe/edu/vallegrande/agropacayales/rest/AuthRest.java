package pe.edu.vallegrande.agropacayales.rest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pe.edu.vallegrande.agropacayales.dto.request.LoginRequestDto;
import pe.edu.vallegrande.agropacayales.service.AuthService;
import reactor.core.publisher.Mono;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Auth-Rest", description = "Autenticación con JWT contra el maestro de usuarios (MongoDB)")
public class AuthRest {

    private static final String BEARER_PREFIX = "Bearer ";
    private static final int BEARER_PREFIX_LENGTH = BEARER_PREFIX.length();
    private static final String KEY_MESSAGE = "message";
    private static final String UNAUTHORIZED_RESPONSE_CODE = "401";
    private static final String MISSING_TOKEN_MESSAGE = "Token ausente";
    private static final String INVALID_TOKEN_MESSAGE = "Token inválido o expirado";

    private final AuthService authService;

    @PostMapping("/login")
    @Operation(summary = "Iniciar sesión", description = "Valida correo y contraseña y devuelve un token JWT (Bearer)")
    @ApiResponse(responseCode = "200", description = "Credenciales válidas")
    @ApiResponse(responseCode = UNAUTHORIZED_RESPONSE_CODE, description = "Credenciales inválidas o usuario inactivo")
    public Mono<ResponseEntity<Object>> login(@Valid @RequestBody LoginRequestDto request) {
        return authService.login(request)
                .map(loginResponse -> ResponseEntity.ok((Object) loginResponse));
    }

    @GetMapping("/me")
    @Operation(summary = "Usuario autenticado", description = "Valida el token Bearer y devuelve sus datos")
    public Mono<ResponseEntity<Object>> me(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.startsWith(BEARER_PREFIX)) {
            return Mono.just(ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(KEY_MESSAGE, MISSING_TOKEN_MESSAGE)));
        }
        return authService.validateToken(authorizationHeader.substring(BEARER_PREFIX_LENGTH))
                .map(claims -> ResponseEntity.ok((Object) claims))
                .defaultIfEmpty(ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(KEY_MESSAGE, INVALID_TOKEN_MESSAGE)));
    }
}
