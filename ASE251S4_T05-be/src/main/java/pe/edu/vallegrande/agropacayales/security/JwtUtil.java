package pe.edu.vallegrande.agropacayales.security;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

@Slf4j
@Component
public class JwtUtil {

    private static final Base64.Encoder ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder DECODER = Base64.getUrlDecoder();
    private static final String HEADER = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";
    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private static final String DEFAULT_EXPIRATION_SECONDS = "28800";
    private static final String SIGNING_ERROR_MESSAGE = "No se pudo firmar el token JWT con " + HMAC_ALGORITHM;
    private static final String JWT_SEGMENT_SEPARATOR = ".";
    private static final String JWT_SPLIT_REGEX = "\\.";
    private static final int JWT_SEGMENT_COUNT = 3;
    private static final int HEADER_SEGMENT_INDEX = 0;
    private static final int PAYLOAD_SEGMENT_INDEX = 1;
    private static final int SIGNATURE_SEGMENT_INDEX = 2;
    private static final String CLAIM_SUBJECT = "sub";
    private static final String CLAIM_ROLE = "rol";
    private static final String CLAIM_NAME = "nombre";
    private static final String CLAIM_ISSUED_AT = "iat";
    private static final String CLAIM_EXPIRATION = "exp";

    private final ObjectMapper mapper = new ObjectMapper();
    private final byte[] secretKey;
    private final long expirationSeconds;

    public JwtUtil(@Value("${security.jwt.secret}") String secret,
                   @Value("${security.jwt.expiration-seconds:" + DEFAULT_EXPIRATION_SECONDS + "}") long expirationSeconds) {
        this.secretKey = secret.getBytes(StandardCharsets.UTF_8);
        this.expirationSeconds = expirationSeconds;
    }

    public String generateToken(String email, String role, String firstName) {
        try {
            String encodedHeader = ENCODER.encodeToString(HEADER.getBytes(StandardCharsets.UTF_8));
            String encodedPayload = ENCODER.encodeToString(mapper.writeValueAsBytes(buildClaims(email, role, firstName)));
            String signingInput = encodedHeader + JWT_SEGMENT_SEPARATOR + encodedPayload;
            return signingInput + JWT_SEGMENT_SEPARATOR + ENCODER.encodeToString(signContent(signingInput));
        } catch (JsonProcessingException | GeneralSecurityException exception) {
            throw new IllegalStateException(SIGNING_ERROR_MESSAGE, exception);
        }
    }

    private Map<String, Object> buildClaims(String email, String role, String firstName) {
        long currentEpochSeconds = Instant.now().getEpochSecond();
        Map<String, Object> claims = new LinkedHashMap<>();
        claims.put(CLAIM_SUBJECT, email);
        claims.put(CLAIM_ROLE, role);
        claims.put(CLAIM_NAME, firstName);
        claims.put(CLAIM_ISSUED_AT, currentEpochSeconds);
        claims.put(CLAIM_EXPIRATION, currentEpochSeconds + expirationSeconds);
        return claims;
    }

    public Optional<Map<String, Object>> validateToken(String token) {
        return Optional.ofNullable(token)
                .filter(value -> !value.isBlank())
                .map(value -> value.split(JWT_SPLIT_REGEX))
                .flatMap(this::verifyAndReadClaims)
                .filter(this::isNotExpired);
    }

    private Optional<Map<String, Object>> verifyAndReadClaims(String[] tokenParts) {
        try {
            return hasVerifiedSegments(tokenParts) ? readClaims(tokenParts[PAYLOAD_SEGMENT_INDEX]) : Optional.empty();
        } catch (IllegalArgumentException | IOException | GeneralSecurityException exception) {
            // A bad token is a client error: treat the caller as anonymous.
            log.debug("Token JWT rechazado: {}", exception.getMessage());
            return Optional.empty();
        }
    }

    private boolean hasVerifiedSegments(String[] tokenParts) throws GeneralSecurityException {
        return tokenParts.length == JWT_SEGMENT_COUNT && hasValidSignature(tokenParts);
    }

    private Optional<Map<String, Object>> readClaims(String encodedPayload) throws IOException {
        Map<String, Object> claims = mapper.readValue(
                DECODER.decode(encodedPayload), new TypeReference<Map<String, Object>>() {});
        return Optional.ofNullable(claims);
    }

    // Constant-time comparison avoids leaking how much of the signature matched.
    private boolean hasValidSignature(String[] tokenParts) throws GeneralSecurityException {
        byte[] expectedSignature = signContent(
                tokenParts[HEADER_SEGMENT_INDEX] + JWT_SEGMENT_SEPARATOR + tokenParts[PAYLOAD_SEGMENT_INDEX]);
        return MessageDigest.isEqual(expectedSignature, DECODER.decode(tokenParts[SIGNATURE_SEGMENT_INDEX]));
    }

    private boolean isNotExpired(Map<String, Object> claims) {
        return claims != null && claims.get(CLAIM_EXPIRATION) instanceof Number expiration
                && expiration.longValue() > Instant.now().getEpochSecond();
    }

    public long getExpirationSeconds() {
        return expirationSeconds;
    }

    private byte[] signContent(String tokenContent) throws GeneralSecurityException {
        Mac macInstance = Mac.getInstance(HMAC_ALGORITHM);
        macInstance.init(new SecretKeySpec(secretKey, HMAC_ALGORITHM));
        return macInstance.doFinal(tokenContent.getBytes(StandardCharsets.UTF_8));
    }
}
