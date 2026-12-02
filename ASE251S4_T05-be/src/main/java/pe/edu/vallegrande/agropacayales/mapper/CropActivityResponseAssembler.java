package pe.edu.vallegrande.agropacayales.mapper;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import pe.edu.vallegrande.agropacayales.dto.response.ActivityDetailResponseDto;
import pe.edu.vallegrande.agropacayales.dto.response.CropActivityResponseDto;
import pe.edu.vallegrande.agropacayales.model.ActivityDetail;
import pe.edu.vallegrande.agropacayales.model.Crop;
import pe.edu.vallegrande.agropacayales.model.CropActivity;
import pe.edu.vallegrande.agropacayales.model.Supply;
import pe.edu.vallegrande.agropacayales.repository.mongo.SupplyRepository;
import pe.edu.vallegrande.agropacayales.repository.r2dbc.ActivityDetailRepository;
import pe.edu.vallegrande.agropacayales.repository.r2dbc.CropRepository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class CropActivityResponseAssembler {

    private final CropRepository cropRepository;
    private final ActivityDetailRepository detailRepository;
    private final SupplyRepository supplyRepository;

    // Bulk lookups avoid one query per activity (N+1).
    public Flux<CropActivityResponseDto> toResponses(List<CropActivity> activities) {
        if (activities.isEmpty()) {
            return Flux.empty();
        }
        Mono<Map<Long, String>> cropNamesMono = cropRepository.findAll().collectMap(Crop::getCropId, Crop::getName);
        Mono<Map<Long, List<ActivityDetail>>> detailsMono = detailRepository.findAll()
                .collect(Collectors.groupingBy(ActivityDetail::getActivityId));
        Mono<Map<String, String>> supplyNamesMono = supplyRepository.findAll().collectMap(Supply::getId, Supply::getName);
        return Mono.zip(cropNamesMono, detailsMono, supplyNamesMono)
                .map(lookups -> new BatchLookups(lookups.getT1(), lookups.getT2(), lookups.getT3()))
                .flatMapMany(lookups -> Flux.fromIterable(activities)
                        .map(activity -> toBatchDto(activity, lookups)));
    }

    private CropActivityResponseDto toBatchDto(CropActivity activity, BatchLookups lookups) {
        String cropName = lookups.cropNames().getOrDefault(
                activity.getCropId(), CropActivityResponseMapper.fallbackCropName(activity.getCropId()));
        List<ActivityDetail> details = lookups.detailsByActivity()
                .getOrDefault(activity.getActivityId(), Collections.emptyList());
        return CropActivityResponseMapper.toResponseDto(
                activity, cropName, CropActivityResponseMapper.toDetailDtos(details, lookups.supplyNames()));
    }

    private record BatchLookups(Map<Long, String> cropNames,
                                Map<Long, List<ActivityDetail>> detailsByActivity,
                                Map<String, String> supplyNames) {
    }

    public Mono<CropActivityResponseDto> toResponse(CropActivity activity) {
        Mono<String> cropNameMono = cropRepository.findById(activity.getCropId())
                .map(Crop::getName)
                .defaultIfEmpty(CropActivityResponseMapper.fallbackCropName(activity.getCropId()));
        return Mono.zip(cropNameMono, loadDetailDtos(activity.getActivityId()))
                .map(tuple -> CropActivityResponseMapper.toResponseDto(activity, tuple.getT1(), tuple.getT2()));
    }

    private Mono<List<ActivityDetailResponseDto>> loadDetailDtos(Long activityId) {
        return detailRepository.findByActivityId(activityId).collectList()
                .flatMap(details -> supplyRepository.findAllById(details.stream().map(ActivityDetail::getSupplyId).distinct().toList())
                        .collectMap(Supply::getId, Supply::getName)
                        .map(names -> CropActivityResponseMapper.toDetailDtos(details, names)));
    }
}
