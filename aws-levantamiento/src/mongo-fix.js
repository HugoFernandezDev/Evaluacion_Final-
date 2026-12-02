// El esquema original rechaza los eventos reales de Spring/Flask (LOGIN, IMPORTACION, SESION, detalle objeto).
const d = db.getSiblingDB('agropacayales_db');
d.runCommand({collMod: 'business_events', validationLevel: 'strict', validationAction: 'error', validator: {$jsonSchema: {
  bsonType: 'object', required: ['_id', 'tipo_evento', 'entidad', 'origen', 'fecha_evento'], properties: {
    tipo_evento: {enum: ['CREACION','ACTUALIZACION','ELIMINACION','RESTAURACION','IMPORTACION','EXPORTACION','LOGIN','TRANSACCION','ALERTA_STOCK','KAFKA_SYNC']},
    entidad: {bsonType: 'string'}, entidad_id: {bsonType: ['string', 'null']}, origen: {bsonType: 'string'},
    usuario: {bsonType: ['string', 'null']}, detalle: {bsonType: ['string', 'object', 'null']}, fecha_evento: {bsonType: ['date', 'string']}}}}});
// Spring genera ids INS-123 / USR-123, que el patron original rechazaria al registrar desde la web.
['supplies', 'users', 'plots'].forEach(n => {
  const v = d.getCollectionInfos({name: n})[0].options.validator;
  delete v.$jsonSchema.properties._id.pattern;
  d.runCommand({collMod: n, validator: v});
});
// Marcador: la siembra termino. db-init lo espera.
d.deploy_marker.replaceOne({_id: 'seed-ok'}, {_id: 'seed-ok', at: new Date()}, {upsert: true});
