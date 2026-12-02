package pe.edu.vallegrande.agropacayales.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkerAssignmentRequestDto {

    private static final String MIN_WORKED_HOURS = "0.1";

    @NotNull(message = "El ID de la actividad de cultivo es obligatorio.")
    @JsonProperty("idActividad")
    private Long activityId;

    @NotNull(message = "Las horas trabajadas son obligatorias.")
    @DecimalMin(value = MIN_WORKED_HOURS, message = "Las horas trabajadas deben ser mayores a 0.")
    @JsonProperty("horasTrabajadas")
    private BigDecimal workedHours;

    @JsonProperty("observacion")
    private String observation;

    @NotEmpty(message = "Debe asignar al menos un trabajador a la actividad.")
    @Valid
    @JsonProperty("detalles")
    private List<WorkerAssignmentDetailRequestDto> details;
}
