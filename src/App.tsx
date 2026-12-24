import { UploadCloud } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { applyQuantityPatches, type QuantityPatch } from './application/setQuantities';
import { CommandCheatsheetRail, type RecentCommandItem } from './components/CommandCheatsheetRail';
import { CommandDialog, type CommandFilterPayload, type CommandPreviewTarget } from './components/CommandDialog';
import { EmptyState } from './components/EmptyState';
import { ExportView } from './components/ExportView';
import { Header } from './components/Header';
import { MatrixView } from './components/MatrixView';
import { BootSplashScreen } from './components/BootSplashScreen';
import { ImportStepScreen } from './components/ImportStepScreen';
import { ModeSelectScreen } from './components/ModeSelectScreen';
import { ConfirmModal, ExportSummaryModal, HistoryModal, ParModal, PresetsModal, ShortcutsModal } from './components/Modals';
import { ToastContainer } from './components/Toast';
import { UpdateBanner } from './components/UpdateBanner';
import type { InterfaceMode, OrderPreset, OrderSnapshot, OrderTemplate, ParEntry, TabKey, ToastMessage, ToastType } from './types/order';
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
import { isCommandPaletteEnabled } from './utils/featureFlags';
import { calcSuggestedQty, itemTotal, roundUpToMultiple, sortTemplates } from './utils/orderMath';
import {
  clearOrderState,
  loadJsonPref,
  loadOrderState,
  loadParMap,
  loadPresets,
  loadSnapshots,
  saveJsonPref,
} from './utils/storage';
import { runPreFlightValidation } from './validators/preFlight';

const MAX_HISTORY = 30;

export default function App() {
  const initial = useMemo(() => loadOrderState(), []);
  const commandPaletteEnabled = useMemo(() => isCommandPaletteEnabled(), []);
  const [templates, setTemplates] = useState<OrderTemplate[]>(initial?.templates ?? []);
  const [storeCode, setStoreCode] = useState<string>(initial?.storeCode ?? '');
  const [storeName, setStoreName] = useState<string>(initial?.storeName ?? '');
  const [activeTemplateId, setActiveTemplateId] = useState<string>(initial?.activeTemplateId ?? '');
  type AppFlowStep = 'boot' | 'import' | 'selectMode' | 'app';
  const [flowStep, setFlowStep] = useState<AppFlowStep>('boot');
  const [interfaceMode, setInterfaceMode] = useState<InterfaceMode>('graphic');
  const [activeTab, setActiveTab] = useState<TabKey>(() => (initial?.templates?.length ? 'matrix' : 'import'));
  const syncChannelRef = useRef<BroadcastChannel | null>(null);
  const syncSourceIdRef = useRef<string>(`tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  const skipNextBroadcastRef = useRef(false);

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
  const [commandOpen, setCommandOpen] = useState(false);
  const [showCheatsheetRail, setShowCheatsheetRail] = useState(false);
  const [recentCommands, setRecentCommands] = useState<RecentCommandItem[]>([]);
  const [cmdPreview, setCmdPreview] = useState<CommandPreviewTarget | null>(null);
  const [cmdFlashCells, setCmdFlashCells] = useState<string[]>([]);
  const [externalFilter, setExternalFilter] = useState<(CommandFilterPayload & { seq: number }) | null>(null);
  const [externalJumpSku, setExternalJumpSku] = useState<{ sku: string; seq: number } | null>(null);
  const [externalPageNav, setExternalPageNav] = useState<{ direction: 'next' | 'prev'; seq: number } | null>(null);
  const [mouseBlockedNotice, setMouseBlockedNotice] = useState(false);
  const flashTimerRef = useRef<number | null>(null);
  const mouseNoticeTimerRef = useRef<number | null>(null);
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
  const isOrderMode = flowStep === 'app' && interfaceMode === 'cryptic' && commandPaletteEnabled;

  // Keep commandOpen aligned with interfaceMode
  useEffect(() => {
    setCommandOpen(interfaceMode === 'cryptic');
    if (interfaceMode !== 'cryptic') setCmdPreview(null);
  }, [interfaceMode]);

  // 100% Keyboard-Only Lock during Order Terminal Mode: intercept & block all mouse interactions
  useEffect(() => {
    if (!isOrderMode) {
      setMouseBlockedNotice(false);
      return;
    }
    setToasts([]);
    const blockMouse = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      setMouseBlockedNotice(true);
      if (mouseNoticeTimerRef.current) window.clearTimeout(mouseNoticeTimerRef.current);
      mouseNoticeTimerRef.current = window.setTimeout(() => setMouseBlockedNotice(false), 1600);
    };
    const events = ['mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'wheel'];
    events.forEach((ev) => window.addEventListener(ev, blockMouse, { capture: true, passive: false }));
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, blockMouse, { capture: true }));
    };
  }, [isOrderMode]);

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
    document.documentElement.classList.add('dark');
  }, []);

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

  // Real-time cross-tab sync between Graphic Mode and Cryptic Mode tabs
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel('store-order-sync-v1');
    syncChannelRef.current = ch;
    ch.onmessage = (ev: MessageEvent) => {
      const msg = ev.data;
      if (!msg || msg.sourceId === syncSourceIdRef.current) return;
      if (msg.type === 'SYNC_STATE' && Array.isArray(msg.templates)) {
        skipNextBroadcastRef.current = true;
        setTemplates(msg.templates);
        setStoreCode(msg.storeCode || '');
        setStoreName(msg.storeName || '');
        if (msg.activeTemplateId) setActiveTemplateId(msg.activeTemplateId);
      }
    };
    return () => {
      ch.close();
      syncChannelRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!dbReady || !syncChannelRef.current) return;
    if (skipNextBroadcastRef.current) {
      skipNextBroadcastRef.current = false;
      return;
    }
    syncChannelRef.current.postMessage({
      type: 'SYNC_STATE',
      sourceId: syncSourceIdRef.current,
      storeCode,
      storeName,
      activeTemplateId,
      templates,
    });
  }, [dbReady, templates, storeCode, storeName, activeTemplateId]);

  const pushHistory = useCallback(() => {
    setUndoStack((prev) => [...prev.slice(-(MAX_HISTORY - 1)), JSON.parse(JSON.stringify(templates))]);
    setRedoStack([]);
  }, [templates]);

  const setQuantities = useCallback(
    (patches: QuantityPatch[], opts?: { recordHistory?: boolean; toastMessage?: string }) => {
      if (patches.length === 0) return;
      if (opts?.recordHistory) {
        pushHistory();
      }
      setTemplates((prev) => applyQuantityPatches(prev, patches));
      if (opts?.toastMessage) {
        addToast(opts.toastMessage, 'success');
      }
    },
    [pushHistory, addToast],
  );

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
      setFlowStep((prev) => (prev === 'import' ? 'selectMode' : prev));
      const baseMsg = res.isJsonReplace
        ? `นำเข้าข้อมูลสำเร็จ ${res.importedCount} Templates`
        : `นำเข้าไฟล์ Excel สำเร็จ ${res.importedCount} Templates`;
      addToast(res.failedFiles > 0 ? `${baseMsg} (ข้าม ${res.failedFiles} ไฟล์)` : baseMsg, res.failedFiles > 0 ? 'warning' : 'success');
    },
    [templates, storeCode, storeName, addToast],
  );

  // Global keyboard shortcuts (layout-independent via KeyboardEvent.code)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      const mod = e.ctrlKey || e.metaKey;

      if (mod && (e.code === 'KeyK' || e.key.toLowerCase() === 'k') && flowStep === 'app' && commandPaletteEnabled && hasData && activeTab === 'matrix') {
        e.preventDefault();
        e.stopPropagation();
        setShortcutsOpen(false);
        setHistoryOpen(false);
        setPresetsOpen(false);
        setParOpen(false);
        setExportModal((m) => ({ ...m, open: false }));
        setConfirmState((c) => ({ ...c, open: false }));
        setInterfaceMode((m) => {
          const next: InterfaceMode = m === 'cryptic' ? 'graphic' : 'cryptic';
          if (next === 'cryptic') setActiveTab('matrix');
          else setCmdPreview(null);
          return next;
        });
        return;
      }
      if (mod && e.code === 'KeyE' && hasData) {
        e.preventDefault();
        setCommandOpen(false);
        setShortcutsOpen(false);
        setHistoryOpen(false);
        setPresetsOpen(false);
        setParOpen(false);
        setConfirmState((c) => ({ ...c, open: false }));
        setExportModal({ open: true, mode: 'zip' });
        return;
      }
      if (mod && e.code === 'KeyZ' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (mod && (e.code === 'KeyY' || (e.shiftKey && e.code === 'KeyZ'))) {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (e.code === 'Escape' || e.key === 'Escape') {
        if (isOrderMode) return;
        setShortcutsOpen(false);
        setHistoryOpen(false);
        setExportModal((m) => ({ ...m, open: false }));
        setPresetsOpen(false);
        setParOpen(false);
        setConfirmState((c) => ({ ...c, open: false }));
        return;
      }

      const tag = document.activeElement?.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (typing || commandOpen) return;

      if (e.key === '?' || (e.code === 'Slash' && e.shiftKey)) {
        e.preventDefault();
        setShortcutsOpen(true);
      } else if ((e.key === '/' || (e.code === 'Slash' && !e.shiftKey)) && hasData && activeTab === 'matrix') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if (
        (e.code === 'BracketLeft' || e.code === 'BracketRight') &&
        hasData &&
        activeTab === 'matrix' &&
        templates.length > 1
      ) {
        e.preventDefault();
        const ordered = sortTemplates(templates);
        const curIdx = ordered.findIndex((t) => t.id === (activeTemplate?.id || ''));
        if (curIdx !== -1) {
          const nextIdx =
            e.code === 'BracketRight'
              ? (curIdx + 1) % ordered.length
              : (curIdx - 1 + ordered.length) % ordered.length;
          setActiveTemplateId(ordered[nextIdx].id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleUndo, handleRedo, hasData, activeTab, flowStep, commandPaletteEnabled, commandOpen, isOrderMode, templates, activeTemplate]);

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

  const handleCopyPrevDay = (tplId: string, dayIdx: number) => {
    if (dayIdx <= 0) return;
    const tpl = templates.find((t) => t.id === tplId);
    if (!tpl) return;
    const patches: QuantityPatch[] = tpl.items.map((it) => ({
      tplId,
      skuCode: it.c,
      dayIdx,
      qty: Number(it.q[dayIdx - 1]) || 0,
    }));
    setQuantities(patches, { recordHistory: true, toastMessage: 'คัดลอกยอดจากวันก่อนหน้าเรียบร้อยแล้ว' });
  };

  const handleFillRowWeek = (tplId: string, skuCode: string) => {
    const tpl = templates.find((t) => t.id === tplId);
    const it = tpl?.items.find((x) => x.c === skuCode);
    if (!tpl || !it) return;
    const firstVal = it.q.find((v) => v > 0) || it.m || 1;
    const patches: QuantityPatch[] = tpl.days.map((_, dayIdx) => ({
      tplId,
      skuCode,
      dayIdx,
      qty: firstVal,
    }));
    setQuantities(patches, { recordHistory: true });
  };

  const handleClearRow = (tplId: string, skuCode: string) => {
    const tpl = templates.find((t) => t.id === tplId);
    if (!tpl) return;
    const patches: QuantityPatch[] = tpl.days.map((_, dayIdx) => ({
      tplId,
      skuCode,
      dayIdx,
      qty: 0,
    }));
    setQuantities(patches, { recordHistory: true });
  };

  const handleAutoRound = () => {
    if (!activeTemplate) return;
    const patches: QuantityPatch[] = [];
    activeTemplate.items.forEach((it) => {
      if (it.m <= 1) return;
      it.q.forEach((v, dayIdx) => {
        if (v > 0 && v % it.m !== 0) {
          patches.push({
            tplId: activeTemplate.id,
            skuCode: it.c,
            dayIdx,
            qty: roundUpToMultiple(v, it.m),
          });
        }
      });
    });
    if (patches.length === 0) {
      addToast('ยอดทั้งหมดลงตัวกับ Multiple แล้ว', 'success');
      return;
    }
    setQuantities(patches, {
      recordHistory: true,
      toastMessage: `ปัดยอดขึ้นตาม Multiple แล้ว ${patches.length} ช่อง`,
    });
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
        const patches: QuantityPatch[] = [];
        activeTemplate.items.forEach((it) => {
          activeTemplate.days.forEach((_, dayIdx) => {
            if (it.q[dayIdx] !== 0) {
              patches.push({ tplId: activeTemplate.id, skuCode: it.c, dayIdx, qty: 0 });
            }
          });
        });
        if (patches.length > 0) {
          setQuantities(patches, {
            recordHistory: true,
            toastMessage: `ล้างจำนวนใน ${activeTemplate.id} แล้ว`,
          });
        } else {
          addToast(`ยอดใน ${activeTemplate.id} เป็น 0 อยู่แล้ว`, 'info');
        }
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
    const patches: QuantityPatch[] = [];
    activeTemplate.items.forEach((it) => {
      const saved = preset.items[it.c];
      if (!saved) return;
      activeTemplate.days.forEach((_, dayIdx) => {
        patches.push({
          tplId: activeTemplate.id,
          skuCode: it.c,
          dayIdx,
          qty: Number(saved[dayIdx]) || 0,
        });
      });
    });
    setQuantities(patches, {
      recordHistory: true,
      toastMessage: `โหลดชุดสั่ง "${preset.name}" เรียบร้อยแล้ว`,
    });
    setPresetsOpen(false);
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
    const patches: QuantityPatch[] = [];
    activeTemplate.items.forEach((it) => {
      const entry = parMap[it.c];
      if (!entry) return;
      const sug = calcSuggestedQty(entry.par, entry.onHand, it.m);
      if (sug <= 0) return;
      patches.push({ tplId: activeTemplate.id, skuCode: it.c, dayIdx, qty: sug });
    });
    setQuantities(patches, {
      recordHistory: true,
      toastMessage: `นำยอดแนะนำจาก Par Level ลงตารางแล้ว (${patches.length} รายการ)`,
    });
    setParOpen(false);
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

  const sharedFileInput = (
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
  );

  if (flowStep === 'boot') {
    return (
      <BootSplashScreen
        dbReady={dbReady}
        onComplete={() => setFlowStep('import')}
      />
    );
  }

  if (flowStep === 'import') {
    return (
      <>
        {sharedFileInput}
        <ImportStepScreen
          templates={templates}
          storeInfo={storeInfoText}
          onPickFiles={() => fileInputRef.current?.click()}
          onDropFiles={(files) => void handleImportFiles(files)}
          onContinueWithExisting={() => setFlowStep('selectMode')}
        />
        <ToastContainer toasts={toasts} />
      </>
    );
  }

  if (flowStep === 'selectMode') {
    const orderedSkus = templates.reduce(
      (sum, tpl) => sum + tpl.items.filter((it) => itemTotal(it) > 0).length,
      0,
    );
    return (
      <>
        {sharedFileInput}
        <ModeSelectScreen
          templateCount={templates.length}
          orderedSkus={orderedSkus}
          storeInfo={storeInfoText}
          onBackToImport={() => setFlowStep('import')}
          onSelectMode={(mode) => {
            setInterfaceMode(mode);
            setActiveTab('matrix');
            setFlowStep('app');
          }}
        />
        <ToastContainer toasts={toasts} />
      </>
    );
  }

  return (
    <div className={`h-[100dvh] flex flex-col overflow-hidden print:h-auto print:overflow-visible ${isOrderMode ? "amadeus-terminal" : ""}`}>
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

      {!isOrderMode && (
        <Header
          activeTab={activeTab}
          onChangeTab={(tab) => {
            if (tab !== 'matrix') {
              setCommandOpen(false);
              setCmdPreview(null);
            }
            setActiveTab(tab);
          }}
          storeInfo={storeInfoText}
          hasData={hasData}
          isOnline={isOnline}
          lastSavedAt={lastSavedAt}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          onQuickExport={() => {
            if (!hasData) return;
            setExportModal({ open: true, mode: 'zip' });
          }}
          onSwitchToCryptic={() => {
            setActiveTab('matrix');
            setInterfaceMode('cryptic');
          }}
        />
      )}

      <div className="flex-1 min-h-0 flex overflow-hidden print:block print:overflow-visible">
        <main className="flex-1 min-w-0 min-h-0 px-2 sm:px-3 py-1.5 flex flex-col overflow-y-auto print:h-auto print:overflow-visible">
        {activeTab === 'matrix' &&
          (!hasData || !activeTemplate ? (
            isOrderMode ? (
              <div className="flex-1 flex items-center justify-center bg-[#000000] text-[#a1a1a1] font-mono p-6 select-none">
                <div className="max-w-xl w-full space-y-3 text-[13px] border-l-2 border-[#333333] pl-5">
                  <div className="text-white font-bold tracking-wide">
                    RP/NO-FILE · D365FO:LOCK · READY
                  </div>
                  <p className="text-[#8a8a8a] leading-relaxed">
                    ยังไม่มีไฟล์ ExportSO (.xlsx) ในเครื่อง พิมพ์คำสั่งด้านล่างเพื่อเริ่มต้น:
                  </p>
                  <div className="space-y-1 text-[12px] pt-1">
                    <div><span className="text-white font-bold">imp</span> <span className="text-[#737373]">— เปิดหน้าต่างเลือกไฟล์ ExportSO (.xlsx)</span></div>
                    <div><span className="text-white font-bold">gui</span> <span className="text-[#737373]">— สลับไป Graphic Mode (หรือกด ⌘/Ctrl+K)</span></div>
                    <div><span className="text-white font-bold">?</span> <span className="text-[#737373]">— เปิดโพยคำสั่งทั้งหมด</span></div>
                  </div>
                </div>
              </div>
            ) : (
              <EmptyState
                onPickFiles={() => fileInputRef.current?.click()}
                onDropFiles={(files) => void handleImportFiles(files)}
              />
            )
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
              onSetQuantities={setQuantities}
              onCopyPrevDay={handleCopyPrevDay}
              onFillRowWeek={handleFillRowWeek}
              onClearRow={handleClearRow}
              commandPaletteEnabled={commandPaletteEnabled}
              commandOpen={commandOpen}
              onOpenCommandPalette={() => setCommandOpen((o) => !o)}
              searchInputRef={searchInputRef}
              cmdPreview={cmdPreview}
              cmdFlashCells={cmdFlashCells}
              externalFilter={externalFilter}
              externalJumpSku={externalJumpSku}
              externalPageNav={externalPageNav}
            />
          ))}

        {activeTab === 'import' && (
          <EmptyState
            onPickFiles={() => fileInputRef.current?.click()}
            onDropFiles={(files) => void handleImportFiles(files)}
          />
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

        {isOrderMode && showCheatsheetRail && (
          <CommandCheatsheetRail recentCommands={recentCommands} />
        )}
      </div>

      {commandPaletteEnabled && interfaceMode === 'cryptic' && (
        <CommandDialog
          open={isOrderMode}
          mouseBlockedNotice={mouseBlockedNotice}
          onJumpLine={(item) => setExternalJumpSku({ sku: item.c, seq: Date.now() })}
          onPageNav={(direction) => setExternalPageNav({ direction, seq: Date.now() })}
          cheatsheetOpen={showCheatsheetRail}
          onCloseCheatsheetRail={() => setShowCheatsheetRail(false)}
          onToggleCheatsheetRail={() => setShowCheatsheetRail((v) => !v)}
          onRecordCommand={(entry) =>
            setRecentCommands((prev) => [entry, ...prev].slice(0, 6))
          }
          template={activeTemplate}
          templates={templates}
          onClose={() => {
            setInterfaceMode('graphic');
            setCmdPreview(null);
          }}
          onSwitchToGraphic={() => {
            setInterfaceMode('graphic');
            setCmdPreview(null);
          }}
          onImportFiles={() => fileInputRef.current?.click()}
          onPreviewChange={setCmdPreview}
          onApplyOperations={(operations) => {
            if (!activeTemplate || operations.length === 0) return;
            const patches: QuantityPatch[] = [];
            const flashKeys: string[] = [];
            for (const op of operations) {
              for (const upd of op.dayUpdates) {
                patches.push({
                  tplId: activeTemplate.id,
                  skuCode: op.item.c,
                  dayIdx: upd.dayIdx,
                  qty: upd.qty,
                });
                flashKeys.push(`${activeTemplate.id}-${op.item.c}-${upd.dayIdx}`);
              }
            }
            const toastMsg =
              operations.length === 1
                ? `ตั้งค่า L${operations[0].item.l} ${operations[0].item.c} = ${operations[0].qtyLabel} (${operations[0].dayIndices.length} วัน) แล้ว`
                : `บันทึกชุดคำสั่ง ${operations.length} รายการ (${patches.length} ช่อง) แล้ว`;
            setQuantities(patches, { recordHistory: true, toastMessage: toastMsg });
            setCmdFlashCells(flashKeys);
            if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
            flashTimerRef.current = window.setTimeout(() => setCmdFlashCells([]), 900);
          }}
          onSwitchTemplate={(target, templateId) => {
            if (templates.length === 0) return;
            const ordered = sortTemplates(templates);
            if (target === 'id' && templateId) {
              setActiveTemplateId(templateId);
              setActiveTab('matrix');
              addToast(`สลับไปยัง Template ${templateId} แล้ว`, 'info');
              return;
            }
            const curIdx = ordered.findIndex((t) => t.id === (activeTemplate?.id || ''));
            if (curIdx !== -1) {
              const nextIdx =
                target === 'next'
                  ? (curIdx + 1) % ordered.length
                  : (curIdx - 1 + ordered.length) % ordered.length;
              setActiveTemplateId(ordered[nextIdx].id);
              setActiveTab('matrix');
              addToast(`สลับไปยัง Template ${ordered[nextIdx].id} แล้ว`, 'info');
            }
          }}
          onApplyFilter={(filter) => {
            setActiveTab('matrix');
            setExternalFilter({ ...filter, seq: Date.now() });
            addToast(filter.label, 'info');
          }}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onAutoRound={handleAutoRound}
          onTriggerExport={() => {
            if (!hasData) return;
            setExportModal({ open: true, mode: 'zip' });
          }}
        />
      )}

      {dragOverlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm pointer-events-none p-6">
          <div className="w-full max-w-lg rounded-3xl border-2 border-dashed border-emerald-500/50 bg-[#0a0a0a] p-10 text-center shadow-2xl">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mb-4">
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
      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} commandPaletteEnabled={commandPaletteEnabled} />
      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        cancelLabel={confirmState.cancelLabel}
        onCancel={() => setConfirmState((c) => ({ ...c, open: false }))}
        onConfirm={confirmState.onConfirm}
      />
      {!isOrderMode && <UpdateBanner />}
      {!isOrderMode && <ToastContainer toasts={toasts} />}
    </div>
  );
}
