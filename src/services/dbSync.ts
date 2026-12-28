const SUPABASE_URL = 'https://' + 'lqimvztfsculufrjpkog' + '.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxxaW12enRmc2N1bHVmcmpwa29nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0NTY1MDEsImV4cCI6MjExNDAzMjUwMX0.VX0d42CRugUAWWewAY5alHcbOfJbMVtFQ4bvbCzUM9o';

const APP_PREFIX = 'mecanica:';
const REST_ENDPOINT = `${SUPABASE_URL}/rest/v1/app_storage`;

const SUPABASE_HEADERS = {
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  'Content-Type': 'application/json',
};

// Guarda temporalmente los IDs eliminados para que la fusión multiusuario no los vuelva a agregar
const deletedIdsByKey = new Map<string, Set<unknown>>();
const localKnownIdsByKey = new Map<string, Set<unknown>>();

export async function fetchAllFromDB(): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(
      `${REST_ENDPOINT}?select=clave,valor&clave=like.${APP_PREFIX}*`,
      {
        method: 'GET',
        headers: SUPABASE_HEADERS,
      }
    );
    if (!res.ok) return null;

    const rows = (await res.json()) as Array<{ clave: string; valor: unknown }>;
    const result: Record<string, unknown> = {};

    for (const row of rows) {
      const cleanKey = row.clave.startsWith(APP_PREFIX)
        ? row.clave.slice(APP_PREFIX.length)
        : row.clave;

      let value = row.valor;

      if (Array.isArray(value)) {
        const deleted = deletedIdsByKey.get(cleanKey);
        if (deleted && deleted.size > 0) {
          value = value.filter(
            (item) =>
              !(
                item &&
                typeof item === 'object' &&
                'id' in item &&
                deleted.has((item as { id: unknown }).id)
              )
          );
        }

        const knownIds = new Set<unknown>();
        for (const item of value as unknown[]) {
          if (item && typeof item === 'object' && 'id' in item) {
            knownIds.add((item as { id: unknown }).id);
          }
        }
        localKnownIdsByKey.set(cleanKey, knownIds);
      }

      result[cleanKey] = value;
      try {
        localStorage.setItem(cleanKey, JSON.stringify(value));
      } catch {
        // Ignorar errores de cuota local
      }
    }

    return result;
  } catch {
    return null;
  }
}

export async function syncKeyToDB(
  key: string,
  value: unknown,
  action: 'merge' | 'replace' = 'merge'
): Promise<unknown> {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignorar errores de cuota
  }

  const dbKey = `${APP_PREFIX}${key}`;
  let finalValue = value;

  try {
    if (Array.isArray(value)) {
      const currentIds = new Set<unknown>();
      for (const item of value) {
        if (item && typeof item === 'object' && 'id' in item) {
          currentIds.add((item as { id: unknown }).id);
        }
      }

      // Detectar si el usuario acaba de eliminar un ID localmente
      const prevIds = localKnownIdsByKey.get(key) ?? new Set<unknown>();
      const deletedSet = deletedIdsByKey.get(key) ?? new Set<unknown>();

      for (const oldId of prevIds) {
        if (!currentIds.has(oldId)) {
          deletedSet.add(oldId);
        }
      }
      // Si un ID volvió a crearse explícitamente, quitarlo de eliminados
      for (const newId of currentIds) {
        deletedSet.delete(newId);
      }

      deletedIdsByKey.set(key, deletedSet);
      localKnownIdsByKey.set(key, currentIds);

      if (action !== 'replace') {
        const getRes = await fetch(
          `${REST_ENDPOINT}?select=valor&clave=eq.${encodeURIComponent(dbKey)}`,
          {
            method: 'GET',
            headers: SUPABASE_HEADERS,
          }
        );

        if (getRes.ok) {
          const existingRows = (await getRes.json()) as Array<{ valor: unknown }>;
          const existingArray = existingRows[0]?.valor;

          if (Array.isArray(existingArray)) {
            const mapById = new Map<unknown, unknown>();
            for (const item of existingArray) {
              if (item && typeof item === 'object' && 'id' in item) {
                const itemId = (item as { id: unknown }).id;
                if (!deletedSet.has(itemId)) {
                  mapById.set(itemId, item);
                }
              }
            }
            for (const item of value) {
              if (item && typeof item === 'object' && 'id' in item) {
                mapById.set((item as { id: unknown }).id, item);
              }
            }
            finalValue = Array.from(mapById.values());
          }
        }
      }
    }

    const upsertRes = await fetch(`${REST_ENDPOINT}?on_conflict=clave`, {
      method: 'POST',
      headers: {
        ...SUPABASE_HEADERS,
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify([
        {
          clave: dbKey,
          valor: finalValue,
          actualizado_en: new Date().toISOString(),
        },
      ]),
    });

    if (upsertRes.ok) {
      try {
        localStorage.setItem(key, JSON.stringify(finalValue));
      } catch {
        // Ignorar
      }
      return finalValue;
    }
  } catch {
    // Ignorar si no hay internet momentáneamente
  }

  return finalValue;
}
