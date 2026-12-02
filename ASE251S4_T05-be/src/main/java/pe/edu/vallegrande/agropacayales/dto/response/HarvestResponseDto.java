package pe.edu.vallegrande.agropacayales.dto.response;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HarvestResponseDto {

    @JsonProperty("idHarvest")
    private Integer harvestId;

    @JsonProperty("responsable")
    private String responsible;

    @JsonFormat(pattern = "yyyy-MM-dd")
    @JsonProperty("fechaCosecha")
    private LocalDate harvestDate;

    @JsonProperty("estado")
    private Boolean status;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    private LocalDateTime createdAt;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    private LocalDateTime updatedAt;

    @JsonProperty("detalles")
    private List<HarvestDetailResponseDto> details;
}
