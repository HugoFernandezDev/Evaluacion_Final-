package pe.edu.vallegrande.agropacayales.mapper;

import pe.edu.vallegrande.agropacayales.dto.response.ActivityDetailResponseDto;
import pe.edu.vallegrande.agropacayales.dto.response.CropActivityResponseDto;
import pe.edu.vallegrande.agropacayales.model.ActivityDetail;
import pe.edu.vallegrande.agropacayales.model.CropActivity;

import java.util.List;
import java.util.Map;

public final class CropActivityResponseMapper {

    private static final String UNKNOWN_CROP_PREFIX = "Cultivo #";
    private static final String UNKNOWN_SUPPLY_PREFIX = "Insumo desconocido (";
    private static final String UNKNOWN_SUPPLY_SUFFIX = ")";

    private CropActivityResponseMapper() {
    }

    public static String fallbackCropName(Long cropId) {
        return UNKNOWN_CROP_PREFIX + cropId;
    }

    public static String fallbackSupplyName(String supplyId) {
        return UNKNOWN_SUPPLY_PREFIX + supplyId + UNKNOWN_SUPPLY_SUFFIX;
    }

    public static ActivityDetailResponseDto toDetailDto(ActivityDetail detail, String supplyName) {
        return ActivityDetailResponseDto.builder()
                .detailId(detail.getDetailId())
                .supplyId(detail.getSupplyId())
                .supplyName(supplyName)
                .quantity(detail.getQuantity())
                .unitPrice(detail.getUnitPrice())
                .subtotal(detail.getSubtotal())
                .build();
    }

    public static List<ActivityDetailResponseDto> toDetailDtos(
            List<ActivityDetail> details, Map<String, String> supplyNames) {
        return details.stream()
                .map(detail -> toDetailDto(detail, supplyNames.getOrDefault(
                        detail.getSupplyId(), fallbackSupplyName(detail.getSupplyId()))))
                .toList();
    }

    public static CropActivityResponseDto toResponseDto(
            CropActivity activity, String cropName, List<ActivityDetailResponseDto> details) {
        return CropActivityResponseDto.builder()
                .activityId(activity.getActivityId())
                .cropId(activity.getCropId())
                .cropName(cropName)
                .activityType(activity.getActivityType())
                .description(activity.getDescription())
                .activityDate(activity.getActivityDate())
                .totalCost(activity.getTotalCost())
                .status(activity.getStatus())
                .completed(activity.getCompleted())
                .createdAt(activity.getCreatedAt())
                .updatedAt(activity.getUpdatedAt())
                .details(details)
                .build();
    }
}
