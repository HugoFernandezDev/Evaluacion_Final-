# Archivos CSV y Excel para Importación — AgroPacayales S.A.C. (Equipo T05)

Esta carpeta contiene los archivos **CSV** y **Excel (`.xlsx`)** listos para importar directamente en **Backend 1 (`Spring WebFlux :8081`)** — desde **Swagger UI**, el **Frontend Web** o `curl` — organizados por integrante, con **15 registros válidos cada uno** y verificados contra todas las validaciones de negocio y `$jsonSchema` de MongoDB.

> [!TIP]
> Los 15 registros del **CSV** y los 15 registros del **Excel** dentro de cada carpeta son **distintos entre sí y distintos a los datos semilla**, por lo que puedes importar **ambos archivos seguidos** sin errores de duplicados (`nombre` o `correo`).

---

## Estructura de carpetas

| Carpeta | Integrante | Maestro | Archivos (15 registros c/u) | Endpoints Backend 1 |
| :--- | :--- | :--- | :--- | :--- |
| `Hugo-Insumos/` | **Hugo Fernández** | Insumos (`supplies`) | `insumos_importacion.csv`<br>`insumos_importacion.xlsx` | `POST /api/insumos/importar/csv`<br>`POST /api/insumos/importar/excel` |
| `Axel-Usuarios/` | **Axel Huapaya** | Usuarios (`users`) | `usuarios_importacion.csv`<br>`usuarios_importacion.xlsx` | `POST /api/usuarios/importar/csv`<br>`POST /api/usuarios/importar/excel` |
| `Ana-Parcelas/` | **Ana Félix** | Parcelas (`plots`) | `parcelas_importacion.csv`<br>`parcelas_importacion.xlsx` | `POST /api/parcelas/importar/csv`<br>`POST /api/parcelas/importar/excel` |

---

## Orden exacto de columnas (`ImportLayouts.java`)

- **Hugo-Insumos (8 columnas):**
  `nombre, descripcion, precio, stock, unidadMedida, tipoInsumo, proveedor, presentacion`
- **Axel-Usuarios (7 columnas):**
  `nombre, apellido, correo, password, rol, fechaNacimiento, fechaContratacion`
- **Ana-Parcelas (10 columnas):**
  `nombre, ubicacion, areaHectareas, tipoSuelo, responsable, estadoRiego, fechaUltimaSiembra, produccionEstimada, cultivoActual, observaciones`
  - `cultivoActual` va **vacío**: el sistema lo llena al sembrar un cultivo. La columna se conserva porque el importador espera 10.
  - `responsable` es el nombre completo de un usuario existente.

## Cómo importar en Swagger UI (Backend 1)
1. Abre `http://localhost:8081/swagger-ui.html` (o tu URL en AWS).
2. Busca el módulo correspondiente (`Insumos`, `Usuarios` o `Parcelas`).
3. Despliega `POST .../importar/csv` o `POST .../importar/excel`, haz clic en **Try it out**, adjunta el archivo en `file` y presiona **Execute**.
4. Respuesta esperada: `totalRows: 15`, `importedRows: 15`, `failedRows: 0`, `errors: []`.
