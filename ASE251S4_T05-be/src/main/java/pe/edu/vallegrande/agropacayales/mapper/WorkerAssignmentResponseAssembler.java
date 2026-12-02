package pe.edu.vallegrande.agropacayales.mapper;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import pe.edu.vallegrande.agropacayales.dto.response.WorkerAssignmentDetailResponseDto;
import pe.edu.vallegrande.agropacayales.dto.response.WorkerAssignmentResponseDto;
import pe.edu.vallegrande.agropacayales.mapper.WorkerAssignmentResponseMapper.AssignmentLabels;
import pe.edu.vallegrande.agropacayales.model.Crop;
import pe.edu.vallegrande.agropacayales.model.CropActivity;
import pe.edu.vallegrande.agropacayales.model.User;
import pe.edu.vallegrande.agropacayales.model.WorkerAssignment;
import pe.edu.vallegrande.agropacayales.model.WorkerAssignmentDetail;
import pe.edu.vallegrande.agropacayales.repository.mongo.UserRepository;
import pe.edu.vallegrande.agropacayales.repository.r2dbc.CropActivityRepository;
import pe.edu.vallegrande.agropacayales.repository.r2dbc.CropRepository;
import pe.edu.vallegrande.agropacayales.repository.r2dbc.WorkerAssignmentDetailRepository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class WorkerAssignmentResponseAssembler {

    private final CropActivityRepository activityRepository;
    private final CropRepository cropRepository;
    private final WorkerAssignmentDetailRepository assignmentDetailRepository;
    private final UserRepository userRepository;

    // Bulk lookups avoid one query per assignment (N+1).
    public Flux<WorkerAssignmentResponseDto> toResponses(List<WorkerAssignment> headers) {
        if (headers.isEmpty()) {
            return Flux.empty();
        }
        Mono<Map<Long, CropActivity>> activitiesMono = activityRepository.findAll()
                .collectMap(CropActivity::getActivityId, Function.identity());
        Mono<Map<Long, String>> cropNamesMono = cropRepository.findAll().collectMap(Crop::getCropId, Crop::getName);
        Mono<Map<Long, List<WorkerAssignmentDetail>>> detailsMono = assignmentDetailRepository.findAll()
                .collect(Collectors.groupingBy(WorkerAssignmentDetail::getWorkerAssignmentId));
        Mono<Map<String, String>> userNamesMono = userRepository.findAll()
                .collectMap(User::getId, WorkerAssignmentResponseMapper::fullName);
        return Mono.zip(activitiesMono, cropNamesMono, detailsMono, userNamesMono)
                .map(lookups -> new BatchLookups(lookups.getT1(), lookups.getT2(), lookups.getT3(), lookups.getT4()))
                .flatMapMany(lookups -> Flux.fromIterable(headers)
                        .map(header -> toBatchDto(header, lookups)));
    }

    private WorkerAssignmentResponseDto toBatchDto(
            WorkerAssignment header, BatchLookups lookups) {
        CropActivity activity = lookups.activities().get(header.getActivityId());
        List<WorkerAssignmentDetail> details = lookups.detailsByAssignment()
                .getOrDefault(header.getWorkerAssignmentId(), Collections.emptyList());
        AssignmentLabels labels = activity == null
                ? new AssignmentLabels(WorkerAssignmentResponseMapper.fallbackActivityType(header.getActivityId()),
                        WorkerAssignmentResponseMapper.GENERAL_CROP_NAME)
                : new AssignmentLabels(activity.getActivityType(), resolveCropName(activity.getCropId(), lookups.cropNames()));
        return WorkerAssignmentResponseMapper.toResponseDto(
                header, labels, WorkerAssignmentResponseMapper.toDetailDtos(details, lookups.userNames()));
    }

    private record BatchLookups(Map<Long, CropActivity> activities, Map<Long, String> cropNames,
                                Map<Long, List<WorkerAssignmentDetail>> detailsByAssignment,
                                Map<String, String> userNames) {
    }

    private String resolveCropName(Long cropId, Map<Long, String> cropNames) {
        return cropId == null
                ? WorkerAssignmentResponseMapper.GENERAL_CROP_NAME
                : cropNames.getOrDefault(cropId, WorkerAssignmentResponseMapper.fallbackCropName(cropId));
    }

    public Mono<WorkerAssignmentResponseDto> toResponse(WorkerAssignment header) {
        Mono<AssignmentLabels> labelsMono = activityRepository.findById(header.getActivityId())
                .flatMap(activity -> loadCropName(activity.getCropId())
                        .map(cropName -> new AssignmentLabels(activity.getActivityType(), cropName)))
                .defaultIfEmpty(new AssignmentLabels(
                        WorkerAssignmentResponseMapper.fallbackActivityType(header.getActivityId()),
                        WorkerAssignmentResponseMapper.GENERAL_CROP_NAME));
        return Mono.zip(labelsMono, loadDetailDtos(header.getWorkerAssignmentId()))
                .map(tuple -> WorkerAssignmentResponseMapper.toResponseDto(header, tuple.getT1(), tuple.getT2()));
    }

    private Mono<String> loadCropName(Long cropId) {
        if (cropId == null) {
            return Mono.just(WorkerAssignmentResponseMapper.GENERAL_CROP_NAME);
        }
        return cropRepository.findById(cropId)
                .map(Crop::getName)
                .defaultIfEmpty(WorkerAssignmentResponseMapper.GENERAL_CROP_NAME);
    }

    private Mono<List<WorkerAssignmentDetailResponseDto>> loadDetailDtos(Long workerAssignmentId) {
        return assignmentDetailRepository.findByWorkerAssignmentId(workerAssignmentId).collectList()
                .flatMap(details -> userRepository.findAllById(details.stream().map(WorkerAssignmentDetail::getUserId).distinct().toList())
                        .collectMap(User::getId, WorkerAssignmentResponseMapper::fullName)
                        .map(names -> WorkerAssignmentResponseMapper.toDetailDtos(details, names)));
    }
}
