package pe.edu.vallegrande.agropacayales.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoginResponseDto {
    private String id;

    @JsonProperty("nombre")
    private String firstName;

    @JsonProperty("apellido")
    private String lastName;

    @JsonProperty("correo")
    private String email;

    @JsonProperty("rol")
    private String role;

    @JsonProperty("estado")
    private Boolean status;

    private String token;
    private String tokenType;
    private Long expiresIn;
}
