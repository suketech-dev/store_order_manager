import type { OrderPreset, OrderSnapshot, ParEntry, PersistedOrderState } from '../types/order';

export const STORAGE_KEY = 'exportso_manager_v1';

export function loadOrderState(): PersistedOrderState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedOrderState>;
    if (!parsed || !Array.isArray(parsed.templates) || parsed.templates.length === 0) return null;
    return {
      storeCode: parsed.storeCode || parsed.templates[0]?.storeCode || '',
      storeName: parsed.storeName || parsed.templates[0]?.storeName || '',
      activeTemplateId: parsed.activeTemplateId || parsed.templates[0]?.id || '',
      templates: parsed.templates,
    };
  } catch {
    return null;
  }
}

export function saveOrderState(data: PersistedOrderState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function clearOrderState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function loadJsonPref<T>(suffix: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}_${suffix}`);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJsonPref<T>(suffix: string, value: T): void {
  try {
    localStorage.setItem(`${STORAGE_KEY}_${suffix}`, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export function loadPresets(): OrderPreset[] {
  return loadJsonPref<OrderPreset[]>('presets', []);
}

export function loadParMap(): Record<string, ParEntry> {
  return loadJsonPref<Record<string, ParEntry>>('par', {});
}

export function loadTheme(): 'dark' | 'light' {
  try {
    return localStorage.getItem(`${STORAGE_KEY}_theme`) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: 'dark' | 'light'): void {
  try {
    localStorage.setItem(`${STORAGE_KEY}_theme`, theme);
  } catch {
    // ignore
  }
}

export function loadSnapshots(): OrderSnapshot[] {
  return loadJsonPref<OrderSnapshot[]>('snapshots', []);
}

export function saveSnapshots(list: OrderSnapshot[]): boolean {
  let trimmed = list.slice(0, 10);
  while (trimmed.length > 0) {
    try {
      localStorage.setItem(`${STORAGE_KEY}_snapshots`, JSON.stringify(trimmed));
      return true;
    } catch {
      trimmed = trimmed.slice(0, trimmed.length - 1);
    }
  }
  return false;
}
