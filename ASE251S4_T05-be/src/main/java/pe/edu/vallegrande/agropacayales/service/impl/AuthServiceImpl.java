package pe.edu.vallegrande.agropacayales.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import pe.edu.vallegrande.agropacayales.dto.request.LoginRequestDto;
import pe.edu.vallegrande.agropacayales.dto.response.LoginResponseDto;
import pe.edu.vallegrande.agropacayales.exception.InvalidCredentialsException;
import pe.edu.vallegrande.agropacayales.model.User;
import pe.edu.vallegrande.agropacayales.repository.mongo.UserRepository;
import pe.edu.vallegrande.agropacayales.security.JwtUtil;
import pe.edu.vallegrande.agropacayales.service.AuthService;
import reactor.core.publisher.Mono;

import java.util.Map;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private static final String DEFAULT_ROLE = "OPERARIO";
    private static final String TOKEN_TYPE = "Bearer";

    private final UserRepository userRepository;
    private final JwtUtil jwtUtil;

    @Override
    public Mono<LoginResponseDto> login(LoginRequestDto request) {
        return userRepository.findByEmailIgnoreCase(request.getEmail().trim())
                .filter(user -> Boolean.TRUE.equals(user.getStatus()))
                .filter(user -> user.getPassword() != null && user.getPassword().equals(request.getPassword()))
                .switchIfEmpty(Mono.error(InvalidCredentialsException::new))
                .map(this::toResponse);
    }

    @Override
    public Mono<Map<String, Object>> validateToken(String token) {
        return Mono.justOrEmpty(jwtUtil.validateToken(token));
    }

    private LoginResponseDto toResponse(User user) {
        String resolvedRole = user.getRole() == null ? DEFAULT_ROLE : user.getRole().toUpperCase();
        return LoginResponseDto.builder()
                .id(user.getId())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .email(user.getEmail())
                .role(resolvedRole)
                .status(user.getStatus())
                .token(jwtUtil.generateToken(user.getEmail(), resolvedRole, user.getFirstName()))
                .tokenType(TOKEN_TYPE)
                .expiresIn(jwtUtil.getExpirationSeconds())
                .build();
    }
}
