package pe.edu.vallegrande.agropacayales.mapper;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import pe.edu.vallegrande.agropacayales.model.FieldRecord;
import pe.edu.vallegrande.agropacayales.repository.mongo.UserRepository;
import pe.edu.vallegrande.agropacayales.repository.r2dbc.CropRepository;
import pe.edu.vallegrande.agropacayales.util.ReactiveGuards;
import reactor.core.publisher.Mono;

@Component
@RequiredArgsConstructor
public class FieldRecordReferenceEnricher {

    private static final String NAME_SEPARATOR = " ";

    private final CropRepository cropRepository;
    private final UserRepository userRepository;

    public Mono<Void> enrichReferences(FieldRecord fieldRecord) {
        return Mono.when(enrichCropNameIfMissing(fieldRecord), enrichUserNameIfMissing(fieldRecord));
    }

    public Mono<Void> enrichCropNameIfMissing(FieldRecord fieldRecord) {
        boolean needsCropName = fieldRecord.getCropId() != null && ReactiveGuards.isBlank(fieldRecord.getCropName());
        if (!needsCropName) {
            return Mono.empty();
        }
        return cropRepository.findById(fieldRecord.getCropId())
                .doOnNext(crop -> fieldRecord.setCropName(crop.getName()))
                .then();
    }

    private Mono<Void> enrichUserNameIfMissing(FieldRecord fieldRecord) {
        boolean needsUserName = fieldRecord.getUserId() != null && ReactiveGuards.isBlank(fieldRecord.getUserName());
        if (!needsUserName) {
            return Mono.empty();
        }
        return userRepository.findById(fieldRecord.getUserId())
                .doOnNext(user -> fieldRecord.setUserName(user.getFirstName() + NAME_SEPARATOR + user.getLastName()))
                .then();
    }
}
