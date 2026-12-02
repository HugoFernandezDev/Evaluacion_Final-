package pe.edu.vallegrande.agropacayales.repository.mongo;

import pe.edu.vallegrande.agropacayales.model.User;
import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Repository
public interface UserRepository extends ReactiveMongoRepository<User, String>, StatusFilteredRepository<User> {

    Flux<User> findByStatus(Boolean status);

    Mono<User> findByEmailIgnoreCase(String email);

    Mono<Boolean> existsByEmailIgnoreCase(String email);

    Mono<Boolean> existsByEmailIgnoreCaseAndIdNot(String email, String id);
}
