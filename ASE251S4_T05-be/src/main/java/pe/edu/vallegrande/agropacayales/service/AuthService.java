package pe.edu.vallegrande.agropacayales.service;

import pe.edu.vallegrande.agropacayales.dto.request.LoginRequestDto;
import pe.edu.vallegrande.agropacayales.dto.response.LoginResponseDto;
import reactor.core.publisher.Mono;

import java.util.Map;

public interface AuthService {
    Mono<LoginResponseDto> login(LoginRequestDto request);
    Mono<Map<String, Object>> validateToken(String token);
}
