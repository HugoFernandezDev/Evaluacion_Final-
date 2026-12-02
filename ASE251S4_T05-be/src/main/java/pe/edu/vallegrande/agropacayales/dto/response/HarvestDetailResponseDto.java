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
public class HarvestDetailResponseDto {

    @JsonProperty("idHarvestDetail")
    private Integer harvestDetailId;

    @JsonProperty("idCultivo")
    private Integer cropId;

    @JsonProperty("kilosOptimos")
    private BigDecimal optimalKilos;

    @JsonProperty("kilosMerma")
    private BigDecimal shrinkageKilos;

    @JsonProperty("totalKilos")
    private BigDecimal totalKilos;
}
