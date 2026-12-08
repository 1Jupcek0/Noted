/**
 * Typově bezpečná obálka nad localStorage/sessionStorage.
 * Každá hodnota nese verzi schématu – při neshodě nebo poškození se vrátí výchozí hodnota,
 * takže zastaralá data aplikaci nerozbijí.
 */
interface Envelope<T> {
  v: number;
  data: T;
}

export const SCHEMA_VERSION = 1;

export function readJson<T>(key: string, fallback: T, store: Storage = localStorage): T {
  try {
    const raw = store.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Envelope<T>;
    if (parsed?.v !== SCHEMA_VERSION) return fallback;
    return parsed.data;
  } catch {
    return fallback;
  }
}

export function writeJson<T>(key: string, data: T, store: Storage = localStorage): boolean {
  try {
    const env: Envelope<T> = { v: SCHEMA_VERSION, data };
    store.setItem(key, JSON.stringify(env));
    return true;
  } catch {
    return false; // plné úložiště / privátní režim
  }
}

export function removeKey(key: string, store: Storage = localStorage): void {
  try {
    store.removeItem(key);
  } catch {
    /* ignorováno */
  }
}
