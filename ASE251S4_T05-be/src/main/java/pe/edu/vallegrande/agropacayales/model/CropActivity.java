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

@Table("actividad_cultivo")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class CropActivity implements LogicalDeletable {

    @Id
    @Column("id_actividad")
    @JsonProperty("idActividad")
    private Long activityId;

    @Column("id_cultivo")
    @JsonProperty("idCultivo")
    private Long cropId;

    @Column("tipo_actividad")
    @JsonProperty("tipoActividad")
    private String activityType;

    @Column("descripcion")
    @JsonProperty("descripcion")
    private String description;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    @Column("fecha_actividad")
    @JsonProperty("fechaActividad")
    private LocalDateTime activityDate;

    @Column("costo_total")
    @JsonProperty("costoTotal")
    private BigDecimal totalCost;

    @Column("estado")
    @JsonProperty("estado")
    private Boolean status;

    @Column("completado")
    @JsonProperty("completado")
    private Boolean completed;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    @Column("created_at")
    private LocalDateTime createdAt;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    @Column("updated_at")
    private LocalDateTime updatedAt;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    @Column("deleted_at")
    private LocalDateTime deletedAt;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    @Column("restored_at")
    private LocalDateTime restoredAt;
}
