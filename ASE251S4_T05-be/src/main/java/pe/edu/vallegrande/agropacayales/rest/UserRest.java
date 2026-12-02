package pe.edu.vallegrande.agropacayales.rest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pe.edu.vallegrande.agropacayales.model.User;
import pe.edu.vallegrande.agropacayales.service.UserService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/usuarios")
@Tag(name = "User-Rest", description = "Operaciones reactivas de gestión de usuarios (WebFlux + MongoDB). Importación CSV y Excel. Formato posicional (7 columnas): nombre,apellido,correo,password,rol,fechaNacimiento,fechaContratacion. Las filas con menos de 7 columnas se reportan en errores sin detener las demás.")
public class UserRest extends ImportExportRest {

    private static final String EXPORT_FILE_NAME = "usuarios";

    private final UserService userService;

    public UserRest(UserService userService) {
        super(userService, EXPORT_FILE_NAME);
        this.userService = userService;
    }

    @GetMapping
    @Operation(summary = "Listar todos los usuarios", description = "Obtiene un flujo reactivo con todos los usuarios registrados")
    public Flux<User> findAll() {
        return userService.findAll();
    }

    @GetMapping("/estado/{estado}")
    @Operation(summary = "Listar usuarios por estado", description = "Filtra usuarios activos o inactivos retornando un Flux")
    public Flux<User> findByStatus(@PathVariable("estado") Boolean status) {
        return userService.findByStatus(status);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Buscar usuario por ID", description = "Obtiene un usuario específico por su ID único")
    @ApiResponse(responseCode = "200", description = "Usuario encontrado")
    @ApiResponse(responseCode = "404", description = "Usuario no encontrado")
    public Mono<ResponseEntity<User>> findById(@PathVariable String id) {
        return userService.findById(id)
                .map(ResponseEntity::ok)
                .defaultIfEmpty(ResponseEntity.notFound().build());
    }

    @PostMapping
    @Operation(summary = "Registrar usuario", description = "Crea un nuevo usuario en la base de datos reactiva")
    @ApiResponse(responseCode = "201", description = "Usuario creado exitosamente")
    @ApiResponse(responseCode = "400", description = "Datos de entrada inválidos o correo duplicado")
    public Mono<ResponseEntity<User>> create(@Valid @RequestBody User user) {
        return userService.create(user)
                .map(createdUser -> ResponseEntity.status(HttpStatus.CREATED).body(createdUser));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Actualizar usuario", description = "Modifica los datos de un usuario existente")
    @ApiResponse(responseCode = "200", description = "Usuario actualizado exitosamente")
    @ApiResponse(responseCode = "400", description = "Datos inválidos o conflicto de correo")
    @ApiResponse(responseCode = "404", description = "Usuario no encontrado")
    public Mono<ResponseEntity<User>> update(@PathVariable String id, @Valid @RequestBody User user) {
        return userService.update(id, user)
                .map(ResponseEntity::ok);
    }

    @PatchMapping("/{id}/eliminar")
    @Operation(summary = "Eliminar usuario (Lógico)", description = "Desactiva al usuario cambiando su estado a false")
    @ApiResponse(responseCode = "200", description = "Usuario desactivado lógicamente")
    @ApiResponse(responseCode = "404", description = "Usuario no encontrado")
    public Mono<ResponseEntity<User>> delete(@PathVariable String id) {
        return userService.delete(id)
                .map(ResponseEntity::ok);
    }

    @PatchMapping("/{id}/restaurar")
    @Operation(summary = "Restaurar usuario (Lógico)", description = "Activa nuevamente al usuario cambiando su estado a true")
    @ApiResponse(responseCode = "200", description = "Usuario restaurado lógicamente")
    @ApiResponse(responseCode = "404", description = "Usuario no encontrado")
    public Mono<ResponseEntity<User>> restore(@PathVariable String id) {
        return userService.restore(id)
                .map(ResponseEntity::ok);
    }
}
