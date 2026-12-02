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
public class CropActivityResponseDto {

    @JsonProperty("idActividad")
    private Long activityId;

    @JsonProperty("idCultivo")
    private Long cropId;

    @JsonProperty("nombreCultivo")
    private String cropName;

    @JsonProperty("tipoActividad")
    private String activityType;

    @JsonProperty("descripcion")
    private String description;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    @JsonProperty("fechaActividad")
    private LocalDateTime activityDate;

    @JsonProperty("costoTotal")
    private BigDecimal totalCost;

    @JsonProperty("estado")
    private Boolean status;

    @JsonProperty("completado")
    private Boolean completed;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    private LocalDateTime createdAt;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    private LocalDateTime updatedAt;

    @JsonProperty("detalles")
    private List<ActivityDetailResponseDto> details;
}
