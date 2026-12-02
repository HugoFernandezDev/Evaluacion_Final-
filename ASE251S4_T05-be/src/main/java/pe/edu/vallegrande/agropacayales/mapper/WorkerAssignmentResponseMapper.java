package pe.edu.vallegrande.agropacayales.mapper;

import pe.edu.vallegrande.agropacayales.dto.response.WorkerAssignmentDetailResponseDto;
import pe.edu.vallegrande.agropacayales.dto.response.WorkerAssignmentResponseDto;
import pe.edu.vallegrande.agropacayales.model.User;
import pe.edu.vallegrande.agropacayales.model.WorkerAssignment;
import pe.edu.vallegrande.agropacayales.model.WorkerAssignmentDetail;

import java.util.List;
import java.util.Map;

public final class WorkerAssignmentResponseMapper {

    public static final String GENERAL_CROP_NAME = "Cultivo General";
    private static final String UNKNOWN_USER_PREFIX = "Usuario #";
    private static final String UNKNOWN_ACTIVITY_PREFIX = "Actividad #";
    private static final String UNKNOWN_CROP_PREFIX = "Cultivo #";
    private static final String NAME_SEPARATOR = " ";

    private WorkerAssignmentResponseMapper() {
    }

    public static String fullName(User user) {
        return user.getFirstName() + NAME_SEPARATOR + user.getLastName();
    }

    public static String fallbackUserName(String userId) {
        return UNKNOWN_USER_PREFIX + userId;
    }

    public static String fallbackActivityType(Long activityId) {
        return UNKNOWN_ACTIVITY_PREFIX + activityId;
    }

    public static String fallbackCropName(Long cropId) {
        return UNKNOWN_CROP_PREFIX + cropId;
    }

    public static WorkerAssignmentDetailResponseDto toDetailDto(WorkerAssignmentDetail detail, String userFullName) {
        return WorkerAssignmentDetailResponseDto.builder()
                .workerAssignmentDetailId(detail.getWorkerAssignmentDetailId())
                .userId(detail.getUserId())
                .userFullName(userFullName)
                .laborCost(detail.getLaborCost())
                .build();
    }

    public static List<WorkerAssignmentDetailResponseDto> toDetailDtos(
            List<WorkerAssignmentDetail> details, Map<String, String> userNames) {
        return details.stream()
                .map(detail -> toDetailDto(detail, userNames.getOrDefault(
                        detail.getUserId(), fallbackUserName(detail.getUserId()))))
                .toList();
    }

    public static WorkerAssignmentResponseDto toResponseDto(
            WorkerAssignment header, AssignmentLabels labels, List<WorkerAssignmentDetailResponseDto> details) {
        return WorkerAssignmentResponseDto.builder()
                .workerAssignmentId(header.getWorkerAssignmentId())
                .activityId(header.getActivityId())
                .activityType(labels.activityType())
                .cropName(labels.cropName())
                .assignmentDate(header.getAssignmentDate())
                .workedHours(header.getWorkedHours())
                .totalLaborCost(header.getTotalLaborCost())
                .observation(header.getObservation())
                .status(header.getStatus())
                .createdAt(header.getCreatedAt())
                .updatedAt(header.getUpdatedAt())
                .details(details)
                .build();
    }

    public record AssignmentLabels(String activityType, String cropName) {
    }
}
