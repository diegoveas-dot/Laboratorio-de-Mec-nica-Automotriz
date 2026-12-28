const API_URL = '/api/storage';

export async function fetchAllFromDB(): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(API_URL);
    if (!res.ok) return null;
    return await res.json();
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

  try {
    const res = await fetch(`${API_URL}/${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value, action }),
    });
    if (res.ok) {
      const data = await res.json();
      return data.value;
    }
  } catch {
    // Ignorar fallos momentáneos de red
  }
  return value;
}
