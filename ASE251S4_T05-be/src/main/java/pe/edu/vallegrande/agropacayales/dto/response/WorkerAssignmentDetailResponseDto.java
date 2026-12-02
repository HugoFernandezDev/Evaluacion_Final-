package pe.edu.vallegrande.agropacayales.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkerAssignmentDetailResponseDto {

    @JsonProperty("idAsignacionDetalle")
    private Long workerAssignmentDetailId;

    @JsonProperty("idUsuario")
    private String userId;

    @JsonProperty("nombreCompletoUsuario")
    private String userFullName;

    @JsonProperty("costoManoObra")
    private BigDecimal laborCost;
}
