# Rutas — Hugo Fernández

Base: la URL de `SwaggerBackend1` **sin** `/swagger-ui.html` (ejemplo `http://IP:30001`).

**Swagger:** abre la ruta → *Try it out* → pega el JSON → *Execute*. **Postman:** importa `postman.json` y cambia la variable `base`; guarda el `id` solo.

## Insumos → MongoDB `supplies`

| # | Método y ruta | JSON | Qué demuestra | Respuesta |
|---|---|---|---|---|
| 1 | `POST /api/insumos` | [01-crear.json](1-maestro-insumos/01-crear.json) | Crear. Copia el `id` de la respuesta | 201 |
| 2 | `GET /api/insumos/{id}` | — | Ver lo creado | 200 |
| 3 | `GET /api/insumos` | — | Listar todos | 200 |
| 4 | `PUT /api/insumos/{id}` | [02-editar.json](1-maestro-insumos/02-editar.json) | Editar | 200 |
| 5 | `PATCH /api/insumos/{id}/eliminar` | — | Eliminar (lógico: `estado=false`) | 200 |
| 6 | `GET /api/insumos/estado/false` | — | Listar inactivos | 200 |
| 7 | `PATCH /api/insumos/{id}/restaurar` | — | Restaurar | 200 |
| 8 | `POST /api/insumos` | [03-error-validacion.json](1-maestro-insumos/03-error-validacion.json) | Precio negativo | 400 |
| 9 | `POST /api/insumos` | [04-error-duplicado.json](1-maestro-insumos/04-error-duplicado.json) | Repetido: lo rechaza | 400 |

## Actividades de cultivo → SQL Server `actividad_cultivo` + `detalle_actividad`

| # | Método y ruta | JSON | Qué demuestra | Respuesta |
|---|---|---|---|---|
| 1 | `POST /api/actividades-cultivos` | [01-registrar-cabecera-detalle.json](2-transaccional-actividades/01-registrar-cabecera-detalle.json) | Cabecera + detalle. Nombre y precio del insumo salen de MongoDB. Copia el id | 201 |
| 2 | `GET /api/actividades-cultivos/{id}` | — | Ver con detalles | 200 |
| 3 | `GET /api/actividades-cultivos` | — | Listar con detalles | 200 |
| 4 | `PUT /api/actividades-cultivos/{id}` | [02-editar.json](2-transaccional-actividades/02-editar.json) | Editar | 200 |
| 5 | `PATCH /api/actividades-cultivos/{id}/eliminar` | — | Eliminar (lógico) | 200 |
| 6 | `PATCH /api/actividades-cultivos/{id}/restaurar` | — | Restaurar | 200 |
| 7 | `PATCH /api/actividades-cultivos/{id}/finalizar` | — | Finalizar: descuenta el stock en MongoDB | 200 |
| 8 | `POST /api/actividades-cultivos` | [03-error-insumo-no-existe.json](2-transaccional-actividades/03-error-insumo-no-existe.json) | Políglota: insumo que no existe en MongoDB | 400 |
| 9 | `POST /api/actividades-cultivos` | [04-error-stock.json](2-transaccional-actividades/04-error-stock.json) | Stock insuficiente | 400 |

## Importar y exportar

| Método y ruta | Archivo |
|---|---|
| `POST /api/insumos/importar/csv` | `csv-y-excel-importacion/Hugo-Insumos/insumos_importacion.csv` |
| `POST /api/insumos/importar/excel` | `csv-y-excel-importacion/Hugo-Insumos/insumos_importacion.xlsx` |
| `GET /api/insumos/exportar/excel?estado=todos` | — |
| `GET /api/insumos/exportar/pdf?estado=todos` | — |

**Ojo:** *finalizar* descuenta stock real. `02-editar` deja el stock en 0 para poder eliminar el insumo.
