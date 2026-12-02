package pe.edu.vallegrande.agropacayales.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CropActivityRequestDto {

    @NotNull(message = "El ID del cultivo es obligatorio.")
    @JsonProperty("idCultivo")
    private Long cropId;

    @NotBlank(message = "El tipo de actividad es obligatorio.")
    @JsonProperty("tipoActividad")
    private String activityType;

    @JsonProperty("descripcion")
    private String description;

    @NotEmpty(message = "Debe incluir al menos un detalle de insumo para la actividad.")
    @Valid
    @JsonProperty("detalles")
    private List<ActivityDetailRequestDto> details;
}
