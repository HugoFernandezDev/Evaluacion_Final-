package pe.edu.vallegrande.agropacayales.service;

import pe.edu.vallegrande.agropacayales.model.User;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface UserService extends ImportExportService {
    Flux<User> findAll();
    Flux<User> findByStatus(Boolean status);
    Mono<User> findById(String id);
    Mono<User> create(User user);
    Mono<User> update(String id, User user);
    Mono<User> delete(String id);
    Mono<User> restore(String id);
}
