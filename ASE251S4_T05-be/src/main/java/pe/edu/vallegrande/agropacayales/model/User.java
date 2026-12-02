package pe.edu.vallegrande.agropacayales.model;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Document(collection = "users")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class User implements LogicalDeletable {

    @Id
    private String id;

    @NotBlank(message = "El nombre es obligatorio.")
    @Size(max = FieldLengths.NAME, message = "El nombre no puede superar los {max} caracteres.")
    @Field("nombre")
    @JsonProperty("nombre")
    private String firstName;

    @NotBlank(message = "El apellido es obligatorio.")
    @Size(max = FieldLengths.NAME, message = "El apellido no puede superar los {max} caracteres.")
    @Field("apellido")
    @JsonProperty("apellido")
    private String lastName;

    @NotBlank(message = "El correo es obligatorio.")
    @Email(message = "El correo electrónico debe tener un formato válido.")
    @Size(max = FieldLengths.NAME, message = "El correo no puede superar los {max} caracteres.")
    @Indexed(unique = true)
    @Field("correo")
    @JsonProperty("correo")
    private String email;

    @JsonProperty(value = "password", access = JsonProperty.Access.WRITE_ONLY)
    @Field("password")
    private String password;

    @Size(max = FieldLengths.CODE, message = "El rol no puede superar los {max} caracteres.")
    @Field("rol")
    @JsonProperty("rol")
    private String role;

    @JsonFormat(pattern = "yyyy-MM-dd")
    @Field("fecha_nacimiento")
    @JsonProperty("fechaNacimiento")
    private LocalDate birthDate;

    @JsonFormat(pattern = "yyyy-MM-dd")
    @Field("fecha_contratacion")
    @JsonProperty("fechaContratacion")
    private LocalDate hireDate;

    @Builder.Default
    @Field("estado")
    @JsonProperty("estado")
    private Boolean status = true;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    @Field("created_at")
    private LocalDateTime createdAt;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    @Field("updated_at")
    private LocalDateTime updatedAt;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    @Field("deleted_at")
    private LocalDateTime deletedAt;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    @Field("restored_at")
    private LocalDateTime restoredAt;

    @JsonProperty("idUsuario")
    public String getUserId() {
        return this.id;
    }
}
