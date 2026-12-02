type KindedEntity = { kind: string };

function hasKind<E extends KindedEntity, K extends E['kind']>(
  entity: E,
  kind: K,
): entity is Extract<E, { kind: K }> {
  return entity.kind === kind;
}

// Narrows a module record by its kind so each module only reads the fields it owns.
export function requireKind<E extends KindedEntity, K extends E['kind']>(
  entity: E,
  kind: K,
): Extract<E, { kind: K }> {
  if (!hasKind(entity, kind)) {
    throw new Error(`El registro de tipo ${entity.kind} no corresponde al módulo ${kind}.`);
  }
  return entity;
}
