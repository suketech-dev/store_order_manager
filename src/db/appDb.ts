import Dexie, { type Table } from 'dexie';
import type { OrderPreset, OrderSnapshot, OrderTemplate, ParEntry, PersistedOrderState } from '../types/order';
import { STORAGE_KEY } from '../utils/storage';

export interface StoredWorkbookRecord {
  id: string;
  buffer: ArrayBuffer;
  sheetName: string;
  fileName: string;
  updatedAt: number;
}

export interface StoredDraftRecord {
  id: 'current';
  storeCode: string;
  storeName: string;
  activeTemplateId: string;
  templates: OrderTemplate[];
  updatedAt: number;
}

export interface StoredKvRecord {
  key: string;
  value: unknown;
  updatedAt: number;
}

class ExportSoDatabase extends Dexie {
  workbooks!: Table<StoredWorkbookRecord, string>;
  drafts!: Table<StoredDraftRecord, string>;
  snapshots!: Table<OrderSnapshot, string>;
  presets!: Table<OrderPreset, string>;
  kv!: Table<StoredKvRecord, string>;

  constructor() {
    super('exportso_d365_db_v5');
    this.version(1).stores({
      workbooks: 'id, updatedAt',
      drafts: 'id, updatedAt',
      snapshots: 'id, createdAt',
      presets: 'id, templateId',
      kv: 'key',
    });
  }
}

export const appDb = new ExportSoDatabase();

// Workbooks helpers
export async function saveWorkbookToDb(
  tplId: string,
  record: { buffer: ArrayBuffer; sheetName: string; fileName: string },
): Promise<void> {
  try {
    await appDb.workbooks.put({
      id: tplId,
      buffer: record.buffer,
      sheetName: record.sheetName,
      fileName: record.fileName,
      updatedAt: Date.now(),
    });
  } catch {
    // Ignore storage quota / private mode errors gracefully
  }
}

export async function loadAllWorkbooksFromDb(): Promise<Map<string, StoredWorkbookRecord>> {
  const result = new Map<string, StoredWorkbookRecord>();
  try {
    const rows = await appDb.workbooks.toArray();
    rows.forEach((r) => result.set(r.id, r));
  } catch {
    // Ignore IndexedDB errors
  }
  return result;
}

export async function clearWorkbooksDb(): Promise<void> {
  try {
    await appDb.workbooks.clear();
  } catch {
    // Ignore IndexedDB errors
  }
}

// Draft helpers
export async function saveDraftToDb(data: PersistedOrderState): Promise<number | null> {
  try {
    const ts = Date.now();
    await appDb.drafts.put({
      id: 'current',
      storeCode: data.storeCode,
      storeName: data.storeName,
      activeTemplateId: data.activeTemplateId,
      templates: data.templates,
      updatedAt: ts,
    });
    return ts;
  } catch {
    return null;
  }
}

export async function loadDraftFromDb(): Promise<(PersistedOrderState & { updatedAt: number }) | null> {
  try {
    const rec = await appDb.drafts.get('current');
    if (!rec || !Array.isArray(rec.templates) || rec.templates.length === 0) return null;
    return {
      storeCode: rec.storeCode,
      storeName: rec.storeName,
      activeTemplateId: rec.activeTemplateId,
      templates: rec.templates,
      updatedAt: rec.updatedAt,
    };
  } catch {
    return null;
  }
}

export async function clearDraftDb(): Promise<void> {
  try {
    await appDb.drafts.delete('current');
  } catch {
    // ignore
  }
}

// Snapshots helpers (keep up to 5 latest)
export async function saveSnapshotsToDb(list: OrderSnapshot[]): Promise<boolean> {
  try {
    const trimmed = list.slice(0, 10);
    await appDb.transaction('rw', appDb.snapshots, async () => {
      await appDb.snapshots.clear();
      if (trimmed.length > 0) await appDb.snapshots.bulkPut(trimmed);
    });
    return true;
  } catch {
    return false;
  }
}

export async function loadSnapshotsFromDb(): Promise<OrderSnapshot[]> {
  try {
    // id คือ timestamp: เรียงใหม่สุดก่อน เพื่อไม่ให้การตัดรายการทิ้งของใหม่
    return await appDb.snapshots.orderBy(':id').reverse().toArray();
  } catch {
    return [];
  }
}

// Presets helpers
export async function savePresetsToDb(list: OrderPreset[]): Promise<void> {
  try {
    await appDb.transaction('rw', appDb.presets, async () => {
      await appDb.presets.clear();
      if (list.length > 0) await appDb.presets.bulkPut(list);
    });
  } catch {
    // ignore
  }
}

export async function loadPresetsFromDb(): Promise<OrderPreset[]> {
  try {
    return await appDb.presets.toArray();
  } catch {
    return [];
  }
}

// Par Map helpers
export async function saveParMapToDb(parMap: Record<string, ParEntry>): Promise<void> {
  try {
    await appDb.kv.put({ key: 'par', value: parMap, updatedAt: Date.now() });
  } catch {
    // ignore
  }
}

export async function loadParMapFromDb(): Promise<Record<string, ParEntry> | null> {
  try {
    const rec = await appDb.kv.get('par');
    return rec && typeof rec.value === 'object' && rec.value !== null
      ? (rec.value as Record<string, ParEntry>)
      : null;
  } catch {
    return null;
  }
}

/**
 * One-time non-destructive migration from legacy localStorage & raw IndexedDB v1
 * into the Dexie.js database so existing users keep their Monday drafts.
 */
export async function migrateLegacyStorageIfNeeded(): Promise<void> {
  try {
    const existingDraft = await appDb.drafts.get('current');
    if (!existingDraft) {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedOrderState>;
        if (parsed && Array.isArray(parsed.templates) && parsed.templates.length > 0) {
          await saveDraftToDb({
            storeCode: parsed.storeCode || parsed.templates[0]?.storeCode || '',
            storeName: parsed.storeName || parsed.templates[0]?.storeName || '',
            activeTemplateId: parsed.activeTemplateId || parsed.templates[0]?.id || '',
            templates: parsed.templates,
          });
        }
      }
    }

    const existingSnaps = await appDb.snapshots.count();
    if (existingSnaps === 0) {
      const rawSnaps = localStorage.getItem(`${STORAGE_KEY}_snapshots`);
      if (rawSnaps) {
        const parsed = JSON.parse(rawSnaps) as OrderSnapshot[];
        if (Array.isArray(parsed) && parsed.length > 0) await saveSnapshotsToDb(parsed);
      }
    }

    const existingPresets = await appDb.presets.count();
    if (existingPresets === 0) {
      const rawPresets = localStorage.getItem(`${STORAGE_KEY}_presets`);
      if (rawPresets) {
        const parsed = JSON.parse(rawPresets) as OrderPreset[];
        if (Array.isArray(parsed) && parsed.length > 0) await savePresetsToDb(parsed);
      }
    }

    const existingPar = await appDb.kv.get('par');
    if (!existingPar) {
      const rawPar = localStorage.getItem(`${STORAGE_KEY}_par`);
      if (rawPar) {
        const parsed = JSON.parse(rawPar) as Record<string, ParEntry>;
        if (parsed && typeof parsed === 'object') await saveParMapToDb(parsed);
      }
    }
  } catch {
    // Never block app boot on migration errors
  }
}
