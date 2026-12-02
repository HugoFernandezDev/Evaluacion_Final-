# Rutas — Axel Huapaya

Base: la URL de `SwaggerBackend1` **sin** `/swagger-ui.html` (ejemplo `http://IP:30001`).

**Swagger:** abre la ruta → *Try it out* → pega el JSON → *Execute*. **Postman:** importa `postman.json` y cambia la variable `base`; guarda el `id` solo.

## Usuarios → MongoDB `users`

| # | Método y ruta | JSON | Qué demuestra | Respuesta |
|---|---|---|---|---|
| 1 | `POST /api/usuarios` | [01-crear.json](1-maestro-usuarios/01-crear.json) | Crear. Copia el `id` de la respuesta | 201 |
| 2 | `GET /api/usuarios/{id}` | — | Ver lo creado | 200 |
| 3 | `GET /api/usuarios` | — | Listar todos | 200 |
| 4 | `PUT /api/usuarios/{id}` | [02-editar.json](1-maestro-usuarios/02-editar.json) | Editar | 200 |
| 5 | `PATCH /api/usuarios/{id}/eliminar` | — | Eliminar (lógico: `estado=false`) | 200 |
| 6 | `GET /api/usuarios/estado/false` | — | Listar inactivos | 200 |
| 7 | `PATCH /api/usuarios/{id}/restaurar` | — | Restaurar | 200 |
| 8 | `POST /api/usuarios` | [03-error-validacion.json](1-maestro-usuarios/03-error-validacion.json) | Correo con formato inválido | 400 |
| 9 | `POST /api/usuarios` | [04-error-duplicado.json](1-maestro-usuarios/04-error-duplicado.json) | Repetido: lo rechaza | 400 |

## Asignaciones de trabajadores → SQL Server (asignación + detalle)

| # | Método y ruta | JSON | Qué demuestra | Respuesta |
|---|---|---|---|---|
| 1 | `POST /api/asignaciones-trabajadores` | [01-registrar-cabecera-detalle.json](2-transaccional-asignaciones/01-registrar-cabecera-detalle.json) | Cabecera + detalle. `idUsuario` viene de MongoDB. Copia el id | 201 |
| 2 | `GET /api/asignaciones-trabajadores/{id}` | — | Ver con detalles | 200 |
| 3 | `GET /api/asignaciones-trabajadores` | — | Listar con detalles | 200 |
| 4 | `PUT /api/asignaciones-trabajadores/{id}` | [02-editar.json](2-transaccional-asignaciones/02-editar.json) | Editar | 200 |
| 5 | `PATCH /api/asignaciones-trabajadores/{id}/eliminar` | — | Eliminar (lógico) | 200 |
| 6 | `PATCH /api/asignaciones-trabajadores/{id}/restaurar` | — | Restaurar | 200 |
| 7 | `POST /api/asignaciones-trabajadores` | [03-error-usuario-no-existe.json](2-transaccional-asignaciones/03-error-usuario-no-existe.json) | Políglota: usuario que no existe en MongoDB | 400 |
| 8 | `POST /api/asignaciones-trabajadores` | [04-error-horas.json](2-transaccional-asignaciones/04-error-horas.json) | Horas en 0 | 400 |

## Importar y exportar

| Método y ruta | Archivo |
|---|---|
| `POST /api/usuarios/importar/csv` | `csv-y-excel-importacion/Axel-Usuarios/usuarios_importacion.csv` |
| `POST /api/usuarios/importar/excel` | `csv-y-excel-importacion/Axel-Usuarios/usuarios_importacion.xlsx` |
| `GET /api/usuarios/exportar/excel?estado=todos` | — |
| `GET /api/usuarios/exportar/pdf?estado=todos` | — |
