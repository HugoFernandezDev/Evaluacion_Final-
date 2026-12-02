package pe.edu.vallegrande.agropacayales.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import pe.edu.vallegrande.agropacayales.model.ActivityDetail;
import pe.edu.vallegrande.agropacayales.model.Supply;
import pe.edu.vallegrande.agropacayales.repository.mongo.SupplyRepository;
import pe.edu.vallegrande.agropacayales.util.ReactiveGuards;
import pe.edu.vallegrande.agropacayales.util.Timestamps;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Slf4j
@Component
@RequiredArgsConstructor
public class SupplyStockUpdater {

    private static final int MIN_STOCK_AFTER_DISCOUNT = 0;

    private final SupplyRepository supplyRepository;

    // Sequential so two lines of one supply cannot overwrite each other.
    public Mono<Void> discountConsumedSupplies(Flux<ActivityDetail> consumedDetails) {
        return consumedDetails.concatMap(this::discountSupplyStock).then();
    }

    private Mono<Supply> discountSupplyStock(ActivityDetail detail) {
        return supplyRepository.findById(detail.getSupplyId())
                .flatMap(supply -> supplyRepository.save(applyConsumption(supply, detail)));
    }

    // Clamped at zero: real usage may exceed recorded stock.
    private Supply applyConsumption(Supply supply, ActivityDetail detail) {
        int currentStock = ReactiveGuards.zeroIfNull(supply.getStock());
        int consumedQuantity = ReactiveGuards.zeroIfNull(detail.getQuantity());
        int updatedStock = Math.max(MIN_STOCK_AFTER_DISCOUNT, currentStock - consumedQuantity);
        supply.setStock(updatedStock);
        supply.setUpdatedAt(Timestamps.now());
        log.info("Descontando insumo {} ({}): stock previo={}, consumo={}, nuevo stock={}",
                supply.getId(), supply.getName(), currentStock, consumedQuantity, updatedStock);
        return supply;
    }
}
