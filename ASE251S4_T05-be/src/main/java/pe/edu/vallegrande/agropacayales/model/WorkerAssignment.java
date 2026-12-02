package pe.edu.vallegrande.agropacayales.model;

import com.fasterxml.jackson.annotation.JsonFormat;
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
import java.time.LocalDateTime;

@Table("asignacion_cabecera")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class WorkerAssignment {

    @Id
    @Column("id_asignacion_cabecera")
    @JsonProperty("idAsignacionCabecera")
    private Long workerAssignmentId;

    @Column("id_actividad")
    @JsonProperty("idActividad")
    private Long activityId;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    @Column("fecha_asignacion")
    @JsonProperty("fechaAsignacion")
    private LocalDateTime assignmentDate;

    @Column("horas_trabajadas")
    @JsonProperty("horasTrabajadas")
    private BigDecimal workedHours;

    @Column("costo_total_mano_obra")
    @JsonProperty("costoTotalManoObra")
    private BigDecimal totalLaborCost;

    @Column("observacion")
    @JsonProperty("observacion")
    private String observation;

    @Column("estado")
    @JsonProperty("estado")
    private Boolean status;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    @Column("created_at")
    private LocalDateTime createdAt;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    @Column("updated_at")
    private LocalDateTime updatedAt;
}
