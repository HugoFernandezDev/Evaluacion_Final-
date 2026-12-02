# Scripts de Base de Datos — AgroPacayales S.A.C. (Equipo T05)

Esta carpeta contiene los **2 scripts completos, documentados y 100% idempotentes** (pueden ejecutarse **N veces seguidas sin arrojar errores**) basados en los scripts originales del equipo con ingesta masiva e integrando todas las actualizaciones recientes del sistema (Backend WebFlux, Backend Analítico Flask, Frontend Web, App Móvil Expo y Kafka).

---

## Archivos incluidos

| Archivo | Motor | Herramientas compatibles | Volumen de datos |
| :--- | :--- | :--- | :--- |
| `01_sqlserver_agropacayales_ssms.sql` | **SQL Server** | SSMS, Azure Data Studio, Amazon RDS, `sqlcmd` | **+820 registros** (50 cultivos, 150 actividades, 200 detalles, 80 asignaciones, 160 jornales, 60 cosechas, 120 detalles + auditoría automática) |
| `02_mongodb_agropacayales_compass_atlas.js` | **MongoDB** | MongoDB Compass (`_MONGOSH`), MongoDB Atlas, `mongosh` EC2 | **566 documentos** (200 insumos, 150 usuarios, 160 parcelas GPS, 50 fichas de campo, 6 eventos de auditoría) |

---

## 1. Script SQL Server (`01_sqlserver_agropacayales_ssms.sql`)

### Cómo ejecutarlo en SQL Server Management Studio (SSMS)
1. Abre **SSMS** y conéctate a tu instancia (local `localhost,1433` o **Amazon RDS SQL Server**).
2. Abre el archivo `01_sqlserver_agropacayales_ssms.sql` (**File → Open → File...**).
3. Haz clic en **Execute (`F5`)**. Puedes volver a presionar **`F5`** las veces que quieras: el script cambia a `master`, cierra sesiones activas en `agropacayales_db` (`SINGLE_USER WITH ROLLBACK IMMEDIATE`) y recrea todo sin errores.

### Qué incluye y qué se agregó sobre tu script base
- **7 tablas operativas + 7 sinónimos en inglés** (`crops`, `crop_activities`, `crop_activity_details`, `task_assignments`, `task_assignment_details`, `harvest_records`, `harvest_crop_details`) + sinónimo `transaction_audit`.
- **Integridad y restricciones completas:** `PK`, `FK` (con `ON DELETE CASCADE` en detalles), `UNIQUE`, `DEFAULT`, `CHECK` de patrones coherentes con MongoDB (`PARC-%`, `INS-%`, `USR-%`) y **nueva regla de negocio `CK_harvest_merma_max20`** (merma máxima ≤ 20% del total cosechado).
- **Auditoría lógica unificada:** columnas `created_at`, `updated_at`, `deleted_at` y `restored_at` en las 4 tablas cabecera (`cultivos`, `actividad_cultivo`, `asignacion_cabecera`, `harvest`).
- **Auditoría física automática:** tabla `dbo.auditoria_transacciones` + **4 triggers `AFTER INSERT, UPDATE, DELETE`** (`trg_audit_cultivos`, `trg_audit_actividad_cultivo`, `trg_audit_asignacion_cabecera`, `trg_audit_harvest`) que registran tabla, operación, ID, `SUSER_SNAME()`, `HOST_NAME()` y timestamp UTC.
- **Sincronización de totales cabecera-detalle:** `actividad_cultivo.costo_total` y `asignacion_cabecera.costo_total_mano_obra` se cuadran exactamente con la suma de sus detalles para el Dashboard Analítico.
- **9 índices `NONCLUSTERED`** optimizados para los nuevos filtros y endpoints del Backend Analítico (fechas, tipo de actividad, completado, insumo, responsable, operario).
- **3 vistas analíticas (`CREATE OR ALTER VIEW`):** `vw_resumen_cosechas_por_cultivo`, `vw_resumen_actividades_costos` y `vw_resumen_mano_obra`.

---

## 2. Script MongoDB (`02_mongodb_agropacayales_compass_atlas.js`)

### Cómo ejecutarlo en MongoDB Compass / Atlas
1. Abre **MongoDB Compass** y conéctate a tu clúster (**MongoDB Atlas** o tu instancia **EC2 MongoDB `:27017`**).
2. En la parte inferior, abre la pestaña **`_MONGOSH`** (Embedded MongoDB Shell).
3. Copia y pega todo el contenido de `02_mongodb_agropacayales_compass_atlas.js` y presiona **Enter** (o ejecuta `load("e:/Nueva carpeta (8)/bd-scripts-agropacayales/02_mongodb_agropacayales_compass_atlas.js")`).
4. Como todo el script está envuelto en una **IIFE `(function () { ... })();`**, puedes pegarlo y ejecutarlo **N veces seguidas** en la misma sesión de Compass sin el típico error `Identifier 'DB_NAME' has already been declared`.

### Qué incluye y qué se agregó sobre tu script base
- **`supplies` (Hugo Fernández — 200 documentos `INS-...`):**
  - Incluye **10 lotes en stock crítico (`<= 20`)** para que las alertas del Dashboard Analítico Web y Mobile muestren datos reales.
  - Amplía `unidad_medida` (`litro`, `L`, `kg`, `kilogramo`, etc.) y campos de auditoría lógica (`updated_at`, `deleted_at`, `restored_at`).
  - Índices: `UNIQUE (nombre)` + `{ tipo_insumo: 1, estado: 1 }` + `{ stock: 1, estado: 1 }`.
- **`users` (Axel Huapaya — 150 documentos `USR-...`):**
  - Mantiene las cuentas del equipo (`hugo@agro.com`, `ana@agro.com`, `axel@agro.com`) + los usuarios del loop (`carlos.salazar100@agropacayales.com`, `sofia.fernandez11@agropacayales.com`, `ana.felix62@agropacayales.com`, contraseña `Password123!`).
  - **Fix de fechas `LocalDate`:** `fecha_nacimiento` y `fecha_contratacion` aceptan `['string', 'date', 'null']` (totalmente compatible con `DatabaseConfig.java`).
  - **Soporte de Foto de Perfil (App Móvil):** nuevo campo opcional `foto_perfil: ['string', 'null']` + campos de auditoría lógica.
  - Índices: `UNIQUE (correo)` + `{ rol: 1, estado: 1 }`.
- **`plots` (Ana Félix — 160 documentos `PARC-...`):**
  - Coordenadas reales del Valle de Cañete (`[GPS -13.07..., -76.38...]`) incrustadas en `ubicacion` para el módulo satelital y Google Maps en Mobile.
  - Documentos embebidos (`condiciones_edaficas`, `sistema_riego`) ampliados con `'Limoso'`, `'Microaspersión'` y estados de riego Web/Mobile (`Completo`, `En Proceso`, `Pendiente`, `Óptimo`, `Regular`, `Inactivo`).
  - Índices: `UNIQUE (nombre)` + `{ tipo_suelo: 1, estado: 1 }` + `{ en_uso: 1, estado: 1 }`.
- **`field_records` (50 documentos `FICH-CAMPO-...`):**
  - Fechas actualizadas (2026), campos `ubicacion_gps` y `foto_evidencia`, e índices por `codigo_ficha` (`UNIQUE`), `id_cultivo` y `estado_cultivo`.
- **`business_events` (Auditoría NoSQL — 6 eventos iniciales):**
  - Colección con `$jsonSchema` e índices por `fecha_evento` y `entidad` para trazabilidad de eventos entre Spring WebFlux, Flask y Apache Kafka.

---

## Credenciales de prueba listas al ejecutar los scripts

| Correo | Contraseña | Rol | ID |
| :--- | :--- | :--- | :--- |
| `hugo@agro.com` | `Password123!` | `ADMIN` | `USR-ADM-001` |
| `ana@agro.com` | `Password123!` | `ADMIN` | `USR-ADM-002` |
| `axel@agro.com` | `Password123!` | `ADMIN` | `USR-ADM-003` |
| `carlos.salazar100@agropacayales.com` | `Password123!` | `ADMIN` | `USR-ADM-100` |
| `sofia.fernandez11@agropacayales.com` | `Password123!` | `SUPERVISOR` | `USR-SUP-011` |
| `ana.felix62@agropacayales.com` | `Password123!` | `OPERARIO` | `USR-OPE-062` |
