package pe.edu.vallegrande.agropacayales.security;

import org.junit.jupiter.api.Test;

import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

class JwtUtilTest {

    private static final String SECRET = "unit-test-secret-key-with-enough-length";
    private static final long ONE_HOUR_SECONDS = 3600L;
    private static final long ALREADY_EXPIRED_SECONDS = -1L;

    @Test
    void generatedTokenIsValidAndCarriesItsClaims() {
        JwtUtil jwtUtil = new JwtUtil(SECRET, ONE_HOUR_SECONDS);

        Optional<Map<String, Object>> claims =
                jwtUtil.validateToken(jwtUtil.generateToken("admin@agro.pe", "ADMIN", "Carlos"));

        assertThat(claims).isPresent();
        assertThat(claims.get()).containsEntry("sub", "admin@agro.pe").containsEntry("rol", "ADMIN");
    }

    @Test
    void tamperedMalformedOrExpiredTokensAreRejected() {
        JwtUtil jwtUtil = new JwtUtil(SECRET, ONE_HOUR_SECONDS);
        String token = jwtUtil.generateToken("admin@agro.pe", "ADMIN", "Carlos");
        String expiredToken = new JwtUtil(SECRET, ALREADY_EXPIRED_SECONDS)
                .generateToken("admin@agro.pe", "ADMIN", "Carlos");

        assertThat(jwtUtil.validateToken(token + "x")).isEmpty();
        assertThat(jwtUtil.validateToken("not-a-token")).isEmpty();
        assertThat(jwtUtil.validateToken(" ")).isEmpty();
        assertThat(jwtUtil.validateToken(expiredToken)).isEmpty();
    }
}
