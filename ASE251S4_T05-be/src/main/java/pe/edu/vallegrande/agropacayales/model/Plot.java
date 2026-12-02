package pe.edu.vallegrande.agropacayales.model;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;
import org.springframework.data.mongodb.core.mapping.FieldType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Document(collection = "plots")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class Plot implements LogicalDeletable {

    @Id
    private String id;

    @NotBlank(message = "El nombre de la parcela es obligatorio.")
    @Size(max = FieldLengths.NAME, message = "El nombre no puede superar los {max} caracteres.")
    @Field("nombre")
    @JsonProperty("nombre")
    private String name;

    @Size(max = FieldLengths.LOCATION, message = "La ubicación no puede superar los {max} caracteres.")
    @Field("ubicacion")
    @JsonProperty("ubicacion")
    private String location;

    @Field(value = "area_hectareas", targetType = FieldType.DECIMAL128)
    @JsonProperty("areaHectareas")
    private BigDecimal areaHectares;

    @Size(max = FieldLengths.SOIL_TYPE, message = "El tipo de suelo no puede superar los {max} caracteres.")
    @Field("tipo_suelo")
    @JsonProperty("tipoSuelo")
    private String soilType;

    @Size(max = FieldLengths.NAME, message = "El responsable no puede superar los {max} caracteres.")
    @Field("responsable")
    @JsonProperty("responsable")
    private String responsible;

    @Size(max = FieldLengths.LABEL, message = "El estado de riego no puede superar los {max} caracteres.")
    @Field("estado_riego")
    @JsonProperty("estadoRiego")
    private String irrigationStatus;

    @JsonFormat(pattern = "yyyy-MM-dd")
    @Field("fecha_ultima_siembra")
    @JsonProperty("fechaUltimaSiembra")
    private LocalDate lastPlantingDate;

    @Size(max = FieldLengths.NAME, message = "La producción estimada no puede superar los {max} caracteres.")
    @Field("produccion_estimada")
    @JsonProperty("produccionEstimada")
    private String estimatedProduction;

    @Size(max = FieldLengths.NAME, message = "El cultivo actual no puede superar los {max} caracteres.")
    @Field("cultivo_actual")
    @JsonProperty("cultivoActual")
    private String currentCrop;

    @Field("observaciones")
    @JsonProperty("observaciones")
    private String observations;

    // Required by the $jsonSchema validator of the plots collection.
    @Field("hectareas")
    @JsonProperty("hectareas")
    private Double hectares;

    @Field("condiciones_edaficas")
    @JsonProperty("condicionesEdaficas")
    private EdaphicConditions edaphicConditions;

    @Field("sistema_riego")
    @JsonProperty("sistemaRiego")
    private IrrigationSystem irrigationSystem;

    @Builder.Default
    @Field("en_uso")
    @JsonProperty("enUso")
    private Boolean inUse = false;

    @Builder.Default
    @Field("estado")
    @JsonProperty("estado")
    private Boolean status = true;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    @Field("created_at")
    private LocalDateTime createdAt;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    @Field("updated_at")
    private LocalDateTime updatedAt;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    @Field("deleted_at")
    private LocalDateTime deletedAt;

    @JsonFormat(pattern = "dd/MM/yyyy HH:mm:ss", timezone = "America/Lima")
    @Field("restored_at")
    private LocalDateTime restoredAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class EdaphicConditions {
        @Field("textura")
        @JsonProperty("textura")
        private String texture;

        @Field("ph_promedio")
        @JsonProperty("phPromedio")
        private Double averagePh;

        @Field("materia_organica_pct")
        @JsonProperty("materiaOrganicaPct")
        private Double organicMatterPercentage;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class IrrigationSystem {
        @Field("tipo")
        @JsonProperty("tipo")
        private String irrigationType;

        @Field("caudal_lph")
        @JsonProperty("caudalLph")
        private Double flowRateLph;

        @Field("sector_valvula")
        @JsonProperty("sectorValvula")
        private String valveSector;
    }

    @JsonProperty("idParcela")
    public String getPlotId() {
        return this.id;
    }
}
