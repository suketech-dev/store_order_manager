import { UploadCloud } from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
const DashboardView = lazy(() => import('./components/DashboardView').then((m) => ({ default: m.DashboardView })));
import { EmptyState } from './components/EmptyState';
import { ExportView } from './components/ExportView';
import { Header } from './components/Header';
import { MatrixView } from './components/MatrixView';
import { ConfirmModal, ExportSummaryModal, HistoryModal, ParModal, PresetsModal, ShortcutsModal } from './components/Modals';
import { ToastContainer } from './components/Toast';
import { UpdateBanner } from './components/UpdateBanner';
import type { OrderPreset, OrderSnapshot, OrderTemplate, ParEntry, TabKey, ToastMessage, ToastType } from './types/order';
import {
  clearDraftDb,
  loadDraftFromDb,
  loadParMapFromDb,
  loadPresetsFromDb,
  loadSnapshotsFromDb,
  migrateLegacyStorageIfNeeded,
  saveDraftToDb,
  saveParMapToDb,
  savePresetsToDb,
  saveSnapshotsToDb,
} from './db/appDb';
import { importOrderFiles } from './parsers/d365Parser';
import {
  clearOriginalWorkbookCache,
  exportAllAsZipForD365FO,
  exportAllTemplatesXlsx,
  exportJsonBackup,
  exportOrderedCsv,
  exportSeparateTemplatesXlsx,
  exportTemplateXlsx,
  hydrateWorkbookCacheFromDb,
} from './parsers/exportPatcher';
import { calcSuggestedQty, itemTotal, roundUpToMultiple } from './utils/orderMath';
import {
  clearOrderState,
  loadJsonPref,
  loadOrderState,
  loadParMap,
  loadPresets,
  loadSnapshots,
  loadTheme,
  saveJsonPref,
  saveTheme,
} from './utils/storage';
import { runPreFlightValidation } from './validators/preFlight';

const MAX_HISTORY = 30;

export default function App() {
  const initial = useMemo(() => loadOrderState(), []);
  const [templates, setTemplates] = useState<OrderTemplate[]>(initial?.templates ?? []);
  const [storeCode, setStoreCode] = useState<string>(initial?.storeCode ?? '');
  const [storeName, setStoreName] = useState<string>(initial?.storeName ?? '');
  const [activeTemplateId, setActiveTemplateId] = useState<string>(initial?.activeTemplateId ?? '');
  const [activeTab, setActiveTab] = useState<TabKey>('matrix');

  const [dark, setDark] = useState<boolean>(() => loadTheme() === 'dark');
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [dbReady, setDbReady] = useState<boolean>(false);
  const [compactMode, setCompactMode] = useState<boolean>(() => loadJsonPref('compact', false));
  const [colPrefs, setColPrefs] = useState<{ group: boolean; note: boolean }>(() =>
    loadJsonPref('cols', { group: true, note: true }),
  );
  const [presets, setPresets] = useState<OrderPreset[]>(() => loadPresets());
  const [parMap, setParMap] = useState<Record<string, ParEntry>>(() => loadParMap());
  const [snapshots, setSnapshots] = useState<OrderSnapshot[]>(() => loadSnapshots());
  const [historyOpen, setHistoryOpen] = useState(false);
  const [exportModal, setExportModal] = useState<{ open: boolean; mode: 'current' | 'all' | 'separate' | 'zip' }>({ open: false, mode: 'current' });

  const [undoStack, setUndoStack] = useState<OrderTemplate[][]>([]);
  const [redoStack, setRedoStack] = useState<OrderTemplate[][]>([]);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [parOpen, setParOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    onConfirm: () => void;
  }>({ open: false, title: '', message: '', onConfirm: () => {} });

  const [dragOverlay, setDragOverlay] = useState(false);
  const dragDepthRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const hasData = templates.length > 0;
  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === activeTemplateId) || templates[0] || null,
    [templates, activeTemplateId],
  );

  const addToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Hydrate Dexie.js IndexedDB (and migrate legacy localStorage once)
  useEffect(() => {
    let active = true;
    const boot = async () => {
      await migrateLegacyStorageIfNeeded();
      await hydrateWorkbookCacheFromDb();
      const [draft, dbSnaps, dbPresets, dbPar] = await Promise.all([
        loadDraftFromDb(),
        loadSnapshotsFromDb(),
        loadPresetsFromDb(),
        loadParMapFromDb(),
      ]);
      if (!active) return;
      if (draft) {
        setTemplates(draft.templates);
        setStoreCode(draft.storeCode);
        setStoreName(draft.storeName);
        setActiveTemplateId(draft.activeTemplateId);
        setLastSavedAt(
          new Date(draft.updatedAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
        );
      }
      if (dbSnaps.length > 0) setSnapshots(dbSnaps);
      if (dbPresets.length > 0) setPresets(dbPresets);
      if (dbPar) setParMap(dbPar);
      setDbReady(true);
    };
    void boot();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    saveTheme(dark ? 'dark' : 'light');
  }, [dark]);

  // Auto-save Draft into Dexie.js IndexedDB whenever order state changes
  useEffect(() => {
    if (!dbReady || !hasData) return;
    void saveDraftToDb({ storeCode, storeName, activeTemplateId, templates }).then((ts) => {
      if (ts) {
        setLastSavedAt(new Date(ts).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }));
      } else {
        addToast('ไม่สามารถบันทึก Draft ลง IndexedDB ได้ กรุณาสำรองไฟล์ JSON/Excel', 'warning');
      }
    });
  }, [dbReady, templates, storeCode, storeName, activeTemplateId, hasData, addToast]);

  const pushHistory = useCallback(() => {
    setUndoStack((prev) => [...prev.slice(-(MAX_HISTORY - 1)), JSON.parse(JSON.stringify(templates))]);
    setRedoStack([]);
  }, [templates]);

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, JSON.parse(JSON.stringify(templates))]);
    setUndoStack((u) => u.slice(0, -1));
    setTemplates(prev);
    addToast('ย้อนกลับการแก้ไขล่าสุดแล้ว', 'info');
  }, [undoStack, templates, addToast]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, JSON.parse(JSON.stringify(templates))]);
    setRedoStack((r) => r.slice(0, -1));
    setTemplates(next);
    addToast('ทำซ้ำการแก้ไขแล้ว', 'info');
  }, [redoStack, templates, addToast]);

  const handleImportFiles = useCallback(
    async (files: FileList | File[]) => {
      const res = await importOrderFiles(files, templates, storeCode, storeName);
      if (res.importedCount === 0) {
        addToast('ไม่พบโครงสร้างตาราง ExportSO หรือ JSON ที่รองรับ', 'warning');
        return;
      }
      setTemplates(res.templates);
      setStoreCode(res.storeCode);
      setStoreName(res.storeName);
      setActiveTemplateId(res.activeTemplateId || res.templates[0]?.id || '');
      setUndoStack([]);
      setRedoStack([]);
      setActiveTab('matrix');
      const baseMsg = res.isJsonReplace
        ? `นำเข้าข้อมูลสำเร็จ ${res.importedCount} Templates`
        : `นำเข้าไฟล์ Excel สำเร็จ ${res.importedCount} Templates`;
      addToast(res.failedFiles > 0 ? `${baseMsg} (ข้าม ${res.failedFiles} ไฟล์)` : baseMsg, res.failedFiles > 0 ? 'warning' : 'success');
    },
    [templates, storeCode, storeName, addToast],
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (e.key === 'Escape') {
        setShortcutsOpen(false);
        setHistoryOpen(false);
        setExportModal((m) => ({ ...m, open: false }));
        setPresetsOpen(false);
        setParOpen(false);
        setConfirmState((c) => ({ ...c, open: false }));
        return;
      }
      if (typing) return;
      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen(true);
      } else if (e.key === '/' && hasData && activeTab === 'matrix') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, hasData, activeTab]);

  // Global drag-and-drop overlay
  useEffect(() => {
    const onDragEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      e.preventDefault();
      dragDepthRef.current++;
      setDragOverlay(true);
    };
    const onDragOver = (e: DragEvent) => {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      e.preventDefault();
    };
    const onDragLeave = (e: DragEvent) => {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) setDragOverlay(false);
    };
    const onDrop = (e: DragEvent) => {
      if (!e.dataTransfer?.files?.length) return;
      e.preventDefault();
      dragDepthRef.current = 0;
      setDragOverlay(false);
      void handleImportFiles(e.dataTransfer.files);
    };
    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [handleImportFiles]);

  const storeInfoText = useMemo(() => {
    if (!hasData) return 'ยังไม่ได้โหลดไฟล์ · อัปโหลด Excel (.xlsx) หรือ JSON เพื่อเริ่มต้น';
    const ref = templates.find((t) => t.days.length >= 7) || templates[0];
    const dStart = ref?.days?.[0]?.date || '';
    const dEnd = ref?.days?.[ref.days.length - 1]?.date || '';
    const dateRange = dStart && dEnd ? ` · ${dStart.slice(0, 5)}–${dEnd}` : '';
    const label = [storeCode ? `Code Sun: ${storeCode}` : '', storeName].filter(Boolean).join(' · ');
    return (label || `${templates.length} Templates`) + dateRange;
  }, [hasData, templates, storeCode, storeName]);

  const mutateTemplate = (tplId: string, updater: (tpl: OrderTemplate) => OrderTemplate) => {
    setTemplates((prev) => prev.map((t) => (t.id === tplId ? updater(t) : t)));
  };

  const handleUpdateQty = (tplId: string, skuCode: string, dayIdx: number, val: number) => {
    mutateTemplate(tplId, (tpl) => ({
      ...tpl,
      items: tpl.items.map((it) => {
        if (it.c !== skuCode) return it;
        const q = [...it.q];
        q[dayIdx] = val;
        return { ...it, q };
      }),
    }));
  };

  const handleCopyPrevDay = (tplId: string, dayIdx: number) => {
    if (dayIdx <= 0) return;
    pushHistory();
    mutateTemplate(tplId, (tpl) => ({
      ...tpl,
      items: tpl.items.map((it) => {
        const q = [...it.q];
        q[dayIdx] = Number(q[dayIdx - 1]) || 0;
        return { ...it, q };
      }),
    }));
    addToast('คัดลอกยอดจากวันก่อนหน้าเรียบร้อยแล้ว', 'success');
  };

  const handleFillRowWeek = (tplId: string, skuCode: string) => {
    pushHistory();
    mutateTemplate(tplId, (tpl) => ({
      ...tpl,
      items: tpl.items.map((it) => {
        if (it.c !== skuCode) return it;
        const firstVal = it.q.find((v) => v > 0) || it.m || 1;
        return { ...it, q: tpl.days.map(() => firstVal) };
      }),
    }));
  };

  const handleClearRow = (tplId: string, skuCode: string) => {
    pushHistory();
    mutateTemplate(tplId, (tpl) => ({
      ...tpl,
      items: tpl.items.map((it) => (it.c === skuCode ? { ...it, q: tpl.days.map(() => 0) } : it)),
    }));
  };

  const handleAutoRound = () => {
    if (!activeTemplate) return;
    pushHistory();
    let changed = 0;
    mutateTemplate(activeTemplate.id, (tpl) => ({
      ...tpl,
      items: tpl.items.map((it) => {
        if (it.m <= 1) return it;
        const q = it.q.map((v) => {
          if (v > 0 && v % it.m !== 0) {
            changed++;
            return roundUpToMultiple(v, it.m);
          }
          return v;
        });
        return { ...it, q };
      }),
    }));
    addToast(changed > 0 ? `ปัดยอดขึ้นตาม Multiple แล้ว ${changed} ช่อง` : 'ยอดทั้งหมดลงตัวกับ Multiple แล้ว', 'success');
  };

  const handleClearTemplate = () => {
    if (!activeTemplate) return;
    setConfirmState({
      open: true,
      title: `ล้างยอดสั่งซื้อทั้งหมดใน ${activeTemplate.id}?`,
      message: 'ตัวเลขทั้งหมดจะถูกเปลี่ยนเป็น 0 แต่คุณยังกด Ctrl+Z เพื่อย้อนกลับได้',
      confirmLabel: 'ล้างยอดเป็น 0',
      cancelLabel: 'เก็บยอดเดิมไว้',
      onConfirm: () => {
        setConfirmState((c) => ({ ...c, open: false }));
        pushHistory();
        mutateTemplate(activeTemplate.id, (tpl) => ({
          ...tpl,
          items: tpl.items.map((it) => ({ ...it, q: tpl.days.map(() => 0) })),
        }));
        addToast(`ล้างจำนวนใน ${activeTemplate.id} แล้ว`, 'success');
      },
    });
  };

  const handleSavePreset = (name: string) => {
    if (!activeTemplate) return;
    const items: Record<string, number[]> = {};
    activeTemplate.items.forEach((it) => {
      if (itemTotal(it) > 0) items[it.c] = [...it.q];
    });
    const next: OrderPreset[] = [
      {
        id: `${Date.now()}`,
        name,
        templateId: activeTemplate.id,
        createdAt: new Date().toLocaleDateString('th-TH'),
        items,
      },
      ...presets,
    ];
    setPresets(next);
    void savePresetsToDb(next);
    addToast(`บันทึกชุดสั่ง "${name}" แล้ว`, 'success');
  };

  const handleLoadPreset = (preset: OrderPreset) => {
    if (!activeTemplate) return;
    pushHistory();
    mutateTemplate(activeTemplate.id, (tpl) => ({
      ...tpl,
      items: tpl.items.map((it) => {
        const saved = preset.items[it.c];
        if (!saved) return it;
        return { ...it, q: tpl.days.map((_, i) => Number(saved[i]) || 0) };
      }),
    }));
    setPresetsOpen(false);
    addToast(`โหลดชุดสั่ง "${preset.name}" เรียบร้อยแล้ว`, 'success');
  };

  const handleDeletePreset = (id: string) => {
    const next = presets.filter((p) => p.id !== id);
    setPresets(next);
    void savePresetsToDb(next);
  };

  const handleUpdatePar = (code: string, patch: Partial<ParEntry>) => {
    setParMap((prev) => {
      const next = { ...prev, [code]: { par: prev[code]?.par ?? 0, onHand: prev[code]?.onHand ?? 0, ...patch } };
      void saveParMapToDb(next);
      return next;
    });
  };

  const handleApplyPar = (dayIdx: number) => {
    if (!activeTemplate) return;
    pushHistory();
    let applied = 0;
    mutateTemplate(activeTemplate.id, (tpl) => ({
      ...tpl,
      items: tpl.items.map((it) => {
        const entry = parMap[it.c];
        if (!entry) return it;
        const sug = calcSuggestedQty(entry.par, entry.onHand, it.m);
        if (sug <= 0) return it;
        applied++;
        const q = [...it.q];
        q[dayIdx] = sug;
        return { ...it, q };
      }),
    }));
    setParOpen(false);
    addToast(`นำยอดแนะนำจาก Par Level ลงตารางแล้ว (${applied} รายการ)`, 'success');
  };

  const handleSaveSnapshot = (label: string) => {
    const orderedSkus = templates.reduce((s, t) => s + t.items.filter((it) => itemTotal(it) > 0).length, 0);
    const totalUnits = templates.reduce((s, t) => s + t.items.reduce((a, it) => a + itemTotal(it), 0), 0);
    const snap: OrderSnapshot = {
      id: `${Date.now()}`,
      label,
      createdAt: new Date().toLocaleString('th-TH', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }),
      totalUnits,
      orderedSkus,
      templates: JSON.parse(JSON.stringify(templates)),
    };
    const next = [snap, ...snapshots].slice(0, 5);
    setSnapshots(next);
    void saveSnapshotsToDb(next).then((ok) => {
      addToast(ok ? `บันทึก Snapshot "${label}" แล้ว` : 'พื้นที่จัดเก็บ IndexedDB เต็ม กรุณาลบ Snapshot เก่า', ok ? 'success' : 'warning');
    });
  };

  const handleRestoreSnapshot = (snap: OrderSnapshot) => {
    pushHistory();
    setTemplates(JSON.parse(JSON.stringify(snap.templates)));
    setHistoryOpen(false);
    addToast(`กู้คืน Snapshot "${snap.label}" แล้ว`, 'success');
  };

  const handleDeleteSnapshot = (id: string) => {
    const next = snapshots.filter((s) => s.id !== id);
    void saveSnapshotsToDb(next);
    setSnapshots(next);
  };

  const preFlightReport = useMemo(() => {
    const scope = exportModal.mode === 'current' ? (activeTemplate ? [activeTemplate] : []) : templates;
    return runPreFlightValidation(scope);
  }, [exportModal.mode, templates, activeTemplate]);

  const handleClearAllData = () => {
    if (!hasData) {
      addToast('ระบบอยู่ในหน้าเปล่าอยู่แล้ว', 'info');
      return;
    }
    setConfirmState({
      open: true,
      title: 'ล้างข้อมูลใบสั่งซื้อทั้งหมด?',
      message: 'ไฟล์ต้นฉบับและ Draft ในเครื่องจะถูกลบออกทั้งหมดเพื่อกลับสู่หน้าเริ่มต้น',
      confirmLabel: 'ล้างข้อมูลทั้งหมด',
      cancelLabel: 'เก็บข้อมูลไว้',
      onConfirm: () => {
        setConfirmState((c) => ({ ...c, open: false }));
        setTemplates([]);
        setStoreCode('');
        setStoreName('');
        setActiveTemplateId('');
        setUndoStack([]);
        setRedoStack([]);
        clearOrderState();
        void clearDraftDb();
        clearOriginalWorkbookCache();
        setLastSavedAt(null);
        setActiveTab('matrix');
        addToast('ล้างข้อมูลทั้งหมดและกลับสู่หน้าเปล่าแล้ว', 'success');
      },
    });
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.json"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) void handleImportFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <Header
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        storeInfo={storeInfoText}
        hasData={hasData}
        dark={dark}
        isOnline={isOnline}
        lastSavedAt={lastSavedAt}
        onToggleTheme={() => setDark((d) => !d)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onQuickExport={() => {
          if (!activeTemplate) return;
          setExportModal({ open: true, mode: 'current' });
        }}
      />

      <main className="flex-1 min-h-0 w-full px-2 sm:px-3 py-1.5 flex flex-col overflow-y-auto">
        {activeTab === 'matrix' &&
          (!hasData || !activeTemplate ? (
            <EmptyState
              onPickFiles={() => fileInputRef.current?.click()}
              onDropFiles={(files) => void handleImportFiles(files)}
            />
          ) : (
            <MatrixView
              templates={templates}
              activeTemplate={activeTemplate}
              onSelectTemplate={setActiveTemplateId}
              compactMode={compactMode}
              onToggleCompact={() => {
                setCompactMode((v) => {
                  saveJsonPref('compact', !v);
                  return !v;
                });
              }}
              showGroup={colPrefs.group}
              showNote={colPrefs.note}
              onToggleGroup={() => {
                setColPrefs((prev) => {
                  const next = { ...prev, group: !prev.group };
                  saveJsonPref('cols', next);
                  return next;
                });
              }}
              onToggleNote={() => {
                setColPrefs((prev) => {
                  const next = { ...prev, note: !prev.note };
                  saveJsonPref('cols', next);
                  return next;
                });
              }}
              canUndo={undoStack.length > 0}
              canRedo={redoStack.length > 0}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onAutoRound={handleAutoRound}
              onClearTemplate={handleClearTemplate}
              onOpenPresets={() => setPresetsOpen(true)}
              onOpenPar={() => setParOpen(true)}
              onOpenHistory={() => setHistoryOpen(true)}
              onUpdateQty={handleUpdateQty}
              onCopyPrevDay={handleCopyPrevDay}
              onFillRowWeek={handleFillRowWeek}
              onClearRow={handleClearRow}
              searchInputRef={searchInputRef}
            />
          ))}

        {activeTab === 'dashboard' && (
          <Suspense
            fallback={
              <div className="flex-1 flex items-center justify-center py-20 text-sm text-zinc-500 dark:text-slate-400">
                กำลังโหลดแดชบอร์ด...
              </div>
            }
          >
            <DashboardView
              templates={templates}
              onJumpToTemplate={(tplId) => {
                setActiveTemplateId(tplId);
                setActiveTab('matrix');
              }}
            />
          </Suspense>
        )}

        {activeTab === 'export' && (
          <ExportView
            hasData={hasData}
            storeCode={storeCode}
            storeName={storeName}
            templates={templates}
            onExportCurrentXlsx={() => {
              if (!activeTemplate) return;
              setExportModal({ open: true, mode: 'current' });
            }}
            onExportAllXlsx={() => {
              if (!hasData) return;
              setExportModal({ open: true, mode: 'all' });
            }}
            onExportSeparateXlsx={() => {
              if (!hasData) return;
              setExportModal({ open: true, mode: 'separate' });
            }}
            onExportZipForD365={() => {
              if (!hasData) return;
              setExportModal({ open: true, mode: 'zip' });
            }}
            onExportCsv={() => {
              const fname = exportOrderedCsv(templates, storeCode);
              addToast(`ส่งออก ${fname} เรียบร้อยแล้ว`, 'success');
            }}
            onExportJson={() => {
              const fname = exportJsonBackup(templates, storeCode, storeName);
              addToast(`สำรองข้อมูล ${fname} เรียบร้อยแล้ว`, 'success');
            }}
            onPickFiles={() => fileInputRef.current?.click()}
            onClearAll={handleClearAllData}
          />
        )}

      </main>

      {dragOverlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-teal-950/60 backdrop-blur-sm pointer-events-none p-6">
          <div className="w-full max-w-lg rounded-3xl border-2 border-dashed border-teal-300 bg-white dark:bg-[#131b26] p-10 text-center shadow-2xl">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center mb-4">
              <UploadCloud className="w-8 h-8" />
            </div>
            <div className="text-xl font-bold text-zinc-900 dark:text-zinc-100">วางไฟล์เพื่อนำเข้าทันที</div>
            <div className="text-sm text-zinc-500 mt-1">รองรับ .xlsx, .xls และ .json (หลายไฟล์พร้อมกัน)</div>
          </div>
        </div>
      )}

      <PresetsModal
        open={presetsOpen}
        template={activeTemplate}
        presets={presets}
        onClose={() => setPresetsOpen(false)}
        onSavePreset={handleSavePreset}
        onLoadPreset={handleLoadPreset}
        onDeletePreset={handleDeletePreset}
      />
      <ParModal
        open={parOpen}
        template={activeTemplate}
        parMap={parMap}
        onClose={() => setParOpen(false)}
        onUpdatePar={handleUpdatePar}
        onApplyPar={handleApplyPar}
      />
      <HistoryModal
        open={historyOpen}
        snapshots={snapshots}
        onClose={() => setHistoryOpen(false)}
        onSaveSnapshot={handleSaveSnapshot}
        onRestoreSnapshot={handleRestoreSnapshot}
        onDeleteSnapshot={handleDeleteSnapshot}
      />
      <ExportSummaryModal
        open={exportModal.open}
        title={
          exportModal.mode === 'zip'
            ? 'ตรวจ Pre-Flight ก่อนดาวน์โหลด ZIP (D365FO)'
            : exportModal.mode === 'separate'
              ? 'สรุปก่อนส่งออกแยกทุกไฟล์ (D365FO)'
              : exportModal.mode === 'all'
                ? 'สรุปก่อนส่งออกรวมทุก Template (.xlsx)'
                : `สรุปก่อนส่งออก ${activeTemplate?.id || ''} (.xlsx)`
        }
        confirmLabel={exportModal.mode === 'zip' ? 'ยืนยันดาวน์โหลด ZIP' : exportModal.mode === 'separate' ? 'ยืนยันส่งออกแยกไฟล์' : 'ยืนยันส่งออก Excel'}
        report={preFlightReport}
        onClose={() => setExportModal((m) => ({ ...m, open: false }))}
        onConfirmExport={() => {
          setExportModal((m) => ({ ...m, open: false }));
          if (exportModal.mode === 'zip') {
            void exportAllAsZipForD365FO(templates, storeCode, storeName).then((res) => {
              addToast(
                res.allPreserved
                  ? `ดาวน์โหลด ${res.fileName} ครบ ${res.count} ไฟล์ (พร้อมนำเข้า D365FO)`
                  : `ดาวน์โหลด ${res.fileName} แล้ว (ขาดไฟล์ต้นฉบับ ${res.missingOriginalCount} ไฟล์)`,
                res.allPreserved ? 'success' : 'warning',
              );
            });
          } else if (exportModal.mode === 'separate') {
            void exportSeparateTemplatesXlsx(templates, storeCode, storeName).then((res) => {
              addToast(
                res.allPreserved
                  ? `ส่งออกแยกครบ ${res.count} ไฟล์ตามชื่อต้นฉบับ (พร้อมนำเข้า D365FO)`
                  : `ส่งออกแยก ${res.count} ไฟล์แล้ว (บางไฟล์ไม่พบต้นฉบับใน IndexedDB)`,
                res.allPreserved ? 'success' : 'warning',
              );
            });
          } else if (exportModal.mode === 'all') {
            const res = exportAllTemplatesXlsx(templates, storeCode, storeName);
            addToast(
              res.preservedOriginal
                ? `ส่งออก ${res.fileName} (คงโครงสร้าง D365FO ต้นฉบับครบถ้วน)`
                : `ส่งออก ${res.fileName} (ไม่พบไฟล์ต้นฉบับ แนะนำอัปโหลด .xlsx ใหม่ก่อนส่งออก D365FO)`,
              res.preservedOriginal ? 'success' : 'warning',
            );
          } else if (activeTemplate) {
            const res = exportTemplateXlsx(activeTemplate, storeCode, storeName);
            addToast(
              res.preservedOriginal
                ? `ส่งออก ${res.fileName} (คงโครงสร้าง D365FO ต้นฉบับครบถ้วน)`
                : `ส่งออก ${res.fileName} (ไม่พบไฟล์ต้นฉบับในเซสชันนี้ แนะนำอัปโหลด .xlsx ใหม่ก่อนส่งออก D365FO)`,
              res.preservedOriginal ? 'success' : 'warning',
            );
          }
        }}
      />
      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        cancelLabel={confirmState.cancelLabel}
        onCancel={() => setConfirmState((c) => ({ ...c, open: false }))}
        onConfirm={confirmState.onConfirm}
      />
      <UpdateBanner />
      <ToastContainer toasts={toasts} />
    </div>
  );
}
