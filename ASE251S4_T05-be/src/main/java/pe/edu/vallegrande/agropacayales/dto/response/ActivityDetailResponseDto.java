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
public class ActivityDetailResponseDto {

    @JsonProperty("idDetalle")
    private Long detailId;

    @JsonProperty("idInsumo")
    private String supplyId;

    @JsonProperty("nombreInsumo")
    private String supplyName;

    @JsonProperty("cantidad")
    private Integer quantity;

    @JsonProperty("precioUnitario")
    private BigDecimal unitPrice;

    @JsonProperty("subtotal")
    private BigDecimal subtotal;
}
