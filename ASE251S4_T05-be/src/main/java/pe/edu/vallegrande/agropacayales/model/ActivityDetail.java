package pe.edu.vallegrande.agropacayales.model;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;

import java.math.BigDecimal;

@Table("detalle_actividad")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ActivityDetail {

    @Id
    @Column("id_detalle")
    @JsonProperty("idDetalle")
    private Long detailId;

    @Column("id_actividad")
    @JsonProperty("idActividad")
    private Long activityId;

    @Column("id_insumo")
    @JsonProperty("idInsumo")
    private String supplyId;

    @Column("cantidad")
    @JsonProperty("cantidad")
    private Integer quantity;

    @Column("precio_unitario")
    @JsonProperty("precioUnitario")
    private BigDecimal unitPrice;

    @Column("subtotal")
    @JsonProperty("subtotal")
    private BigDecimal subtotal;
}
