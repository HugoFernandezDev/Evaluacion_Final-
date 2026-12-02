package pe.edu.vallegrande.agropacayales.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HarvestDetailRequestDto {

    @NotNull(message = "El ID del cultivo es obligatorio.")
    @JsonProperty("idCultivo")
    private Integer cropId;

    @NotNull(message = "Los kilos óptimos no pueden ser nulos.")
    @PositiveOrZero(message = "Los kilos óptimos deben ser mayor o igual a cero.")
    @JsonProperty("kilosOptimos")
    private BigDecimal optimalKilos;

    @NotNull(message = "Los kilos de merma no pueden ser nulos.")
    @PositiveOrZero(message = "Los kilos de merma deben ser mayor o igual a cero.")
    @JsonProperty("kilosMerma")
    private BigDecimal shrinkageKilos;
}
