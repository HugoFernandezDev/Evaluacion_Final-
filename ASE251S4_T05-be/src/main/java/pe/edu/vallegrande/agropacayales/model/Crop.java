package pe.edu.vallegrande.agropacayales.model;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.Transient;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Table("cultivos")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class Crop {

    @Id
    @Column("id_cultivo")
    @JsonProperty("idCultivo")
    private Long cropId;

    @Column("id_parcela")
    @JsonProperty("idParcela")
    private String plotId;

    @Transient
    @JsonProperty("parcela")
    private Plot plot;

    @Column("nombre")
    @JsonProperty("nombre")
    private String name;

    @Column("tipo_cultivo")
    @JsonProperty("tipoCultivo")
    private String cropType;

    @Column("frecuencia_riego_dias")
    @JsonProperty("frecuenciaRiegoDias")
    private Integer irrigationFrequencyDays;

    @Column("temperatura_ideal")
    @JsonProperty("temperaturaIdeal")
    private BigDecimal idealTemperature;

    @JsonFormat(pattern = "yyyy-MM-dd")
    @Column("fecha_siembra")
    @JsonProperty("fechaSiembra")
    private LocalDate plantingDate;

    @Column("requiere_sombra")
    @JsonProperty("requiereSombra")
    private Boolean requiresShade;

    @Column("observaciones")
    @JsonProperty("observaciones")
    private String observations;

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
