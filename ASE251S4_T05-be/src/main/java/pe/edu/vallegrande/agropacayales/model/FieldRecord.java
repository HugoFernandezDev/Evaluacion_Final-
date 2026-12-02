package pe.edu.vallegrande.agropacayales.model;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import java.time.LocalDateTime;

@Document(collection = "field_records")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class FieldRecord implements LogicalDeletable {

    @Id
    private String id;

    @Field("codigo_ficha")
    @JsonProperty("codigoFicha")
    private String recordCode;

    @Field("id_cultivo")
    @JsonProperty("idCultivo")
    private Long cropId;

    @Field("nombre_cultivo")
    @JsonProperty("nombreCultivo")
    private String cropName;

    @Field("id_usuario")
    @JsonProperty("idUsuario")
    private String userId;

    @Field("nombre_usuario")
    @JsonProperty("nombreUsuario")
    private String userName;

    @Field("fecha_registro")
    @JsonProperty("fechaRegistro")
    private String registrationDate;

    @Field("etapa_fenologica")
    @JsonProperty("etapaFenologica")
    private String phenologicalStage;

    @Field("temperatura_amb")
    @JsonProperty("temperaturaAmb")
    private Double ambientTemperature;

    @Field("humedad_relativa")
    @JsonProperty("humedadRelativa")
    private Double relativeHumidity;

    @Field("condicion_clima")
    @JsonProperty("condicionClima")
    private String weatherCondition;

    @Field("estado_cultivo")
    @JsonProperty("estadoCultivo")
    private String cropCondition;

    @Builder.Default
    @Field("necesita_riego")
    @JsonProperty("necesitaRiego")
    private Boolean needsIrrigation = false;

    @Builder.Default
    @Field("necesita_fumigacion")
    @JsonProperty("necesitaFumigacion")
    private Boolean needsFumigation = false;

    @Field("diagnostico")
    @JsonProperty("diagnostico")
    private String diagnosis;

    @Field("accion_tomada")
    @JsonProperty("accionTomada")
    private String actionTaken;

    @Field("accion_pendiente")
    @JsonProperty("accionPendiente")
    private String pendingAction;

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

    @JsonProperty("idFicha")
    public String getRecordId() {
        return this.id;
    }

    public void setUserId(Object rawUserId) {
        this.userId = rawUserId != null ? rawUserId.toString() : null;
    }
}
