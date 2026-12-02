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

@Table("harvest_planting_cycle")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class HarvestPlantingCycle {

    @Id
    @Column("id_harvest_detail")
    @JsonProperty("idHarvestDetail")
    private Integer harvestDetailId;

    @Column("id_harvest")
    @JsonProperty("idHarvest")
    private Integer harvestId;

    @Column("id_cultivo")
    @JsonProperty("idCultivo")
    private Integer cropId;

    @Column("kilos_optimos")
    @JsonProperty("kilosOptimos")
    private BigDecimal optimalKilos;

    @Column("kilos_merma")
    @JsonProperty("kilosMerma")
    private BigDecimal shrinkageKilos;
}
