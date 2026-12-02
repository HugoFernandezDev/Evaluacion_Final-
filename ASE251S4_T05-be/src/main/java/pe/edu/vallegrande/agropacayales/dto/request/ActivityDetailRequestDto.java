package pe.edu.vallegrande.agropacayales.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ActivityDetailRequestDto {

    private static final int MIN_QUANTITY = 1;

    @NotBlank(message = "El ID del insumo es obligatorio.")
    @JsonProperty("idInsumo")
    private String supplyId;

    @NotNull(message = "La cantidad es obligatoria.")
    @Min(value = MIN_QUANTITY, message = "La cantidad debe ser al menos {value}.")
    @JsonProperty("cantidad")
    private Integer quantity;
}
