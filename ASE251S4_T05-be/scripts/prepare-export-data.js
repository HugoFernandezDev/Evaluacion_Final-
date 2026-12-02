// Prepara datos de exportación (Activos / Inactivos / Todos) dejando borrado lógico idempotente (estado=false + deleted_at).
// Uso: mongosh "<URI de MongoDB>" --file scripts/prepare-export-data.js

const DEFAULT_DB_NAME = 'agropacayales_db';
const DATABASE_NAME = (typeof DB_NAME !== 'undefined') ? DB_NAME : DEFAULT_DB_NAME;
// Se inactivan 12 en lugar de 10 para mantener margen si una prueba restaura registros concurrentemente
const TARGET_INACTIVE_COUNT = 12;
const MIN_ACTIVE_COUNT = 10;
const MIN_TOTAL_COUNT = 20;

const database = db.getSiblingDB(DATABASE_NAME);
const MASTER_COLLECTIONS = [
  { collectionName: 'supplies', displayLabel: 'Insumos' },
  { collectionName: 'users',    displayLabel: 'Usuarios' },
  { collectionName: 'plots',    displayLabel: 'Parcelas' }
];

print('------------------------------------------------------------------------------');
print(`Preparando datos de exportación en la base '${DATABASE_NAME}'`);
print('------------------------------------------------------------------------------');

let allCollectionsValid = true;

MASTER_COLLECTIONS.forEach(masterConfig => {
  const collection = database.getCollection(masterConfig.collectionName);
  const inactiveCount = collection.countDocuments({ estado: false });
  const activeCount = collection.countDocuments({ estado: true });
  const missingInactiveCount = TARGET_INACTIVE_COUNT - inactiveCount;

  if (missingInactiveCount > 0) {
    // Nunca deja menos de MIN_ACTIVE_COUNT activos
    const maxDeactivatableCount = Math.max(0, activeCount - MIN_ACTIVE_COUNT);
    const recordsToDeactivate = Math.min(missingInactiveCount, maxDeactivatableCount);
    if (recordsToDeactivate > 0) {
      const idsToDeactivate = collection.find({ estado: true }, { _id: 1 })
        .sort({ _id: 1 })
        .limit(recordsToDeactivate)
        .toArray()
        .map(document => document._id);
      collection.updateMany(
        { _id: { $in: idsToDeactivate } },
        { $set: { estado: false, deleted_at: new Date() } }
      );
    }
  }

  const finalActiveCount = collection.countDocuments({ estado: true });
  const finalInactiveCount = collection.countDocuments({ estado: false });
  const totalCount = collection.countDocuments();
  const meetsThreshold = finalActiveCount >= MIN_ACTIVE_COUNT
    && finalInactiveCount >= MIN_ACTIVE_COUNT
    && totalCount >= MIN_TOTAL_COUNT;
  allCollectionsValid = allCollectionsValid && meetsThreshold;
  print(`${meetsThreshold ? '[OK]  ' : '[FALTA]'} ${masterConfig.displayLabel.padEnd(14)} activos: ${String(finalActiveCount).padStart(3)} | inactivos: ${String(finalInactiveCount).padStart(3)} | total: ${String(totalCount).padStart(3)}`);
});

print('------------------------------------------------------------------------------');
print(allCollectionsValid
  ? 'Listo: los tres maestros cumplen (>=10 activos, >=10 inactivos y >=20 en total).'
  : 'ATENCION: algún maestro no alcanza el mínimo; agregue registros con POST /api/{maestro}.');
print('------------------------------------------------------------------------------');
