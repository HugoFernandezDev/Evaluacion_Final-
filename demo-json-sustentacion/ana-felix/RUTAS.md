# Rutas — Ana Félix

Base: la URL de `SwaggerBackend1` **sin** `/swagger-ui.html` (ejemplo `http://IP:30001`).

**Swagger:** abre la ruta → *Try it out* → pega el JSON → *Execute*. **Postman:** importa `postman.json` y cambia la variable `base`; guarda el `id` solo.

## Parcelas → MongoDB `plots`

| # | Método y ruta | JSON | Qué demuestra | Respuesta |
|---|---|---|---|---|
| 1 | `POST /api/parcelas` | [01-crear.json](1-maestro-parcelas/01-crear.json) | Crear. Copia el `id` de la respuesta | 201 |
| 2 | `GET /api/parcelas/{id}` | — | Ver lo creado | 200 |
| 3 | `GET /api/parcelas` | — | Listar todos | 200 |
| 4 | `PUT /api/parcelas/{id}` | [02-editar.json](1-maestro-parcelas/02-editar.json) | Editar | 200 |
| 5 | `PATCH /api/parcelas/{id}/eliminar` | — | Eliminar (lógico: `estado=false`) | 200 |
| 6 | `GET /api/parcelas/estado/false` | — | Listar inactivos | 200 |
| 7 | `PATCH /api/parcelas/{id}/restaurar` | — | Restaurar | 200 |
| 8 | `POST /api/parcelas` | [03-error-validacion.json](1-maestro-parcelas/03-error-validacion.json) | Nombre vacío | 400 |
| 9 | `POST /api/parcelas` | [04-error-duplicado.json](1-maestro-parcelas/04-error-duplicado.json) | Repetido: lo rechaza | 400 |

## Cosechas → SQL Server `harvest` + `harvest_planting_cycle`

| # | Método y ruta | JSON | Qué demuestra | Respuesta |
|---|---|---|---|---|
| 1 | `POST /api/harvest` | [01-registrar-cabecera-detalle.json](2-transaccional-cosechas/01-registrar-cabecera-detalle.json) | Cabecera + 2 detalles en un solo request. Cierra los cultivos 49 y 50 y libera sus parcelas. Copia `idHarvest` | 201 |
| 2 | `GET /api/harvest/{id}` | — | Ver con detalles | 200 |
| 3 | `GET /api/harvest` | — | Listar cabeceras con detalles | 200 |
| 4 | `PUT /api/harvest/{id}` | [02-editar.json](2-transaccional-cosechas/02-editar.json) | Editar | 200 |
| 5 | `PUT /api/harvest/eliminar/{id}` | — | Eliminar (lógico) | 200 |
| 6 | `PUT /api/harvest/restaurar/{id}` | — | Restaurar | 200 |
| 7 | `POST /api/harvest` | [03-error-merma.json](2-transaccional-cosechas/03-error-merma.json) | Regla: merma mayor a 20% | 400 |
| 8 | `POST /api/harvest` | [04-error-sin-detalle.json](2-transaccional-cosechas/04-error-sin-detalle.json) | Sin detalle | 400 |
| 9 | `POST /api/harvest` | [05-error-ya-cosechado.json](2-transaccional-cosechas/05-error-ya-cosechado.json) | Los cultivos 49 y 50 ya fueron cosechados | 400 |
| 10 | `POST /api/harvest` | [06-otra-cosecha.json](2-transaccional-cosechas/06-otra-cosecha.json) | Repuesto: otra cosecha si ya usaste la 01 | 201 |

## Ciclo completo: parcela → cultivo → cosecha → MongoDB `plots` + SQL Server `cultivos` y `harvest`

| # | Método y ruta | JSON | Qué demuestra | Respuesta |
|---|---|---|---|---|
| 1 | `POST /api/cultivos` | [01-sembrar-cultivo.json](3-ciclo-parcela-cultivo-cosecha/01-sembrar-cultivo.json) | Siembra en tu parcela. **Cambia `idParcela`** por el id de tu parcela. Copia `idCultivo` | 201 |
| 2 | `GET /api/parcelas/{idParcela}` | — | La parcela quedó `enUso: true` y con `cultivoActual` | 200 |
| 3 | `POST /api/cultivos` | [02-error-parcela-ocupada.json](3-ciclo-parcela-cultivo-cosecha/02-error-parcela-ocupada.json) | Otra siembra en la misma parcela: la rechaza | 400 |
| 4 | `PUT /api/cultivos/{id}` | [03-editar-cultivo.json](3-ciclo-parcela-cultivo-cosecha/03-editar-cultivo.json) | Editar cultivo | 200 |
| 5 | `GET /api/cultivos/estado/true` | — | El cultivo está en activos | 200 |
| 6 | `POST /api/harvest` | [04-cosechar.json](3-ciclo-parcela-cultivo-cosecha/04-cosechar.json) | Cosecha. **Cambia `idCultivo`** por el tuyo | 201 |
| 7 | `GET /api/cultivos/estado/false` | — | El cultivo pasó a eliminados | 200 |
| 8 | `GET /api/parcelas/{idParcela}` | — | La parcela quedó libre: `enUso: false` | 200 |
| 9 | `POST /api/harvest` | [05-error-ya-cosechado.json](3-ciclo-parcela-cultivo-cosecha/05-error-ya-cosechado.json) | Cosecharlo otra vez: lo rechaza | 400 |
| 10 | `POST /api/cultivos` | [06-volver-a-sembrar.json](3-ciclo-parcela-cultivo-cosecha/06-volver-a-sembrar.json) | La misma parcela acepta un cultivo nuevo | 201 |

## Importar y exportar

| Método y ruta | Archivo |
|---|---|
| `POST /api/parcelas/importar/csv` | `csv-y-excel-importacion/Ana-Parcelas/parcelas_importacion.csv` |
| `POST /api/parcelas/importar/excel` | `csv-y-excel-importacion/Ana-Parcelas/parcelas_importacion.xlsx` |
| `GET /api/parcelas/exportar/excel?estado=todos` | — |
| `GET /api/parcelas/exportar/pdf?estado=todos` | — |

## Importante

- **Al cosechar se cierra el cultivo:** pasa a eliminados y su parcela queda libre. `01-registrar-cabecera-detalle.json` se usa una vez (cultivos 49 y 50); para repetir usa `06-otra-cosecha.json` (47 y 48).
- **En `3-ciclo…`:** en los JSON cambia `PARC-GEN-000` por el id de tu parcela y `51` por tu `idCultivo`. Con Postman no cambias nada: corre primero *Parcelas*.
- Para el ciclo, la parcela debe estar activa y libre (`enUso: false`).
