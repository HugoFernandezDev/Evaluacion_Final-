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

@Table("asignacion_detalle")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class WorkerAssignmentDetail {

    @Id
    @Column("id_asignacion_detalle")
    @JsonProperty("idAsignacionDetalle")
    private Long workerAssignmentDetailId;

    @Column("id_asignacion_cabecera")
    @JsonProperty("idAsignacionCabecera")
    private Long workerAssignmentId;

    @Column("id_usuario")
    @JsonProperty("idUsuario")
    private String userId;

    @Column("costo_mano_obra")
    @JsonProperty("costoManoObra")
    private BigDecimal laborCost;
}
