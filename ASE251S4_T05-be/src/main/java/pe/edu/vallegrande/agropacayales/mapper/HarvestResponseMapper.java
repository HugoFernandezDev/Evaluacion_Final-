package pe.edu.vallegrande.agropacayales.mapper;

import pe.edu.vallegrande.agropacayales.dto.request.HarvestDetailRequestDto;
import pe.edu.vallegrande.agropacayales.dto.response.HarvestDetailResponseDto;
import pe.edu.vallegrande.agropacayales.dto.response.HarvestResponseDto;
import pe.edu.vallegrande.agropacayales.model.Harvest;
import pe.edu.vallegrande.agropacayales.model.HarvestPlantingCycle;

import java.util.List;

public final class HarvestResponseMapper {

    private HarvestResponseMapper() {
    }

    public static HarvestDetailResponseDto toDetailDto(HarvestPlantingCycle detail) {
        return HarvestDetailResponseDto.builder()
                .harvestDetailId(detail.getHarvestDetailId())
                .cropId(detail.getCropId())
                .optimalKilos(detail.getOptimalKilos())
                .shrinkageKilos(detail.getShrinkageKilos())
                .totalKilos(detail.getOptimalKilos().add(detail.getShrinkageKilos()))
                .build();
    }

    public static HarvestResponseDto toResponseDto(Harvest harvest, List<HarvestPlantingCycle> details) {
        return HarvestResponseDto.builder()
                .harvestId(harvest.getHarvestId())
                .responsible(harvest.getResponsible())
                .harvestDate(harvest.getHarvestDate())
                .status(harvest.getStatus())
                .createdAt(harvest.getCreatedAt())
                .updatedAt(harvest.getUpdatedAt())
                .details(details.stream().map(HarvestResponseMapper::toDetailDto).toList())
                .build();
    }

    public static List<HarvestPlantingCycle> toDetailEntities(Integer harvestId, List<HarvestDetailRequestDto> requests) {
        return requests.stream()
                .map(detailRequest -> HarvestPlantingCycle.builder()
                        .harvestId(harvestId)
                        .cropId(detailRequest.getCropId())
                        .optimalKilos(detailRequest.getOptimalKilos())
                        .shrinkageKilos(detailRequest.getShrinkageKilos())
                        .build())
                .toList();
    }
}
