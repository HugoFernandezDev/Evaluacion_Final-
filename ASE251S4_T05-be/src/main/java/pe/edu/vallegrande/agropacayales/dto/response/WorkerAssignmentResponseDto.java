package pe.edu.vallegrande.agropacayales.dto.response;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkerAssignmentResponseDto {

    @JsonProperty("idAsignacionCabecera")
    private Long workerAssignmentId;

    @JsonProperty("idActividad")
    private Long activityId;

    @JsonProperty("tipoActividad")
    private String activityType;

    @JsonProperty("nombreCultivo")
    private String cropName;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    @JsonProperty("fechaAsignacion")
    private LocalDateTime assignmentDate;

    @JsonProperty("horasTrabajadas")
    private BigDecimal workedHours;

    @JsonProperty("costoTotalManoObra")
    private BigDecimal totalLaborCost;

    @JsonProperty("observacion")
    private String observation;

    @JsonProperty("estado")
    private Boolean status;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    private LocalDateTime createdAt;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    private LocalDateTime updatedAt;

    @JsonProperty("detalles")
    private List<WorkerAssignmentDetailResponseDto> details;
}
