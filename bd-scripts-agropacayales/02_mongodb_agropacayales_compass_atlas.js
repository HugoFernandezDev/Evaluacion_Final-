// ==============================================================================
// AGROPACAYALES S.A.C. — SCRIPT IDEMPOTENTE MONGODB (ACTUALIZADO)
// Compatible con: MongoDB Compass (_MONGOSH), MongoDB Atlas y MongoDB EC2 (mongosh)
// Colecciones en inglés: supplies, users, plots, field_records, business_events
// Identificadores coherentes de negocio: INS-..., USR-..., PARC-..., FICH-CAMPO-...
// Restricciones de esquema ($jsonSchema) + Índices UNIQUE y Analíticos + Auditoría
// 100% IDEMPOTENTE: envuelto en IIFE para evitar SyntaxError al re-ejecutar en Compass
// ==============================================================================

(function () {
  const DB_NAME = 'agropacayales_db';
  const agroDb = db.getSiblingDB(DB_NAME);

  print('==============================================================================');
  print(`[MONGODB] Inicializando '${DB_NAME}'`);
  print('Estructura: Colecciones en Inglés + IDs Coherentes + Auditoría + GPS + Perfil');
  print('==============================================================================');

  // ----------------------------------------------------------------------------
  // 0. ELIMINACIÓN DE COLECCIONES PREVIAS (Para recreación limpia e idempotente)
  // ----------------------------------------------------------------------------
  const collectionsToDrop = [
    'insumos', 'parcelas', 'usuarios', 'fichas_campo', 'movimientos_insumo',
    'supplies', 'users', 'plots', 'field_records', 'business_events'
  ];
  collectionsToDrop.forEach(col => {
    if (agroDb.getCollectionNames().includes(col)) {
      agroDb.getCollection(col).drop();
      print(`  • Colección previa '${col}' eliminada limpiamente.`);
    }
  });

  // ============================================================================
  // 1. INTEGRANTE: HUGO FERNÁNDEZ
  // Colección: supplies (Insumos Agrícolas + Trazabilidad QR + Stock Crítico)
  // Identificadores Coherentes: INS-FERT-001, INS-PEST-002, INS-HERB-003, etc.
  // ============================================================================
  agroDb.createCollection('supplies', {
    validator: {
      $jsonSchema: {
        bsonType: 'object',
        required: ['_id', 'nombre', 'precio', 'stock', 'tipo_insumo', 'unidad_medida'],
        properties: {
          _id: {
            bsonType: 'string',
            pattern: '^INS-[A-Z]{3,4}-[0-9]{3,}$',
            description: 'Identificador coherente de insumo usado en etiquetas QR (ej: INS-FERT-001)'
          },
          nombre: {
            bsonType: 'string',
            minLength: 3,
            maxLength: 120,
            description: 'Nombre descriptivo del insumo obligatorio'
          },
          descripcion: { bsonType: ['string', 'null'] },
          precio: {
            bsonType: ['double', 'int', 'long', 'decimal'],
            minimum: 0.01,
            description: 'Precio unitario positivo mayor a 0'
          },
          stock: {
            bsonType: ['int', 'long'],
            minimum: 0,
            description: 'Stock disponible no puede ser negativo'
          },
          tipo_insumo: {
            enum: ['FERTILIZANTE', 'PESTICIDA', 'HERBICIDA', 'FUNGICIDA', 'SEMILLA', 'OTRO'],
            description: 'Categoría agronómica del insumo'
          },
          unidad_medida: {
            enum: ['kg', 'kilogramo', 'g', 'L', 'litro', 'ml', 'unidad', 'bolsa', 'saco', 'bidon', 'tonelada'],
            description: 'Unidad de medida normalizada (compatible con Web, Mobile y Swagger)'
          },
          proveedor: { bsonType: ['string', 'null'] },
          presentacion: { bsonType: ['string', 'null'] },
          estado: { bsonType: 'bool' },
          created_at: { bsonType: ['date', 'string', 'null'] },
          updated_at: { bsonType: ['date', 'string', 'null'] },
          deleted_at: { bsonType: ['date', 'string', 'null'] },
          restored_at: { bsonType: ['date', 'string', 'null'] }
        }
      }
    },
    validationLevel: 'strict',
    validationAction: 'error'
  });
  agroDb.supplies.createIndex({ nombre: 1 }, { unique: true, name: 'uq_supplies_nombre' });
  agroDb.supplies.createIndex({ tipo_insumo: 1, estado: 1 }, { name: 'idx_supplies_tipo_estado' });
  agroDb.supplies.createIndex({ stock: 1, estado: 1 }, { name: 'idx_supplies_stock_estado' });
  print("  [OK] Colección 'supplies' creada con $jsonSchema, UNIQUE e índices analíticos.");

  const catalogoInsumos = [
    { nombre: 'Urea Granulada 46% N', tipo: 'FERTILIZANTE', unidad: 'saco', precio: 125.50, code: 'FERT' },
    { nombre: 'Nitrato de Calcio Agrícola', tipo: 'FERTILIZANTE', unidad: 'saco', precio: 110.00, code: 'FERT' },
    { nombre: 'Sulfato de Potasio Soluble', tipo: 'FERTILIZANTE', unidad: 'saco', precio: 195.00, code: 'FERT' },
    { nombre: 'Fosfato Diamónico (DAP)', tipo: 'FERTILIZANTE', unidad: 'saco', precio: 185.00, code: 'FERT' },
    { nombre: 'Glifosato 480 SL', tipo: 'HERBICIDA', unidad: 'L', precio: 42.00, code: 'HERB' },
    { nombre: 'Abamectina 1.8% EC', tipo: 'PESTICIDA', unidad: 'L', precio: 95.00, code: 'PEST' },
    { nombre: 'Azoxistrobina 250 SC', tipo: 'FUNGICIDA', unidad: 'L', precio: 210.00, code: 'FUNG' },
    { nombre: 'Semilla Palto Hass Certificada', tipo: 'SEMILLA', unidad: 'unidad', precio: 18.50, code: 'SEMI' },
    { nombre: 'Plántula Arándano Biloxi', tipo: 'SEMILLA', unidad: 'unidad', precio: 7.20, code: 'SEMI' },
    { nombre: 'Bioestimulante Algas Marinas', tipo: 'OTRO', unidad: 'L', precio: 115.00, code: 'BIO' }
  ];
  const proveedores = ['Fertisur S.A.C.', 'Agroquímica del Perú', 'Yara Perú', 'Bayer Crop Science', 'Syngenta Perú', 'Molinos & Cía'];

  const suppliesDocs = [];
  for (let i = 1; i <= 200; i++) {
    const base = catalogoInsumos[(i - 1) % catalogoInsumos.length];
    const coherentId = `INS-${base.code}-${i.toString().padStart(3, '0')}`;
    // Cada 20 lotes incluimos stock crítico (<= 20) para activar alertas reales en el Dashboard Analítico
    const stockCalc = (i % 20 === 0) ? (5 + (i % 14)) : (25 + ((i * 5) % 350));

    suppliesDocs.push({
      _id: coherentId,
      nombre: `${base.nombre} - Lote ${i.toString().padStart(3, '0')}`,
      descripcion: `Insumo agrícola certificado lote #${i} (${coherentId}) con trazabilidad QR para exportación.`,
      precio: Number((base.precio * (0.9 + (i % 20) * 0.01)).toFixed(2)),
      stock: Int32(stockCalc),
      tipo_insumo: base.tipo,
      unidad_medida: base.unidad,
      proveedor: proveedores[i % proveedores.length],
      presentacion: `${base.unidad} industrial certificado`,
      estado: true,
      created_at: new Date('2025-01-10T08:00:00Z')
    });
  }
  agroDb.supplies.insertMany(suppliesDocs);
  print("  [HUGO FERNÁNDEZ] -> 200 insumos (10 en stock crítico <= 20) insertados en 'supplies'.");

  // ============================================================================
  // 2. INTEGRANTE: AXEL HUAPAYA
  // Colección: users (Usuarios del Sistema, RBAC y Foto de Perfil)
  // Identificadores Coherentes: USR-ADM-001, USR-SUP-004, USR-OPE-005, etc.
  // ============================================================================
  agroDb.createCollection('users', {
    validator: {
      $jsonSchema: {
        bsonType: 'object',
        required: ['_id', 'nombre', 'apellido', 'correo', 'password', 'rol'],
        properties: {
          _id: {
            bsonType: 'string',
            pattern: '^USR-[A-Z]{3}-[0-9]{3,}$',
            description: 'Identificador coherente de usuario (ej: USR-ADM-001)'
          },
          nombre: { bsonType: 'string', minLength: 2, maxLength: 80 },
          apellido: { bsonType: 'string', minLength: 2, maxLength: 80 },
          correo: {
            bsonType: 'string',
            pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
            description: 'Correo electrónico válido obligatorio'
          },
          password: { bsonType: 'string', minLength: 6 },
          rol: {
            enum: ['ADMIN', 'SUPERVISOR', 'OPERARIO', 'TECNICO', 'AGRONOMO'],
            description: 'Rol institucional restringido (RBAC)'
          },
          // Compatible con DatabaseConfig.java (LocalDate <-> String yyyy-MM-dd) y BSON Date
          fecha_nacimiento: { bsonType: ['string', 'date', 'null'] },
          fecha_contratacion: { bsonType: ['string', 'date', 'null'] },
          // Nuevo campo para foto de perfil desde App Móvil (URI o Data URL)
          foto_perfil: { bsonType: ['string', 'null'] },
          estado: { bsonType: 'bool' },
          created_at: { bsonType: ['date', 'string', 'null'] },
          updated_at: { bsonType: ['date', 'string', 'null'] },
          deleted_at: { bsonType: ['date', 'string', 'null'] },
          restored_at: { bsonType: ['date', 'string', 'null'] }
        }
      }
    },
    validationLevel: 'strict',
    validationAction: 'error'
  });
  agroDb.users.createIndex({ correo: 1 }, { unique: true, name: 'uq_users_correo' });
  agroDb.users.createIndex({ rol: 1, estado: 1 }, { name: 'idx_users_rol_estado' });
  print("  [OK] Colección 'users' creada con $jsonSchema (fechas string/date + foto_perfil) y UNIQUE.");

  const roles = [
    { rol: 'ADMIN', code: 'ADM' },
    { rol: 'SUPERVISOR', code: 'SUP' },
    { rol: 'OPERARIO', code: 'OPE' },
    { rol: 'TECNICO', code: 'TEC' },
    { rol: 'AGRONOMO', code: 'AGR' }
  ];
  const nombres = ['Hugo', 'Ana', 'Axel', 'Carlos', 'Lucia', 'Miguel', 'Rosa', 'Jorge', 'Elena', 'Pedro', 'Sofia', 'Diego'];
  const apellidos = ['Fernández', 'Félix', 'Huapaya', 'Mendoza', 'Quispe', 'Ramos', 'Huamán', 'Torres', 'Flores', 'Salazar'];

  const usersDocs = [
    { _id: 'USR-ADM-001', nombre: 'Hugo', apellido: 'Fernández', correo: 'hugo@agro.com', password: 'Password123!', rol: 'ADMIN', fecha_nacimiento: '1994-05-12', fecha_contratacion: '2020-01-15', foto_perfil: null, estado: true, created_at: new Date() },
    { _id: 'USR-ADM-002', nombre: 'Ana', apellido: 'Félix', correo: 'ana@agro.com', password: 'Password123!', rol: 'ADMIN', fecha_nacimiento: '1996-08-20', fecha_contratacion: '2020-02-01', foto_perfil: null, estado: true, created_at: new Date() },
    { _id: 'USR-ADM-003', nombre: 'Axel', apellido: 'Huapaya', correo: 'axel@agro.com', password: 'Password123!', rol: 'ADMIN', fecha_nacimiento: '1995-11-10', fecha_contratacion: '2020-02-15', foto_perfil: null, estado: true, created_at: new Date() }
  ];

  for (let i = 4; i <= 150; i++) {
    const fn = nombres[(i - 1) % nombres.length];
    const ln = apellidos[(i - 1) % apellidos.length];
    const rObj = roles[i % roles.length];
    const coherentId = `USR-${rObj.code}-${i.toString().padStart(3, '0')}`;
    const userMail = `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@agropacayales.com`
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    usersDocs.push({
      _id: coherentId,
      nombre: fn,
      apellido: ln,
      correo: userMail,
      password: 'Password123!',
      rol: rObj.rol,
      fecha_nacimiento: `198${(i % 10)}-0${(i % 9) + 1}-15`,
      fecha_contratacion: `202${(i % 4) + 1}-0${(i % 9) + 1}-01`,
      foto_perfil: null,
      estado: true,
      created_at: new Date('2025-01-15T08:00:00Z')
    });
  }
  agroDb.users.insertMany(usersDocs);
  print("  [AXEL HUAPAYA] -> 150 usuarios (incl. hugo/ana/axel@agro.com y carlos.salazar100@agropacayales.com) insertados.");

  // ============================================================================
  // 3. INTEGRANTE: ANA FÉLIX
  // Colección: plots (Parcelas Agrícolas con Modelado Embebido + GPS Satelital)
  // Identificadores Coherentes: PARC-NOR-001, PARC-SUR-002, PARC-CEN-003, etc.
  // ============================================================================
  agroDb.createCollection('plots', {
    validator: {
      $jsonSchema: {
        bsonType: 'object',
        required: ['_id', 'nombre', 'area_hectareas', 'tipo_suelo', 'estado_riego'],
        properties: {
          _id: {
            bsonType: 'string',
            pattern: '^PARC-[A-Z]{3}-[0-9]{3,}$',
            description: 'Identificador coherente de parcela (ej: PARC-NOR-001)'
          },
          nombre: { bsonType: 'string', minLength: 3, maxLength: 120 },
          ubicacion: { bsonType: ['string', 'null'] },
          area_hectareas: {
            bsonType: ['double', 'int', 'long', 'decimal'],
            minimum: 0.1,
            description: 'Superficie cultivable mínima de 0.1 hectáreas'
          },
          hectareas: { bsonType: ['double', 'int', 'long', 'decimal', 'null'] },
          tipo_suelo: {
            enum: ['Franco', 'Franco Arenoso', 'Arenoso', 'Franco Limoso', 'Arcilloso', 'Limoso'],
            description: 'Textura del suelo estandarizada'
          },
          responsable: { bsonType: ['string', 'null'] },
          estado_riego: {
            enum: ['Completo', 'En Proceso', 'Pendiente', 'Óptimo', 'Regular', 'Inactivo'],
            description: 'Estado del sistema de riego'
          },
          fecha_ultima_siembra: { bsonType: ['string', 'date', 'null'] },
          produccion_estimada: { bsonType: ['string', 'double', 'int', 'null'] },
          cultivo_actual: { bsonType: ['string', 'null'] },
          observaciones: { bsonType: ['string', 'null'] },
          en_uso: { bsonType: 'bool' },
          estado: { bsonType: 'bool' },
          condiciones_edaficas: {
            bsonType: ['object', 'null'],
            properties: {
              textura: { bsonType: 'string' },
              ph_promedio: {
                bsonType: ['double', 'int', 'decimal'],
                minimum: 0,
                maximum: 14,
                description: 'pH debe estar en la escala de 0 a 14'
              },
              materia_organica_pct: {
                bsonType: ['double', 'int', 'decimal'],
                minimum: 0,
                maximum: 100,
                description: 'Porcentaje de materia orgánica de 0 a 100%'
              }
            }
          },
          sistema_riego: {
            bsonType: ['object', 'null'],
            properties: {
              tipo: { enum: ['Goteo', 'Aspersión', 'Microaspersión', 'Gravedad'] },
              caudal_lph: { bsonType: ['double', 'int', 'decimal'], minimum: 0 },
              sector_valvula: { bsonType: 'string' }
            }
          },
          created_at: { bsonType: ['date', 'string', 'null'] },
          updated_at: { bsonType: ['date', 'string', 'null'] },
          deleted_at: { bsonType: ['date', 'string', 'null'] },
          restored_at: { bsonType: ['date', 'string', 'null'] }
        }
      }
    },
    validationLevel: 'strict',
    validationAction: 'error'
  });
  agroDb.plots.createIndex({ nombre: 1 }, { unique: true, name: 'uq_plots_nombre' });
  agroDb.plots.createIndex({ tipo_suelo: 1, estado: 1 }, { name: 'idx_plots_suelo_estado' });
  agroDb.plots.createIndex({ en_uso: 1, estado: 1 }, { name: 'idx_plots_uso_estado' });
  print("  [OK] Colección 'plots' creada con $jsonSchema, GPS satelital, UNIQUE e índices analíticos.");

  const sectoresInfo = [
    { nombre: 'Sector Norte', code: 'NOR', lat: -13.0680, lng: -76.3810 },
    { nombre: 'Sector Sur', code: 'SUR', lat: -13.0810, lng: -76.3890 },
    { nombre: 'Sector Central', code: 'CEN', lat: -13.0750, lng: -76.3850 },
    { nombre: 'Sector Lomas', code: 'LOM', lat: -13.0650, lng: -76.3760 },
    { nombre: 'Sector San Isidro', code: 'SAN', lat: -13.0720, lng: -76.3730 }
  ];
  const tiposSuelo = ['Franco', 'Franco Arenoso', 'Arenoso', 'Franco Limoso', 'Arcilloso'];
  const estadosRiego = ['Completo', 'En Proceso', 'Pendiente'];
  const cultivos = ['Palta Hass Exportación', 'Arándano Biloxi', 'Espárrago Verde UC-157', 'Uva de Mesa Red Globe', 'Mandarina W. Murcott'];

  const plotsDocs = [];
  for (let i = 1; i <= 160; i++) {
    const sInfo = sectoresInfo[(i - 1) % sectoresInfo.length];
    const coherentId = `PARC-${sInfo.code}-${i.toString().padStart(3, '0')}`;
    const area = Number((4.5 + (i % 30) * 0.85).toFixed(2));
    const soilIdx = i % tiposSuelo.length;
    const irriIdx = i % estadosRiego.length;
    const crop = cultivos[i % cultivos.length];
    const ph = Number((6.3 + (i % 15) * 0.1).toFixed(2));
    const mo = Number((1.8 + (i % 20) * 0.08).toFixed(2));
    const caudal = Number((1.2 + (i % 8) * 0.25).toFixed(2));
    const lat = (sInfo.lat - (i % 20) * 0.00035).toFixed(5);
    const lng = (sInfo.lng - (i % 20) * 0.00028).toFixed(5);

    plotsDocs.push({
      _id: coherentId,
      nombre: `${sInfo.nombre} - Lote ${i.toString().padStart(3, '0')}`,
      ubicacion: `Fundo AgroPacayales, ${sInfo.nombre}, Km ${115 + (i % 25)} Panamericana Sur [GPS ${lat}, ${lng}]`,
      area_hectareas: area,
      hectareas: area,
      tipo_suelo: tiposSuelo[soilIdx],
      responsable: `${nombres[i % nombres.length]} ${apellidos[i % apellidos.length]}`,
      estado_riego: estadosRiego[irriIdx],
      fecha_ultima_siembra: `2025-0${(i % 9) + 1}-15`,
      produccion_estimada: `${Math.round(area * 2200)} kg`,
      cultivo_actual: crop,
      observaciones: `Parcela georreferenciada con riego ${i % 4 === 0 ? 'por Aspersión' : 'por Goteo'}.`,
      en_uso: i % 6 !== 0,
      estado: true,
      condiciones_edaficas: {
        textura: tiposSuelo[soilIdx],
        ph_promedio: ph,
        materia_organica_pct: mo
      },
      sistema_riego: {
        tipo: i % 4 === 0 ? 'Aspersión' : 'Goteo',
        caudal_lph: caudal,
        sector_valvula: `VALV-${i.toString().padStart(3, '0')}`
      },
      created_at: new Date('2025-01-20T08:00:00Z')
    });
  }
  agroDb.plots.insertMany(plotsDocs);
  print("  [ANA FÉLIX] -> 160 parcelas con GPS satelital y documentos embebidos insertadas en 'plots'.");

  // ============================================================================
  // 4. MÓDULO DE INSPECCIÓN AGRONÓMICA MÓVIL
  // Colección: field_records (Fichas de Campo y Diagnóstico Agronómico con GPS/Foto)
  // Identificadores Coherentes: FICH-CAMPO-001, FICH-CAMPO-002, etc.
  // ============================================================================
  agroDb.createCollection('field_records', {
    validator: {
      $jsonSchema: {
        bsonType: 'object',
        required: ['_id', 'codigo_ficha', 'id_cultivo', 'nombre_cultivo', 'id_usuario', 'nombre_usuario', 'etapa_fenologica', 'estado_cultivo'],
        properties: {
          _id: {
            bsonType: 'string',
            pattern: '^FICH-CAMPO-[0-9]{3,}$',
            description: 'Identificador coherente de ficha de campo (ej: FICH-CAMPO-001)'
          },
          codigo_ficha: { bsonType: 'string' },
          id_cultivo: { bsonType: ['int', 'long', 'double'] },
          nombre_cultivo: { bsonType: 'string' },
          id_usuario: { bsonType: 'string' },
          nombre_usuario: { bsonType: 'string' },
          fecha_registro: { bsonType: ['string', 'date', 'null'] },
          etapa_fenologica: { bsonType: 'string' },
          temperatura_amb: { bsonType: ['double', 'int', 'null'] },
          humedad_relativa: { bsonType: ['double', 'int', 'null'] },
          condicion_clima: { bsonType: ['string', 'null'] },
          estado_cultivo: { bsonType: 'string' },
          necesita_riego: { bsonType: 'bool' },
          necesita_fumigacion: { bsonType: 'bool' },
          diagnostico: { bsonType: ['string', 'null'] },
          accion_tomada: { bsonType: ['string', 'null'] },
          accion_pendiente: { bsonType: ['string', 'null'] },
          ubicacion_gps: { bsonType: ['string', 'null'] },
          foto_evidencia: { bsonType: ['string', 'null'] },
          estado: { bsonType: 'bool' },
          created_at: { bsonType: ['date', 'string', 'null'] },
          updated_at: { bsonType: ['date', 'string', 'null'] }
        }
      }
    },
    validationLevel: 'strict',
    validationAction: 'error'
  });
  agroDb.field_records.createIndex({ codigo_ficha: 1 }, { unique: true, name: 'uq_field_records_codigo' });
  agroDb.field_records.createIndex({ id_cultivo: 1, estado: 1 }, { name: 'idx_field_records_cultivo' });
  agroDb.field_records.createIndex({ estado_cultivo: 1, estado: 1 }, { name: 'idx_field_records_estado_cultivo' });

  const etapasFeno = ['Brotación', 'Floración', 'Cuajado', 'Desarrollo de Fruto', 'Maduración'];
  const climasFeno = ['Despejado', 'Soleado', 'Parcialmente Nublado'];
  const estadosFeno = ['Óptimo', 'Vigoroso', 'Favorable', 'Alerta'];

  const fieldRecordsDocs = [];
  for (let i = 1; i <= 50; i++) {
    const idCult = ((i - 1) % 50) + 1;
    const coherentId = `FICH-CAMPO-${i.toString().padStart(3, '0')}`;
    const lat = (-13.0700 - (i % 15) * 0.0005).toFixed(5);
    const lng = (-76.3820 - (i % 15) * 0.0004).toFixed(5);

    fieldRecordsDocs.push({
      _id: coherentId,
      codigo_ficha: `FC-2026-${i.toString().padStart(4, '0')}`,
      id_cultivo: Int32(idCult),
      nombre_cultivo: `Cultivo AgroPacayales #${idCult}`,
      id_usuario: `USR-AGR-${(((i - 1) % 20) + 1).toString().padStart(3, '0')}`,
      nombre_usuario: 'Personal Técnico Agronómico',
      fecha_registro: `2026-0${((i - 1) % 9) + 1}-${(((i - 1) % 28) + 1).toString().padStart(2, '0')}`,
      etapa_fenologica: etapasFeno[(i - 1) % etapasFeno.length],
      temperatura_amb: Number((22.0 + (i % 8) * 0.5).toFixed(1)),
      humedad_relativa: Number(65 + (i % 15)),
      condicion_clima: climasFeno[(i - 1) % climasFeno.length],
      estado_cultivo: estadosFeno[(i - 1) % estadosFeno.length],
      necesita_riego: i % 2 === 0,
      necesita_fumigacion: i % 5 === 0,
      diagnostico: `[GPS ${lat}, ${lng}] Monitoreo técnico de campo y evaluación foliar.`,
      accion_tomada: 'Ajuste de sector de riego y calibración de goteros.',
      accion_pendiente: 'Seguimiento fenológico en 5 días.',
      ubicacion_gps: `${lat}, ${lng}`,
      foto_evidencia: null,
      estado: true,
      created_at: new Date('2026-06-01T08:00:00Z')
    });
  }
  agroDb.field_records.insertMany(fieldRecordsDocs);
  print("  [OPERATIVO CAMPO] -> 50 fichas de campo con GPS insertadas en 'field_records'.");

  // ============================================================================
  // 5. AUDITORÍA DE EVENTOS DE NEGOCIO (Spring WebFlux -> Flask -> Apache Kafka)
  // Colección: business_events
  // ============================================================================
  agroDb.createCollection('business_events', {
    validator: {
      $jsonSchema: {
        bsonType: 'object',
        required: ['_id', 'tipo_evento', 'entidad', 'entidad_id', 'origen', 'fecha_evento'],
        properties: {
          _id: { bsonType: 'string' },
          tipo_evento: { enum: ['CREACION', 'ACTUALIZACION', 'ELIMINACION', 'RESTAURACION', 'EXPORTACION', 'ALERTA_STOCK', 'KAFKA_SYNC'] },
          entidad: { enum: ['USUARIO', 'PARCELA', 'INSUMO', 'CULTIVO', 'ACTIVIDAD', 'COSECHA', 'ASIGNACION', 'FICHA_CAMPO'] },
          entidad_id: { bsonType: 'string' },
          origen: { bsonType: 'string' },
          usuario: { bsonType: ['string', 'null'] },
          detalle: { bsonType: ['string', 'null'] },
          fecha_evento: { bsonType: ['date', 'string'] }
        }
      }
    },
    validationLevel: 'strict',
    validationAction: 'error'
  });
  agroDb.business_events.createIndex({ fecha_evento: -1 }, { name: 'idx_events_fecha' });
  agroDb.business_events.createIndex({ entidad: 1, tipo_evento: 1 }, { name: 'idx_events_entidad_tipo' });

  const seedEvents = [
    { _id: 'EVT-AUDIT-001', tipo_evento: 'CREACION', entidad: 'INSUMO', entidad_id: 'INS-FERT-001', origen: 'backend1-spring', usuario: 'hugo@agro.com', detalle: 'Carga inicial de 200 insumos con trazabilidad QR', fecha_evento: new Date('2026-05-15T14:00:00Z') },
    { _id: 'EVT-AUDIT-002', tipo_evento: 'CREACION', entidad: 'PARCELA', entidad_id: 'PARC-NOR-001', origen: 'backend1-spring', usuario: 'ana@agro.com', detalle: 'Carga inicial de 160 parcelas con coordenadas GPS', fecha_evento: new Date('2026-05-16T15:10:00Z') },
    { _id: 'EVT-AUDIT-003', tipo_evento: 'CREACION', entidad: 'USUARIO', entidad_id: 'USR-ADM-001', origen: 'backend1-spring', usuario: 'axel@agro.com', detalle: 'Carga inicial de 150 usuarios con RBAC y soporte de foto de perfil', fecha_evento: new Date('2026-05-17T16:20:00Z') },
    { _id: 'EVT-AUDIT-004', tipo_evento: 'EXPORTACION', entidad: 'INSUMO', entidad_id: 'TODOS', origen: 'backend1-spring', usuario: 'hugo@agro.com', detalle: 'Exportación unificada PDF/Excel filtrada por estado (activos/inactivos/todos)', fecha_evento: new Date('2026-08-10T11:30:00Z') },
    { _id: 'EVT-AUDIT-005', tipo_evento: 'ALERTA_STOCK', entidad: 'INSUMO', entidad_id: 'INS-BIO-020', origen: 'backend2-analytics', usuario: 'sistema-alertas', detalle: 'Detección automática de lotes en stock crítico <= 20', fecha_evento: new Date('2026-09-20T09:45:00Z') },
    { _id: 'EVT-AUDIT-006', tipo_evento: 'KAFKA_SYNC', entidad: 'FICHA_CAMPO', entidad_id: 'FICH-CAMPO-001', origen: 'mobile-expo', usuario: 'ana@agro.com', detalle: 'Evento de inspección agronómica móvil publicado en tópico Kafka', fecha_evento: new Date('2026-10-12T17:05:00Z') }
  ];
  agroDb.business_events.insertMany(seedEvents);
  print("  [AUDITORÍA EVENTOS] -> 6 eventos iniciales insertados en 'business_events'.");

  // ============================================================================
  // 6. RESUMEN FINAL DE VERIFICACIÓN MONGODB
  // ============================================================================
  print('==============================================================================');
  print('¡MONGODB POBLADO CON IDENTIFICADORES COHERENTES, VALIDACIONES Y AUDITORÍA!');
  print('==============================================================================');
  agroDb.getCollectionNames().sort().forEach(c => {
    const docs = agroDb.getCollection(c).countDocuments();
    const idxs = agroDb.getCollection(c).getIndexes().length;
    print(`  • ${c.padEnd(18)} : ${String(docs).padStart(4)} documentos | ${idxs} índices`);
  });
  print('==============================================================================');
})();
