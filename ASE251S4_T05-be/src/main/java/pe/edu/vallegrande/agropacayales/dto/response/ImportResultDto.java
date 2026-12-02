package pe.edu.vallegrande.agropacayales.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

public record ImportResultDto(
        @JsonProperty("totalFilas") int totalRows,
        @JsonProperty("importados") int importedCount,
        @JsonProperty("fallidos") int failedCount,
        @JsonProperty("errores") List<String> errors
) {}
