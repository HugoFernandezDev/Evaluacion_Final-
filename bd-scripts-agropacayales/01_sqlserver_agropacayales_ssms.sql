-- ==============================================================================
-- AGROPACAYALES S.A.C. — SCRIPT IDEMPOTENTE SQL SERVER (3 TRANSACCIONALES + AUDITORÍA)
-- Compatible con: SQL Server Management Studio (SSMS), Azure Data Studio y Amazon RDS
-- Arquitectura Políglota: 3 Transaccionales Cabecera-Detalle (Hugo, Axel, Ana)
-- Claves Foráneas Lógicas Coherentes con MongoDB (INS-..., USR-..., PARC-...)
-- Integridad Completa: PRIMARY KEY, FOREIGN KEY, CHECK, UNIQUE, DEFAULT
-- Auditoría y Analítica: Tabla de auditoría, 4 Triggers automáticos, Índices y Vistas
-- Ingesta Masiva (+800 registros) mediante BUCLES WHILE — 100% IDEMPOTENTE (N ejecuciones, 0 errores)
-- ==============================================================================

SET NOCOUNT ON;
GO

USE master;
GO

-- ------------------------------------------------------------------------------
-- 1. RECREACIÓN LIMPIA DE LA BASE DE DATOS (IDEMPOTENCIA GARANTIZADA)
-- Nota: Si el usuario está conectado a [agropacayales_db], el cambio previo a
--       [master] + SINGLE_USER WITH ROLLBACK IMMEDIATE permite re-ejecutar el
--       script completo las veces que se desee sin errores de bloqueo.
-- ------------------------------------------------------------------------------
IF EXISTS (SELECT name FROM sys.databases WHERE name = N'agropacayales_db')
BEGIN
    ALTER DATABASE [agropacayales_db] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE [agropacayales_db];
    PRINT N'[OK] Base de datos previa [agropacayales_db] eliminada limpiamente.';
END;
GO

CREATE DATABASE [agropacayales_db];
GO

USE [agropacayales_db];
GO

PRINT N'==============================================================================';
PRINT N'[SQL SERVER] Inicializando [agropacayales_db] — AgroPacayales S.A.C.';
PRINT N'==============================================================================';
GO

-- ==============================================================================
-- 2. DEFINICIÓN DE TABLAS, RESTRICCIONES (PK, FK, CHECK, UNIQUE, DEFAULT)
--    Y COLUMNAS DE AUDITORÍA LÓGICA (created_at, updated_at, deleted_at, restored_at)
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 2.0 TABLA BASE DE SOPORTE: CULTIVOS (CROPS)
-- Clave lógica compartida con MongoDB plots._id: PARC-NOR-001, PARC-SUR-002, etc.
-- ------------------------------------------------------------------------------
CREATE TABLE dbo.cultivos (
    id_cultivo            INT IDENTITY(1,1) CONSTRAINT PK_cultivos PRIMARY KEY,
    id_parcela            VARCHAR(30)   NOT NULL CONSTRAINT CK_cultivos_id_parcela CHECK (id_parcela LIKE 'PARC-%'),
    nombre                VARCHAR(100)  NOT NULL CONSTRAINT CK_cultivos_nombre CHECK (LEN(LTRIM(RTRIM(nombre))) > 0),
    tipo_cultivo          VARCHAR(80)   NOT NULL CONSTRAINT CK_cultivos_tipo CHECK (LEN(LTRIM(RTRIM(tipo_cultivo))) > 0),
    frecuencia_riego_dias INT           NOT NULL CONSTRAINT DF_cultivos_frecuencia DEFAULT 3
                                                 CONSTRAINT CK_cultivos_frecuencia CHECK (frecuencia_riego_dias BETWEEN 1 AND 90),
    temperatura_ideal     DECIMAL(5,2)  NOT NULL CONSTRAINT DF_cultivos_temp DEFAULT 22.00
                                                 CONSTRAINT CK_cultivos_temp CHECK (temperatura_ideal BETWEEN -5.00 AND 55.00),
    fecha_siembra         DATE          NOT NULL CONSTRAINT DF_cultivos_fecha DEFAULT CAST(GETDATE() AS DATE),
    requiere_sombra       BIT           NOT NULL CONSTRAINT DF_cultivos_sombra DEFAULT 0,
    observaciones         VARCHAR(MAX)  NULL,
    estado                BIT           NOT NULL CONSTRAINT DF_cultivos_estado DEFAULT 1,
    created_at            DATETIME2     NOT NULL CONSTRAINT DF_cultivos_created DEFAULT SYSUTCDATETIME(),
    updated_at            DATETIME2     NULL,
    deleted_at            DATETIME2     NULL,
    restored_at           DATETIME2     NULL
);
GO

-- ------------------------------------------------------------------------------
-- 2.1 INTEGRANTE: HUGO FERNÁNDEZ
-- TRANSACCIONAL CABECERA - DETALLE: Actividades de Cultivo e Insumos Consumidos
-- Clave lógica compartida con MongoDB supplies._id: INS-FERT-001, INS-PEST-002, etc.
-- ------------------------------------------------------------------------------
CREATE TABLE dbo.actividad_cultivo (
    id_actividad             INT IDENTITY(1,1) CONSTRAINT PK_actividad PRIMARY KEY,
    id_cultivo               INT           NOT NULL CONSTRAINT FK_actividad_cultivo FOREIGN KEY REFERENCES dbo.cultivos(id_cultivo),
    tipo_actividad           VARCHAR(50)   NOT NULL CONSTRAINT CK_actividad_tipo CHECK (LEN(LTRIM(RTRIM(tipo_actividad))) > 0),
    descripcion              VARCHAR(MAX)  NULL,
    fecha_actividad          DATETIME2     NOT NULL CONSTRAINT DF_actividad_fecha DEFAULT SYSUTCDATETIME(),
    costo_total              DECIMAL(10,2) NOT NULL CONSTRAINT DF_actividad_costo DEFAULT 0.00
                                                    CONSTRAINT CK_actividad_costo CHECK (costo_total >= 0.00),
    estado                   BIT           NOT NULL CONSTRAINT DF_actividad_estado DEFAULT 1,
    completado               BIT           NOT NULL CONSTRAINT DF_actividad_completado DEFAULT 0,
    alerta_fitosanitaria_iot BIT           NOT NULL CONSTRAINT DF_actividad_alerta DEFAULT 0,
    created_at               DATETIME2     NOT NULL CONSTRAINT DF_actividad_created DEFAULT SYSUTCDATETIME(),
    updated_at               DATETIME2     NULL,
    deleted_at               DATETIME2     NULL,
    restored_at              DATETIME2     NULL
);

CREATE TABLE dbo.detalle_actividad (
    id_detalle      INT IDENTITY(1,1) CONSTRAINT PK_detalle PRIMARY KEY,
    id_actividad    INT           NOT NULL CONSTRAINT FK_detalle_actividad_cabecera FOREIGN KEY REFERENCES dbo.actividad_cultivo(id_actividad) ON DELETE CASCADE,
    id_insumo       VARCHAR(30)   NOT NULL CONSTRAINT CK_detalle_id_insumo CHECK (id_insumo LIKE 'INS-%'),
    cantidad        INT           NOT NULL CONSTRAINT CK_detalle_cantidad CHECK (cantidad > 0),
    precio_unitario DECIMAL(10,2) NOT NULL CONSTRAINT CK_detalle_precio CHECK (precio_unitario > 0.00),
    subtotal        DECIMAL(10,2) NOT NULL CONSTRAINT CK_detalle_subtotal CHECK (subtotal >= 0.00),
    CONSTRAINT UQ_detalle_actividad_insumo UNIQUE (id_actividad, id_insumo)
);
GO

-- ------------------------------------------------------------------------------
-- 2.2 INTEGRANTE: AXEL HUAPAYA
-- TRANSACCIONAL CABECERA - DETALLE: Asignación de Cuadrillas y Costo de Mano de Obra
-- Clave lógica compartida con MongoDB users._id: USR-ADM-001, USR-SUP-004, etc.
-- ------------------------------------------------------------------------------
CREATE TABLE dbo.asignacion_cabecera (
    id_asignacion_cabecera INT IDENTITY(1,1) CONSTRAINT PK_asignacion_cabecera PRIMARY KEY,
    id_actividad           INT           NOT NULL CONSTRAINT FK_asig_cab_actividad FOREIGN KEY REFERENCES dbo.actividad_cultivo(id_actividad),
    fecha_asignacion       DATETIME2     NOT NULL CONSTRAINT DF_asig_fecha DEFAULT SYSUTCDATETIME(),
    horas_trabajadas       DECIMAL(5,2)  NOT NULL CONSTRAINT CK_asig_horas CHECK (horas_trabajadas > 0.00 AND horas_trabajadas <= 24.00),
    costo_total_mano_obra  DECIMAL(10,2) NOT NULL CONSTRAINT DF_asig_costo DEFAULT 0.00
                                                  CONSTRAINT CK_asig_costo CHECK (costo_total_mano_obra >= 0.00),
    observacion            VARCHAR(MAX)  NULL,
    estado                 BIT           NOT NULL CONSTRAINT DF_asig_estado DEFAULT 1,
    created_at             DATETIME2     NOT NULL CONSTRAINT DF_asig_created DEFAULT SYSUTCDATETIME(),
    updated_at             DATETIME2     NULL,
    deleted_at             DATETIME2     NULL,
    restored_at            DATETIME2     NULL
);

CREATE TABLE dbo.asignacion_detalle (
    id_asignacion_detalle  INT IDENTITY(1,1) CONSTRAINT PK_asignacion_detalle PRIMARY KEY,
    id_asignacion_cabecera INT           NOT NULL CONSTRAINT FK_asig_det_cabecera FOREIGN KEY REFERENCES dbo.asignacion_cabecera(id_asignacion_cabecera) ON DELETE CASCADE,
    id_usuario             VARCHAR(30)   NOT NULL CONSTRAINT CK_asig_id_usuario CHECK (id_usuario LIKE 'USR-%'),
    costo_mano_obra        DECIMAL(10,2) NOT NULL CONSTRAINT CK_asig_costo_mano CHECK (costo_mano_obra >= 0.00),
    CONSTRAINT UQ_asig_cabecera_usuario UNIQUE (id_asignacion_cabecera, id_usuario)
);
GO

-- ------------------------------------------------------------------------------
-- 2.3 INTEGRANTE: ANA FÉLIX
-- TRANSACCIONAL CABECERA - DETALLE: Registro de Cosechas y Rendimiento por Cultivo
-- Incluye regla de negocio agrícola: merma máxima permitida <= 20% del total.
-- ------------------------------------------------------------------------------
CREATE TABLE dbo.harvest (
    id_harvest    INT IDENTITY(1,1) CONSTRAINT PK_harvest PRIMARY KEY,
    responsable   VARCHAR(100) NOT NULL CONSTRAINT CK_harvest_responsable CHECK (LEN(LTRIM(RTRIM(responsable))) > 0),
    fecha_cosecha DATE         NOT NULL CONSTRAINT DF_harvest_fecha DEFAULT CAST(GETDATE() AS DATE),
    estado        BIT          NOT NULL CONSTRAINT DF_harvest_estado DEFAULT 1,
    created_at    DATETIME2    NOT NULL CONSTRAINT DF_harvest_created DEFAULT SYSUTCDATETIME(),
    updated_at    DATETIME2    NULL,
    deleted_at    DATETIME2    NULL,
    restored_at   DATETIME2    NULL
);

CREATE TABLE dbo.harvest_planting_cycle (
    id_harvest_detail INT IDENTITY(1,1) CONSTRAINT PK_harvest_detail PRIMARY KEY,
    id_harvest        INT           NOT NULL CONSTRAINT FK_harvest_detail_harvest FOREIGN KEY REFERENCES dbo.harvest(id_harvest) ON DELETE CASCADE,
    id_cultivo        INT           NOT NULL CONSTRAINT FK_harvest_detail_cultivo FOREIGN KEY REFERENCES dbo.cultivos(id_cultivo),
    kilos_optimos     DECIMAL(10,2) NOT NULL CONSTRAINT CK_harvest_kilos_optimos CHECK (kilos_optimos >= 0.00),
    kilos_merma       DECIMAL(10,2) NOT NULL CONSTRAINT CK_harvest_kilos_merma CHECK (kilos_merma >= 0.00),
    CONSTRAINT CK_harvest_merma_max20 CHECK (kilos_optimos = 0.00 OR kilos_merma <= (kilos_optimos + kilos_merma) * 0.20),
    CONSTRAINT UQ_harvest_cultivo_ciclo UNIQUE (id_harvest, id_cultivo)
);
GO

-- ------------------------------------------------------------------------------
-- 2.4 TABLA CENTRALIZADA DE AUDITORÍA TRANSACCIONAL
-- Alimentada automáticamente por 4 Triggers (INSERT / UPDATE / DELETE)
-- ------------------------------------------------------------------------------
CREATE TABLE dbo.auditoria_transacciones (
    id_auditoria   BIGINT IDENTITY(1,1) CONSTRAINT PK_auditoria_transacciones PRIMARY KEY,
    tabla_afectada VARCHAR(60)  NOT NULL,
    operacion      VARCHAR(15)  NOT NULL CONSTRAINT CK_auditoria_operacion CHECK (operacion IN ('INSERT', 'UPDATE', 'DELETE')),
    registro_id    VARCHAR(64)  NOT NULL,
    usuario_bd     SYSNAME      NOT NULL CONSTRAINT DF_auditoria_usuario DEFAULT SUSER_SNAME(),
    host_origen    NVARCHAR(128) NULL    CONSTRAINT DF_auditoria_host DEFAULT HOST_NAME(),
    fecha_evento   DATETIME2    NOT NULL CONSTRAINT DF_auditoria_fecha DEFAULT SYSUTCDATETIME(),
    detalle        VARCHAR(500) NULL
);
GO

-- ==============================================================================
-- 3. SINÓNIMOS EN INGLÉS (ACCESO BILINGÜE Y COMPATIBILIDAD CON BACKENDS)
-- ==============================================================================
CREATE SYNONYM dbo.crops                   FOR dbo.cultivos;
CREATE SYNONYM dbo.crop_activities         FOR dbo.actividad_cultivo;
CREATE SYNONYM dbo.crop_activity_details   FOR dbo.detalle_actividad;
CREATE SYNONYM dbo.task_assignments        FOR dbo.asignacion_cabecera;
CREATE SYNONYM dbo.task_assignment_details FOR dbo.asignacion_detalle;
CREATE SYNONYM dbo.harvest_records         FOR dbo.harvest;
CREATE SYNONYM dbo.harvest_crop_details    FOR dbo.harvest_planting_cycle;
CREATE SYNONYM dbo.transaction_audit       FOR dbo.auditoria_transacciones;
GO

-- ==============================================================================
-- 4. ÍNDICES DE RENDIMIENTO (OPTIMIZACIÓN PARA BACKEND ANALÍTICO FLASK Y FILTROS)
-- ==============================================================================
CREATE NONCLUSTERED INDEX IX_cultivos_parcela_estado       ON dbo.cultivos (id_parcela, estado);
CREATE NONCLUSTERED INDEX IX_actividad_fecha_tipo_estado   ON dbo.actividad_cultivo (fecha_actividad DESC, tipo_actividad, estado, completado);
CREATE NONCLUSTERED INDEX IX_actividad_cultivo             ON dbo.actividad_cultivo (id_cultivo, estado);
CREATE NONCLUSTERED INDEX IX_detalle_actividad_insumo      ON dbo.detalle_actividad (id_insumo) INCLUDE (cantidad, precio_unitario, subtotal);
CREATE NONCLUSTERED INDEX IX_asignacion_fecha_estado       ON dbo.asignacion_cabecera (fecha_asignacion DESC, estado, id_actividad);
CREATE NONCLUSTERED INDEX IX_asignacion_detalle_usuario    ON dbo.asignacion_detalle (id_usuario) INCLUDE (costo_mano_obra);
CREATE NONCLUSTERED INDEX IX_harvest_fecha_resp_estado     ON dbo.harvest (fecha_cosecha DESC, responsable, estado);
CREATE NONCLUSTERED INDEX IX_harvest_cycle_cultivo         ON dbo.harvest_planting_cycle (id_cultivo) INCLUDE (kilos_optimos, kilos_merma);
CREATE NONCLUSTERED INDEX IX_auditoria_tabla_fecha         ON dbo.auditoria_transacciones (tabla_afectada, fecha_evento DESC);
GO

-- ==============================================================================
-- 5. TRIGGERS AUTOMÁTICOS DE AUDITORÍA (INSERT / UPDATE / DELETE)
--    Capturan toda modificación hecha por Backend 1 (Spring WebFlux) o SSMS.
-- ==============================================================================
CREATE OR ALTER TRIGGER dbo.trg_audit_cultivos
ON dbo.cultivos
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted)
        INSERT INTO dbo.auditoria_transacciones (tabla_afectada, operacion, registro_id, detalle)
        SELECT 'cultivos', 'UPDATE', CAST(i.id_cultivo AS VARCHAR(64)),
               CONCAT('Cultivo=', i.nombre, ' | Parcela=', i.id_parcela, ' | Estado=', i.estado)
        FROM inserted i;
    ELSE IF EXISTS (SELECT 1 FROM inserted)
        INSERT INTO dbo.auditoria_transacciones (tabla_afectada, operacion, registro_id, detalle)
        SELECT 'cultivos', 'INSERT', CAST(i.id_cultivo AS VARCHAR(64)),
               CONCAT('Cultivo=', i.nombre, ' | Parcela=', i.id_parcela)
        FROM inserted i;
    ELSE
        INSERT INTO dbo.auditoria_transacciones (tabla_afectada, operacion, registro_id, detalle)
        SELECT 'cultivos', 'DELETE', CAST(d.id_cultivo AS VARCHAR(64)),
               CONCAT('Eliminado Cultivo=', d.nombre)
        FROM deleted d;
END;
GO

CREATE OR ALTER TRIGGER dbo.trg_audit_actividad_cultivo
ON dbo.actividad_cultivo
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted)
        INSERT INTO dbo.auditoria_transacciones (tabla_afectada, operacion, registro_id, detalle)
        SELECT 'actividad_cultivo', 'UPDATE', CAST(i.id_actividad AS VARCHAR(64)),
               CONCAT('Tipo=', i.tipo_actividad, ' | Costo=', i.costo_total, ' | Completado=', i.completado, ' | Estado=', i.estado)
        FROM inserted i;
    ELSE IF EXISTS (SELECT 1 FROM inserted)
        INSERT INTO dbo.auditoria_transacciones (tabla_afectada, operacion, registro_id, detalle)
        SELECT 'actividad_cultivo', 'INSERT', CAST(i.id_actividad AS VARCHAR(64)),
               CONCAT('Tipo=', i.tipo_actividad, ' | CultivoID=', i.id_cultivo, ' | Costo=', i.costo_total)
        FROM inserted i;
    ELSE
        INSERT INTO dbo.auditoria_transacciones (tabla_afectada, operacion, registro_id, detalle)
        SELECT 'actividad_cultivo', 'DELETE', CAST(d.id_actividad AS VARCHAR(64)),
               CONCAT('Eliminada actividad Tipo=', d.tipo_actividad)
        FROM deleted d;
END;
GO

CREATE OR ALTER TRIGGER dbo.trg_audit_asignacion_cabecera
ON dbo.asignacion_cabecera
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted)
        INSERT INTO dbo.auditoria_transacciones (tabla_afectada, operacion, registro_id, detalle)
        SELECT 'asignacion_cabecera', 'UPDATE', CAST(i.id_asignacion_cabecera AS VARCHAR(64)),
               CONCAT('ActividadID=', i.id_actividad, ' | Horas=', i.horas_trabajadas, ' | CostoMO=', i.costo_total_mano_obra, ' | Estado=', i.estado)
        FROM inserted i;
    ELSE IF EXISTS (SELECT 1 FROM inserted)
        INSERT INTO dbo.auditoria_transacciones (tabla_afectada, operacion, registro_id, detalle)
        SELECT 'asignacion_cabecera', 'INSERT', CAST(i.id_asignacion_cabecera AS VARCHAR(64)),
               CONCAT('ActividadID=', i.id_actividad, ' | Horas=', i.horas_trabajadas, ' | CostoMO=', i.costo_total_mano_obra)
        FROM inserted i;
    ELSE
        INSERT INTO dbo.auditoria_transacciones (tabla_afectada, operacion, registro_id, detalle)
        SELECT 'asignacion_cabecera', 'DELETE', CAST(d.id_asignacion_cabecera AS VARCHAR(64)),
               CONCAT('Eliminada asignacion ActividadID=', d.id_actividad)
        FROM deleted d;
END;
GO

CREATE OR ALTER TRIGGER dbo.trg_audit_harvest
ON dbo.harvest
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted)
        INSERT INTO dbo.auditoria_transacciones (tabla_afectada, operacion, registro_id, detalle)
        SELECT 'harvest', 'UPDATE', CAST(i.id_harvest AS VARCHAR(64)),
               CONCAT('Responsable=', i.responsable, ' | Fecha=', CONVERT(VARCHAR(10), i.fecha_cosecha, 23), ' | Estado=', i.estado)
        FROM inserted i;
    ELSE IF EXISTS (SELECT 1 FROM inserted)
        INSERT INTO dbo.auditoria_transacciones (tabla_afectada, operacion, registro_id, detalle)
        SELECT 'harvest', 'INSERT', CAST(i.id_harvest AS VARCHAR(64)),
               CONCAT('Responsable=', i.responsable, ' | Fecha=', CONVERT(VARCHAR(10), i.fecha_cosecha, 23))
        FROM inserted i;
    ELSE
        INSERT INTO dbo.auditoria_transacciones (tabla_afectada, operacion, registro_id, detalle)
        SELECT 'harvest', 'DELETE', CAST(d.id_harvest AS VARCHAR(64)),
               CONCAT('Eliminada cosecha Responsable=', d.responsable)
        FROM deleted d;
END;
GO

-- ==============================================================================
-- 6. VISTAS ANALÍTICAS Y OPERATIVAS (SOPORTE AL DASHBOARD WEB Y MOBILE)
-- ==============================================================================
CREATE OR ALTER VIEW dbo.vw_resumen_cosechas_por_cultivo
AS
SELECT
    c.id_cultivo,
    c.nombre                                                                AS cultivo,
    c.tipo_cultivo,
    c.id_parcela,
    COUNT(DISTINCT h.id_harvest)                                            AS total_cosechas,
    CAST(ISNULL(SUM(d.kilos_optimos), 0) AS DECIMAL(14,2))                  AS kilos_optimos,
    CAST(ISNULL(SUM(d.kilos_merma), 0) AS DECIMAL(14,2))                    AS kilos_merma,
    CAST(ISNULL(SUM(d.kilos_optimos + d.kilos_merma), 0) AS DECIMAL(14,2))  AS kilos_totales,
    CAST(
        CASE WHEN ISNULL(SUM(d.kilos_optimos + d.kilos_merma), 0) = 0 THEN 0
             ELSE (SUM(d.kilos_optimos) * 100.0) / SUM(d.kilos_optimos + d.kilos_merma)
        END AS DECIMAL(5,2)
    )                                                                       AS eficiencia_pct
FROM dbo.cultivos c
LEFT JOIN dbo.harvest_planting_cycle d ON d.id_cultivo = c.id_cultivo
LEFT JOIN dbo.harvest h ON h.id_harvest = d.id_harvest AND h.estado = 1
WHERE c.estado = 1
GROUP BY c.id_cultivo, c.nombre, c.tipo_cultivo, c.id_parcela;
GO

CREATE OR ALTER VIEW dbo.vw_resumen_actividades_costos
AS
SELECT
    a.tipo_actividad,
    COUNT(*)                                                                AS total_actividades,
    SUM(CASE WHEN a.completado = 1 THEN 1 ELSE 0 END)                       AS completadas,
    SUM(CASE WHEN a.completado = 0 THEN 1 ELSE 0 END)                       AS pendientes,
    SUM(CASE WHEN a.alerta_fitosanitaria_iot = 1 THEN 1 ELSE 0 END)         AS alertas_iot,
    CAST(ISNULL(SUM(a.costo_total), 0) AS DECIMAL(14,2))                    AS costo_total_acumulado
FROM dbo.actividad_cultivo a
WHERE a.estado = 1
GROUP BY a.tipo_actividad;
GO

CREATE OR ALTER VIEW dbo.vw_resumen_mano_obra
AS
SELECT
    ac.id_asignacion_cabecera,
    ac.fecha_asignacion,
    a.tipo_actividad,
    c.nombre                                                                AS cultivo,
    ac.horas_trabajadas,
    ac.costo_total_mano_obra,
    COUNT(ad.id_asignacion_detalle)                                         AS operarios_asignados
FROM dbo.asignacion_cabecera ac
INNER JOIN dbo.actividad_cultivo a ON a.id_actividad = ac.id_actividad
INNER JOIN dbo.cultivos c ON c.id_cultivo = a.id_cultivo
LEFT JOIN dbo.asignacion_detalle ad ON ad.id_asignacion_cabecera = ac.id_asignacion_cabecera
WHERE ac.estado = 1
GROUP BY ac.id_asignacion_cabecera, ac.fecha_asignacion, a.tipo_actividad, c.nombre,
         ac.horas_trabajadas, ac.costo_total_mano_obra;
GO

-- ==============================================================================
-- 7. POBLACIÓN AUTOMATIZADA CON BUCLES (+800 REGISTROS CON IDs COHERENTES)
-- ==============================================================================

-- BUCLE 0: 50 CULTIVOS ASOCIADOS A PARCELAS (PARC-NOR-001..PARC-SAN-050)
PRINT N'Insertando 50 Cultivos mediante Bucle...';
DECLARE @i INT = 1;
WHILE @i <= 50
BEGIN
    DECLARE @sec_code VARCHAR(3) = CASE ((@i - 1) % 5)
        WHEN 0 THEN 'NOR' WHEN 1 THEN 'SUR' WHEN 2 THEN 'CEN' WHEN 3 THEN 'LOM' ELSE 'SAN'
    END;
    DECLARE @coherent_plot VARCHAR(30) = 'PARC-' + @sec_code + '-' + RIGHT('000' + CAST(@i AS VARCHAR(10)), 3);

    INSERT INTO dbo.cultivos (id_parcela, nombre, tipo_cultivo, frecuencia_riego_dias, temperatura_ideal, fecha_siembra, requiere_sombra, observaciones, estado)
    VALUES (
        @coherent_plot,
        CASE (@i % 5)
            WHEN 0 THEN 'Palta Hass Exportación - Lote ' + CAST(@i AS VARCHAR(10))
            WHEN 1 THEN 'Arándano Biloxi - Lote ' + CAST(@i AS VARCHAR(10))
            WHEN 2 THEN 'Espárrago Verde UC-157 - Lote ' + CAST(@i AS VARCHAR(10))
            WHEN 3 THEN 'Uva de Mesa Red Globe - Lote ' + CAST(@i AS VARCHAR(10))
            ELSE 'Mandarina W. Murcott - Lote ' + CAST(@i AS VARCHAR(10))
        END,
        CASE (@i % 5)
            WHEN 0 THEN 'Frutal Perenne'
            WHEN 1 THEN 'Arbusto Frutal'
            WHEN 2 THEN 'Hortaliza'
            WHEN 3 THEN 'Frutal Caducifolio'
            ELSE 'Cítrico'
        END,
        2 + (@i % 4),
        19.0 + (@i % 6) * 1.0,
        DATEADD(DAY, -(@i * 7), CAST(GETDATE() AS DATE)),
        CASE WHEN @i % 3 = 0 THEN 1 ELSE 0 END,
        'Cultivo tecnificado en parcela ' + @coherent_plot,
        1
    );
    SET @i = @i + 1;
END;
GO

-- BUCLE 1 (HUGO FERNÁNDEZ): 150 ACTIVIDADES Y 200 DETALLES DE INSUMO (INS-FERT-001, etc.)
PRINT N'Insertando 150 Actividades y 200 Detalles de Insumos (Hugo Fernández)...';
DECLARE @act_id INT = 1;
WHILE @act_id <= 150
BEGIN
    INSERT INTO dbo.actividad_cultivo (id_cultivo, tipo_actividad, descripcion, fecha_actividad, costo_total, estado, completado, alerta_fitosanitaria_iot)
    VALUES (
        ((@act_id - 1) % 50) + 1,
        CASE (@act_id % 4)
            WHEN 0 THEN 'Fertirriego Nutricional'
            WHEN 1 THEN 'Control Fitosanitario'
            WHEN 2 THEN 'Poda y Deschuponado'
            ELSE 'Monitoreo Técnico y Foliar'
        END,
        'Actividad programada de campo para mantenimiento agronómico.',
        DATEADD(HOUR, -(@act_id * 12), GETDATE()),
        180.00 + (@act_id % 15) * 25.50,
        1,
        CASE WHEN @act_id % 5 = 0 THEN 0 ELSE 1 END,
        CASE WHEN @act_id % 7 = 0 THEN 1 ELSE 0 END
    );
    SET @act_id = @act_id + 1;
END;

DECLARE @det_id INT = 1;
WHILE @det_id <= 200
BEGIN
    DECLARE @current_act INT = ((@det_id - 1) % 150) + 1;
    DECLARE @insumo_offset INT = CASE WHEN @det_id > 150 THEN 100 ELSE 0 END;
    DECLARE @supply_num INT = (((@det_id * 3 + @insumo_offset) % 190) + 1);

    DECLARE @ins_code VARCHAR(4) = CASE ((@supply_num - 1) % 10)
        WHEN 0 THEN 'FERT' WHEN 1 THEN 'FERT' WHEN 2 THEN 'FERT' WHEN 3 THEN 'FERT'
        WHEN 4 THEN 'HERB' WHEN 5 THEN 'PEST' WHEN 6 THEN 'FUNG' WHEN 7 THEN 'SEMI'
        WHEN 8 THEN 'SEMI' ELSE 'BIO'
    END;
    DECLARE @coherent_supply VARCHAR(30) = 'INS-' + @ins_code + '-' + RIGHT('000' + CAST(@supply_num AS VARCHAR(10)), 3);

    INSERT INTO dbo.detalle_actividad (id_actividad, id_insumo, cantidad, precio_unitario, subtotal)
    VALUES (
        @current_act,
        @coherent_supply,
        2 + (@det_id % 8),
        45.00 + (@det_id % 10) * 12.50,
        (2 + (@det_id % 8)) * (45.00 + (@det_id % 10) * 12.50)
    );
    SET @det_id = @det_id + 1;
END;

-- Sincronización exacta: costo_total de cabecera = SUM(subtotal) de sus detalles
UPDATE ac
SET ac.costo_total = d.total_det,
    ac.updated_at  = SYSUTCDATETIME()
FROM dbo.actividad_cultivo ac
INNER JOIN (
    SELECT id_actividad, CAST(SUM(subtotal) AS DECIMAL(10,2)) AS total_det
    FROM dbo.detalle_actividad
    GROUP BY id_actividad
) d ON d.id_actividad = ac.id_actividad;
GO

-- BUCLE 2 (AXEL HUAPAYA): 80 ASIGNACIONES Y 160 DETALLES DE TRABAJADORES (USR-ADM-001, USR-SUP-..., etc.)
PRINT N'Insertando 80 Asignaciones y 160 Jornales de Trabajadores (Axel Huapaya)...';
DECLARE @asig_id INT = 1;
WHILE @asig_id <= 80
BEGIN
    INSERT INTO dbo.asignacion_cabecera (id_actividad, fecha_asignacion, horas_trabajadas, costo_total_mano_obra, observacion, estado)
    VALUES (
        ((@asig_id - 1) % 150) + 1,
        DATEADD(DAY, -(@asig_id % 30), GETDATE()),
        6.0 + (@asig_id % 4) * 1.0,
        120.00 + (@asig_id % 5) * 30.00,
        'Cuadrilla de operarios asignada a la labor técnica.',
        1
    );
    SET @asig_id = @asig_id + 1;
END;

DECLARE @asig_det_id INT = 1;
WHILE @asig_det_id <= 160
BEGIN
    DECLARE @header_id INT = ((@asig_det_id - 1) / 2) + 1;
    DECLARE @worker_slot INT = (@asig_det_id - 1) % 2;
    DECLARE @user_num INT = (((@header_id * 2 + @worker_slot) % 140) + 1);

    DECLARE @usr_code VARCHAR(3) = CASE
        WHEN @user_num <= 3 THEN 'ADM'
        ELSE CASE (@user_num % 5)
            WHEN 0 THEN 'ADM' WHEN 1 THEN 'SUP' WHEN 2 THEN 'OPE' WHEN 3 THEN 'TEC' ELSE 'AGR'
        END
    END;
    DECLARE @coherent_user VARCHAR(30) = 'USR-' + @usr_code + '-' + RIGHT('000' + CAST(@user_num AS VARCHAR(10)), 3);

    INSERT INTO dbo.asignacion_detalle (id_asignacion_cabecera, id_usuario, costo_mano_obra)
    VALUES (
        @header_id,
        @coherent_user,
        60.00 + (@asig_det_id % 6) * 15.00
    );
    SET @asig_det_id = @asig_det_id + 1;
END;

-- Sincronización exacta: costo_total_mano_obra = SUM(costo_mano_obra) de operarios asignados
UPDATE ac
SET ac.costo_total_mano_obra = d.total_mo,
    ac.updated_at            = SYSUTCDATETIME()
FROM dbo.asignacion_cabecera ac
INNER JOIN (
    SELECT id_asignacion_cabecera, CAST(SUM(costo_mano_obra) AS DECIMAL(10,2)) AS total_mo
    FROM dbo.asignacion_detalle
    GROUP BY id_asignacion_cabecera
) d ON d.id_asignacion_cabecera = ac.id_asignacion_cabecera;
GO

-- BUCLE 3 (ANA FÉLIX): 60 COSECHAS Y 120 DETALLES DE RENDIMIENTO
PRINT N'Insertando 60 Cosechas y 120 Detalles de Rendimiento (Ana Félix)...';
DECLARE @harv_id INT = 1;
WHILE @harv_id <= 60
BEGIN
    INSERT INTO dbo.harvest (responsable, fecha_cosecha, estado)
    VALUES (
        CASE (@harv_id % 3)
            WHEN 0 THEN 'Ana Félix'
            WHEN 1 THEN 'Hugo Fernández'
            ELSE 'Axel Huapaya'
        END,
        DATEADD(DAY, -(@harv_id * 3), CAST(GETDATE() AS DATE)),
        1
    );
    SET @harv_id = @harv_id + 1;
END;

DECLARE @harv_det_id INT = 1;
WHILE @harv_det_id <= 120
BEGIN
    DECLARE @h_id INT = ((@harv_det_id - 1) / 2) + 1;
    DECLARE @crop_slot INT = (@harv_det_id - 1) % 2;
    DECLARE @crop_id INT = (((@h_id + @crop_slot * 10 - 1) % 50) + 1);

    INSERT INTO dbo.harvest_planting_cycle (id_harvest, id_cultivo, kilos_optimos, kilos_merma)
    VALUES (
        @h_id,
        @crop_id,
        3200.00 + (@harv_det_id % 20) * 150.00,
        80.00 + (@harv_det_id % 10) * 8.50
    );
    SET @harv_det_id = @harv_det_id + 1;
END;
GO

-- ==============================================================================
-- 8. RESUMEN FINAL DE VERIFICACIÓN SQL SERVER
-- ==============================================================================
PRINT N'==============================================================================';
PRINT N'¡SQL SERVER POBLADO CON IDENTIFICADORES COHERENTES, AUDITORÍA Y VISTAS!';
PRINT N'==============================================================================';
SELECT 'cultivos / crops (Soporte)'                         AS Entidad, COUNT(*) AS Total_Registros FROM dbo.cultivos
UNION ALL
SELECT 'actividad_cultivo (Hugo Fernández - Cabecera)',     COUNT(*) FROM dbo.actividad_cultivo
UNION ALL
SELECT 'detalle_actividad (Hugo Fernández - Detalle)',      COUNT(*) FROM dbo.detalle_actividad
UNION ALL
SELECT 'asignacion_cabecera (Axel Huapaya - Cabecera)',     COUNT(*) FROM dbo.asignacion_cabecera
UNION ALL
SELECT 'asignacion_detalle (Axel Huapaya - Detalle)',       COUNT(*) FROM dbo.asignacion_detalle
UNION ALL
SELECT 'harvest (Ana Félix - Cabecera)',                    COUNT(*) FROM dbo.harvest
UNION ALL
SELECT 'harvest_planting_cycle (Ana Félix - Detalle)',      COUNT(*) FROM dbo.harvest_planting_cycle
UNION ALL
SELECT 'auditoria_transacciones (Triggers Automáticos)',    COUNT(*) FROM dbo.auditoria_transacciones;
GO
