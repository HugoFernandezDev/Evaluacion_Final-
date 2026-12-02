package pe.edu.vallegrande.agropacayales.model;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;
import org.springframework.data.mongodb.core.mapping.FieldType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Document(collection = "supplies")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class Supply implements LogicalDeletable {

    @Id
    private String id;

    @NotBlank(message = "El nombre del insumo no puede estar vacío.")
    @Size(max = FieldLengths.NAME, message = "El nombre del insumo no puede superar los {max} caracteres.")
    @Field("nombre")
    @JsonProperty("nombre")
    private String name;

    @Size(max = FieldLengths.DESCRIPTION, message = "La descripción no puede superar los {max} caracteres.")
    @Field("descripcion")
    @JsonProperty("descripcion")
    private String description;

    @NotNull(message = "El precio es obligatorio.")
    @Positive(message = "El precio del insumo debe ser un número positivo mayor que cero.")
    @Field(value = "precio", targetType = FieldType.DECIMAL128)
    @JsonProperty("precio")
    private BigDecimal price;

    @NotNull(message = "El stock es obligatorio.")
    @PositiveOrZero(message = "El stock disponible no puede ser un número negativo.")
    @Field("stock")
    @JsonProperty("stock")
    private Integer stock;

    @NotBlank(message = "La unidad de medida es obligatoria.")
    @Size(max = FieldLengths.CODE, message = "La unidad de medida no puede superar los {max} caracteres.")
    @Field("unidad_medida")
    @JsonProperty("unidadMedida")
    private String measurementUnit;

    @NotBlank(message = "El tipo de insumo es obligatorio.")
    @Size(max = FieldLengths.LABEL, message = "El tipo de insumo no puede superar los {max} caracteres.")
    @Field("tipo_insumo")
    @JsonProperty("tipoInsumo")
    private String supplyType;

    @Size(max = FieldLengths.NAME, message = "El proveedor no puede superar los {max} caracteres.")
    @Field("proveedor")
    @JsonProperty("proveedor")
    private String supplier;

    @Size(max = FieldLengths.NAME, message = "La presentación no puede superar los {max} caracteres.")
    @Field("presentacion")
    @JsonProperty("presentacion")
    private String presentation;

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

    @JsonProperty("idInsumo")
    public String getSupplyId() {
        return this.id;
    }
}
