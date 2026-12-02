package pe.edu.vallegrande.agropacayales.service.impl;

import org.springframework.stereotype.Service;
import pe.edu.vallegrande.agropacayales.exception.BusinessValidationException;
import pe.edu.vallegrande.agropacayales.model.User;
import pe.edu.vallegrande.agropacayales.repository.mongo.UserRepository;
import pe.edu.vallegrande.agropacayales.service.UserService;
import pe.edu.vallegrande.agropacayales.util.EntityIdentifierGenerator;
import pe.edu.vallegrande.agropacayales.util.LogicalStatusTransitions;
import pe.edu.vallegrande.agropacayales.util.ReactiveGuards;
import pe.edu.vallegrande.agropacayales.util.EntityImportMapper;
import pe.edu.vallegrande.agropacayales.util.EntityReportExporter;
import pe.edu.vallegrande.agropacayales.util.Timestamps;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.Locale;
import java.util.Map;

@Service
public class UserServiceImpl extends ImportExportServiceSupport<User> implements UserService {

    private static final String DUPLICATE_EMAIL_TEMPLATE = "Ya existe un usuario registrado con el correo '%s'.";
    private static final String DUPLICATE_OTHER_EMAIL_TEMPLATE = "Ya existe otro usuario registrado con el correo '%s'.";
    private static final String USER_ID_PREFIX = "USR-";
    private static final String ID_SEGMENT_SEPARATOR = "-";
    private static final String DEFAULT_ROLE_CODE = "OPE";
    private static final Map<String, String> ROLE_CODE_BY_KEYWORD = Map.of(
            "ADMIN", "ADM", "SUPERVISOR", "SUP", "TECNICO", "TEC", "AGRONOMO", "AGR");
    private static final String NOT_FOUND_MESSAGE = "Usuario no encontrado con ID: ";
    private static final String EMAIL_REQUIRED_MESSAGE = "El correo del usuario es obligatorio.";

    private final UserRepository userRepository;

    public UserServiceImpl(UserRepository userRepository,
                           EntityImportMapper<User> userImportMapper,
                           EntityReportExporter<User> userReportExporter) {
        super(userRepository, userImportMapper, userReportExporter);
        this.userRepository = userRepository;
    }

    @Override
    public Flux<User> findAll() {
        return userRepository.findAll();
    }

    @Override
    public Flux<User> findByStatus(Boolean status) {
        return userRepository.findByStatus(status);
    }

    @Override
    public Mono<User> findById(String id) {
        return userRepository.findById(id);
    }

    @Override
    public Mono<User> create(User user) {
        if (ReactiveGuards.isBlank(user.getEmail())) {
            return Mono.error(new BusinessValidationException(EMAIL_REQUIRED_MESSAGE));
        }
        String trimmedEmail = user.getEmail().trim();
        user.setEmail(trimmedEmail);
        return ReactiveGuards.rejectIfDuplicate(
                userRepository.existsByEmailIgnoreCase(trimmedEmail),
                String.format(DUPLICATE_EMAIL_TEMPLATE, trimmedEmail),
                () -> {
                    initializeNewUser(user);
                    return userRepository.save(user);
                });
    }

    private void initializeNewUser(User user) {
        if (ReactiveGuards.isBlank(user.getId())) {
            user.setId(USER_ID_PREFIX + resolveRoleCode(user.getRole())
                    + ID_SEGMENT_SEPARATOR + EntityIdentifierGenerator.generateRandomCode());
        }
        user.setStatus(true);
        user.setCreatedAt(Timestamps.now());
        user.setUpdatedAt(null);
        user.setDeletedAt(null);
        user.setRestoredAt(null);
    }

    @Override
    public Mono<User> update(String id, User userData) {
        return findExisting(id)
                .flatMap(existingUser -> saveUpdatedUser(existingUser, userData, id));
    }

    // A missing email keeps the stored login identifier.
    private Mono<User> saveUpdatedUser(User existingUser, User userData, String id) {
        String trimmedEmail = userData.getEmail() != null ? userData.getEmail().trim() : existingUser.getEmail();
        return ReactiveGuards.rejectIfDuplicate(
                userRepository.existsByEmailIgnoreCaseAndIdNot(trimmedEmail, id),
                String.format(DUPLICATE_OTHER_EMAIL_TEMPLATE, trimmedEmail),
                () -> {
                    copyUserData(existingUser, userData, trimmedEmail);
                    return userRepository.save(existingUser);
                });
    }

    // Blank password means unchanged, avoiding forced resets.
    private void copyUserData(User existingUser, User userData, String trimmedEmail) {
        existingUser.setFirstName(userData.getFirstName());
        existingUser.setLastName(userData.getLastName());
        existingUser.setEmail(trimmedEmail);
        if (!ReactiveGuards.isBlank(userData.getPassword())) {
            existingUser.setPassword(userData.getPassword().trim());
        }
        existingUser.setRole(userData.getRole());
        existingUser.setBirthDate(userData.getBirthDate());
        existingUser.setHireDate(userData.getHireDate());
        existingUser.setUpdatedAt(Timestamps.now());
    }

    @Override
    public Mono<User> delete(String id) {
        return LogicalStatusTransitions.delete(findExisting(id), userRepository::save);
    }

    @Override
    public Mono<User> restore(String id) {
        return LogicalStatusTransitions.restore(findExisting(id), userRepository::save);
    }

    private String resolveRoleCode(String role) {
        if (role == null) {
            return DEFAULT_ROLE_CODE;
        }
        String normalizedRole = role.trim().toUpperCase(Locale.ROOT);
        return ROLE_CODE_BY_KEYWORD.entrySet().stream()
                .filter(entry -> normalizedRole.contains(entry.getKey()))
                .map(Map.Entry::getValue)
                .findFirst()
                .orElse(DEFAULT_ROLE_CODE);
    }

    private Mono<User> findExisting(String id) {
        return ReactiveGuards.requireFound(userRepository.findById(id), NOT_FOUND_MESSAGE + id);
    }
}
