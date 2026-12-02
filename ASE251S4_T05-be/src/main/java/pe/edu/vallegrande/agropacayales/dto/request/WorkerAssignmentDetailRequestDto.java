package pe.edu.vallegrande.agropacayales.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkerAssignmentDetailRequestDto {

    private static final String MIN_LABOR_COST = "0.01";

    @NotBlank(message = "El ID de usuario es obligatorio.")
    @JsonProperty("idUsuario")
    private String userId;

    @NotNull(message = "El costo de mano de obra es obligatorio.")
    @DecimalMin(value = MIN_LABOR_COST, message = "El costo de mano de obra debe ser mayor a cero.")
    @JsonProperty("costoManoObra")
    private BigDecimal laborCost;
}
