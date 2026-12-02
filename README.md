# AgroPacayales S.A.C. — Evaluación Final (Equipo T05)

Repositorio consolidado con toda la plataforma políglota de gestión agrícola **AgroPacayales S.A.C.**, desarrollada por el **Equipo T05** (Hugo Adrián Fernández Audante, Ana Félix Mendoza y Axel Huapaya).

---

## Estructura del Repositorio

| Carpeta | Componente | Tecnología Principal | Puerto Local |
| :--- | :--- | :--- | :--- |
| `ASE251S4_T05-be/` | **Backend 1 (Transaccional + Maestros)** | Java 21 · Spring Boot WebFlux · R2DBC (SQL Server) · Reactive MongoDB · OpenAPI/Swagger | `:8081` |
| `ASE251S4_T05_ba/` | **Backend 2 (Analítico & KPIs)** | Python · Flask · PyMongo · PyODBC · Swagger UI (`/docs/`) | `:5000` |
| `ASE251S4_T05-fe/` | **Frontend Web** | React · TypeScript · Vite · Dashboard Analítico interactivo con filtros dinámicos | `:5173` |
| `ASE251S4_T05_mo/` | **Aplicación Móvil** | Expo · React Native · Trazabilidad QR (cámara + descarga/impresión), GPS Satelital, Foto de Perfil y Dashboard Analítico | `:8082` |
| `bd-scripts-agropacayales/` | **Scripts de Base de Datos (Idempotentes)** | SQL Server (`SSMS` / `RDS`, +820 registros, triggers de auditoría y vistas) y MongoDB (`Compass` / `Atlas`, 566 documentos, `$jsonSchema` e índices) | `:1433` / `:27017` |
| `csv-y-excel-importacion/` | **Plantillas de Importación Masiva** | Carpetas por integrante (`Hugo-Insumos`, `Axel-Usuarios`, `Ana-Parcelas`) con archivos CSV y Excel (`.xlsx`) de 15 registros verificados | — |

---

## Módulos por Integrante

- **Hugo Fernández:** Maestro de **Insumos** (`supplies`, trazabilidad QR con escáner de cámara y etiqueta imprimible) + Transaccional **Actividades de Cultivo** (`actividad_cultivo` / `detalle_actividad`).
- **Axel Huapaya:** Maestro de **Usuarios** (`users`, RBAC y foto de perfil) + Transaccional **Asignación de Cuadrillas** (`asignacion_cabecera` / `asignacion_detalle`).
- **Ana Félix:** Maestro de **Parcelas** (`plots`, geolocalización GPS satelital) + Transaccional **Cosechas y Rendimiento** (`harvest` / `harvest_planting_cycle`, merma ≤ 20%).

---

## Configuración Rápida

1. **Bases de datos:** Ejecutar los scripts idempotentes en `bd-scripts-agropacayales/` (ver `bd-scripts-agropacayales/README.md`).
2. **Variables de entorno:** Copiar `.env.example` → `.env` en cada servicio y completar tus credenciales (`MONGO_URI`, `SQL_PASSWORD`, etc.).
3. **Importación masiva:** Usar los archivos en `csv-y-excel-importacion/` directamente en los endpoints `POST /api/{insumos|usuarios|parcelas}/importar/{csv|excel}` de Backend 1.
