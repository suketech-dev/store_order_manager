import { UploadCloud } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { QuantityPatch } from './application/setQuantities';
import { useOrderStore } from './core/useOrderStore';
import { CommandCheatsheetRail, type RecentCommandItem } from './components/CommandCheatsheetRail';
import { CmdParModule } from './modules/cmd/CmdParModule';
import { CmdPresetsModule } from './modules/cmd/CmdPresetsModule';
import { CmdHistoryModule } from './modules/cmd/CmdHistoryModule';
import { CommandDialog, type CommandFilterPayload, type CommandPreviewTarget } from './components/CommandDialog';
import { ExportView } from './components/ExportView';
import { TerminalExportView } from './components/matrix/TerminalExportView';
import { SecoTopBar, type SecoViewMode } from './components/seco/SecoTopBar';
import { SecoTabBar } from './components/seco/SecoTabBar';
import { SecoUtilityRail } from './components/seco/SecoUtilityRail';
import { MatrixView } from './components/MatrixView';
import { BootSplashScreen } from './components/BootSplashScreen';
import { HomeScreen } from './components/HomeScreen';
import { ConfirmModal, ExportSummaryModal, HistoryModal, ParModal, PresetsModal } from './components/Modals';
import { ToastContainer } from './components/Toast';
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
import { calcSuggestedQty, itemHasInvalidMult, itemTotal, roundUpToMultiple, sortTemplates } from './utils/orderMath';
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
  type AppFlowStep = 'boot' | 'home' | 'app';
  const SESSION_FLOW_KEY = 'exportso_session_flow_v1';
  const SESSION_MODE_KEY = 'exportso_session_mode_v1';
  const SESSION_TAB_KEY = 'exportso_session_tab_v1';
  const SESSION_TPL_KEY = 'exportso_session_tpl_v1';

  const readReloadRoute = (): { flow?: AppFlowStep; mode?: InterfaceMode; tab?: TabKey; tpl?: string } => {
    const out: { flow?: AppFlowStep; mode?: InterfaceMode; tab?: TabKey; tpl?: string } = {};
    try {
      const sf = sessionStorage.getItem(SESSION_FLOW_KEY);
      if (sf === 'home' || sf === 'import' || sf === 'selectMode') out.flow = 'home';
      else if (sf === 'app') out.flow = 'app';
      const sm = sessionStorage.getItem(SESSION_MODE_KEY);
      if (sm === 'graphic' || sm === 'cryptic') out.mode = sm;
      const st = sessionStorage.getItem(SESSION_TAB_KEY);
      if (st === 'matrix') out.tab = st;
      const stpl = sessionStorage.getItem(SESSION_TPL_KEY);
      if (stpl) out.tpl = stpl;
    } catch {
      // ignore storage errors
    }
    // Also honor URL hash fallback for PWA "Reload this page"
    try {
      const h = (window.location.hash || '').replace(/^#\/?/, '');
      const parts = h.split('/').filter(Boolean);
      if (parts[0] === 'home' || parts[0] === 'import' || parts[0] === 'mode') out.flow = 'home';
      else if (parts[0] === 'app') {
        out.flow = 'app';
        if (parts[1] === 'graphic' || parts[1] === 'cryptic') out.mode = parts[1];
        if (parts[2] === 'matrix') out.tab = 'matrix';
      }
    } catch {
      // ignore hash errors
    }
    return out;
  };

  const reloadRoute = useMemo(() => readReloadRoute(), []);

  const orderStore = useOrderStore({
    templates: initial?.templates ?? [],
    storeCode: initial?.storeCode ?? '',
    storeName: initial?.storeName ?? '',
    activeTemplateId: reloadRoute.tpl || initial?.activeTemplateId || '',
  });
  const {
    templates,
    setTemplates,
    storeCode,
    setStoreCode,
    storeName,
    setStoreName,
    activeTemplateId,
    setActiveTemplateId,
    undoStack,
    setUndoStack,
    redoStack,
    setRedoStack,
    lastSavedAt,
    setLastSavedAt,
    dbReady,
    setDbReady,
    pushHistory,
    setQuantities: applyStoreQuantities,
    handleUndo: undoStore,
    handleRedo: redoStore,
    clearTemplateQty,
    deleteTemplate: deleteStoreTemplate,
  } = orderStore;
  const [flowStep, setFlowStep] = useState<AppFlowStep>(() => reloadRoute.flow ?? 'boot');
  const [interfaceMode, setInterfaceMode] = useState<InterfaceMode>(() => reloadRoute.mode ?? 'graphic');
  const [activeTab, setActiveTab] = useState<TabKey>(() => reloadRoute.tab ?? 'matrix');

  // Lock current route in BOTH sessionStorage and URL hash so browser/PWA Reload stays on the EXACT same page
  useEffect(() => {
    try {
      if (flowStep !== 'boot') {
        sessionStorage.setItem(SESSION_FLOW_KEY, flowStep);
      }
      sessionStorage.setItem(SESSION_MODE_KEY, interfaceMode);
      sessionStorage.setItem(SESSION_TAB_KEY, activeTab);
      if (activeTemplateId) sessionStorage.setItem(SESSION_TPL_KEY, activeTemplateId);

      const nextHash =
        flowStep === 'boot'
          ? ''
          : flowStep === 'home'
            ? '#/home'
            : `#/app/${interfaceMode}/${activeTab}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash || window.location.pathname + window.location.search);
      }
    } catch {
      // ignore storage/history errors
    }
  }, [flowStep, interfaceMode, activeTab, activeTemplateId]);
  const syncChannelRef = useRef<BroadcastChannel | null>(null);
  const syncSourceIdRef = useRef<string>(`tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  const skipNextBroadcastRef = useRef(false);

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [compactMode, setCompactMode] = useState<boolean>(() => loadJsonPref('compact', false));
  const [colPrefs, setColPrefs] = useState<{ group: boolean; note: boolean }>(() =>
    loadJsonPref('cols', { group: true, note: true }),
  );
  const [presets, setPresets] = useState<OrderPreset[]>(() => loadPresets());
  const [parMap, setParMap] = useState<Record<string, ParEntry>>(() => loadParMap());
  const [snapshots, setSnapshots] = useState<OrderSnapshot[]>(() => loadSnapshots());
  const [historyOpen, setHistoryOpen] = useState(false);
  const [exportModal, setExportModal] = useState<{ open: boolean; mode: 'current' | 'all' | 'separate' | 'zip' }>({ open: false, mode: 'current' });


  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [parOpen, setParOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [showCheatsheetRail, setShowCheatsheetRail] = useState(false);
  const [paSearch, setPaSearch] = useState('');
  const [paDayIdx, setPaDayIdx] = useState(0);

  const closeAllCmdPanels = useCallback(() => {
    setShowCheatsheetRail(false);
    setPresetsOpen(false);
    setParOpen(false);
    setHistoryOpen(false);
  }, []);
  const openPresetsPanel = useCallback(() => {
    setShowCheatsheetRail(false);
    setParOpen(false);
    setHistoryOpen(false);
    setPresetsOpen(true);
  }, []);
  const openParPanel = useCallback(() => {
    setShowCheatsheetRail(false);
    setPresetsOpen(false);
    setHistoryOpen(false);
    setParOpen(true);
  }, []);
  const openHistoryPanel = useCallback(() => {
    setShowCheatsheetRail(false);
    setPresetsOpen(false);
    setParOpen(false);
    setHistoryOpen(true);
  }, []);
  const toggleHelpPanel = useCallback(() => {
    setPresetsOpen(false);
    setParOpen(false);
    setHistoryOpen(false);
    setShowCheatsheetRail((v) => !v);
  }, []);
  const [secoViewMode, setSecoViewMode] = useState<SecoViewMode>(() => {
    try {
      const raw = window.localStorage.getItem('orderdesk.seco.viewMode');
      if (raw === 'gui' || raw === 'cmd') return raw;
    } catch {
      // ignore storage errors
    }
    return 'gui';
  });
  const [secoActionQuery, setSecoActionQuery] = useState('');
  useEffect(() => {
    if (secoViewMode === 'cmd') {
      setInterfaceMode('cryptic');
      setCommandOpen(true);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', secoViewMode === 'cmd' ? '#1c2128' : '#4495d4');
    }
  }, [secoViewMode]);

  const handleChangeSecoViewMode = useCallback((mode: SecoViewMode) => {
    setSecoViewMode(mode);
    try {
      window.localStorage.setItem('orderdesk.seco.viewMode', mode);
    } catch {
      // ignore storage errors
    }
    if (mode === 'cmd') {
      setInterfaceMode('cryptic');
      setCommandOpen(true);
    } else {
      setInterfaceMode('graphic');
      setCommandOpen(false);
      setCmdPreview(null);
    }
  }, []);
  // Cmd/Ctrl + K toggles GUI / CMD (only switch-mode shortcut)
  useEffect(() => {
    if (flowStep !== 'app') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.code === 'KeyK') {
        e.preventDefault();
        e.stopPropagation();
        handleChangeSecoViewMode(secoViewMode === 'gui' ? 'cmd' : 'gui');
        return;
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [flowStep, handleChangeSecoViewMode, secoViewMode]);
  const secoFilterTimerRef = useRef<number | null>(null);
  const handleSecoActionChange = useCallback((q: string) => {
    setSecoActionQuery(q);
    if (secoFilterTimerRef.current !== null) {
      window.clearTimeout(secoFilterTimerRef.current);
    }
    secoFilterTimerRef.current = window.setTimeout(() => {
      secoFilterTimerRef.current = null;
      const trimmed = q.trim();
      if (!trimmed) {
        setExternalFilter({ reset: true, label: 'Reset filters', seq: Date.now() });
      } else {
        setExternalFilter({ search: trimmed, label: `Search: ${trimmed}`, seq: Date.now() });
      }
    }, 150);
  }, []);
  useEffect(() => {
    return () => {
      if (secoFilterTimerRef.current !== null) {
        window.clearTimeout(secoFilterTimerRef.current);
      }
    };
  }, []);
  const handleSecoActionSubmit = useCallback(() => {
    if (secoFilterTimerRef.current !== null) {
      window.clearTimeout(secoFilterTimerRef.current);
      secoFilterTimerRef.current = null;
    }
    const q = secoActionQuery.trim();
    if (!q) {
      setExternalFilter({ reset: true, label: 'Reset filters', seq: Date.now() });
      return;
    }
    setExternalFilter({ search: q, label: `Search: ${q}`, seq: Date.now() });
  }, [secoActionQuery]);
  const [recentCommands, setRecentCommands] = useState<RecentCommandItem[]>([]);
  const [cmdPreview, setCmdPreview] = useState<CommandPreviewTarget | null>(null);
  const [cmdFlashCells, setCmdFlashCells] = useState<string[]>([]);
  const [externalFilter, setExternalFilter] = useState<(CommandFilterPayload & { seq: number }) | null>(null);
  const [externalJumpSku, setExternalJumpSku] = useState<{ sku: string; seq: number } | null>(null);
  const [externalPageNav, setExternalPageNav] = useState<{ direction: 'next' | 'prev'; seq: number } | null>(null);
  const flashTimerRef = useRef<number | null>(null);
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
  const hasQty = templates.some((t) => t.items.some((it) => itemTotal(it) > 0));
  const isOrderMode = flowStep === 'app' && interfaceMode === 'cryptic' && commandPaletteEnabled;

  // CMD mode is keyboard-only: swallow mouse presses so the command line keeps focus
  useEffect(() => {
    if (!isOrderMode) return;
    const block = (e: MouseEvent) => {
      if ((e.target as Element).closest?.('.amadeus-terminal, .cmd-lock')) e.preventDefault();
    };
    const types = ['mousedown', 'contextmenu'] as const;
    types.forEach((t) => document.addEventListener(t, block, true));
    return () => types.forEach((t) => document.removeEventListener(t, block, true));
  }, [isOrderMode]);

  // Keep commandOpen aligned with interfaceMode
  useEffect(() => {
    setCommandOpen(interfaceMode === 'cryptic');
    if (interfaceMode !== 'cryptic') setCmdPreview(null);
  }, [interfaceMode]);

  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === activeTemplateId) || templates[0] || null,
    [templates, activeTemplateId],
  );
  const sortedTemplates = useMemo(() => sortTemplates(templates), [templates]);
  const cmdOrderedSkus = useMemo(
    () => (activeTemplate ? activeTemplate.items.filter((it) => itemTotal(it) > 0).length : 0),
    [activeTemplate],
  );
  const cmdTotalUnits = useMemo(
    () => (activeTemplate ? activeTemplate.items.reduce((s, it) => s + itemTotal(it), 0) : 0),
    [activeTemplate],
  );
  const cmdInvalidCount = useMemo(
    () => (activeTemplate ? activeTemplate.items.filter((it) => itemHasInvalidMult(it)).length : 0),
    [activeTemplate],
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
        addToast('Unable to save draft to IndexedDB. Please export a JSON/Excel backup.', 'warning');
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

  const setQuantities = useCallback(
    (patches: QuantityPatch[], opts?: { recordHistory?: boolean; toastMessage?: string }) => {
      if (patches.length === 0) return;
      applyStoreQuantities(patches, Boolean(opts?.recordHistory));
      if (opts?.toastMessage) {
        addToast(opts.toastMessage, 'success');
      }
    },
    [applyStoreQuantities, addToast],
  );

  const handleUndo = useCallback(() => {
    if (undoStore()) addToast('Undid last change.', 'info');
  }, [undoStore, addToast]);

  const handleRedo = useCallback(() => {
    if (redoStore()) addToast('Redid last change.', 'info');
  }, [redoStore, addToast]);

  const handleImportFiles = useCallback(
    async (files: FileList | File[]) => {
      const res = await importOrderFiles(files, templates, storeCode, storeName);
      if (res.importedCount === 0) {
        addToast('No supported ExportSO or JSON structure found.', 'warning');
        return;
      }
      setTemplates(res.templates);
      setStoreCode(res.storeCode);
      setStoreName(res.storeName);
      setActiveTemplateId(res.activeTemplateId || res.templates[0]?.id || '');
      setUndoStack([]);
      setRedoStack([]);
      setActiveTab('matrix');
      // Stay on Home Screen after import so user picks GUI or CMD directly
      const baseMsg = res.isJsonReplace
        ? `Imported ${res.importedCount} templates.`
        : `Imported ${res.importedCount} Excel ${res.importedCount === 1 ? 'template' : 'templates'}.`;
      addToast(res.failedFiles > 0 ? `${baseMsg} (skipped ${res.failedFiles} files)` : baseMsg, res.failedFiles > 0 ? 'warning' : 'success');
    },
    [templates, storeCode, storeName, addToast],
  );

  // Global keyboard shortcuts (layout-independent via KeyboardEvent.code)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.code === 'KeyE' && hasData && !isOrderMode) {
        e.preventDefault();
        if (!hasQty) {
          addToast('No quantities ordered yet (ยังไม่มียอดสั่ง)', 'info');
          return;
        }
        setCommandOpen(false);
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

      if ((e.key === '/' || (e.code === 'Slash' && !e.shiftKey)) && hasData && activeTab === 'matrix') {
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
  }, [handleUndo, handleRedo, hasData, activeTab, flowStep, commandPaletteEnabled, commandOpen, isOrderMode, templates, activeTemplate, hasQty, addToast]);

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

  const onExportError = (err: unknown) => addToast(`Export failed: ${err instanceof Error ? err.message : String(err)}`, 'warning');

  const storeInfoText = useMemo(() => {
    if (!hasData) return 'No files loaded · Upload Excel (.xlsx) or JSON to begin';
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
    setQuantities(patches, { recordHistory: true, toastMessage: 'Copied quantities from previous day.' });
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
      addToast('All quantities already match Multiple rules.', 'success');
      return;
    }
    setQuantities(patches, {
      recordHistory: true,
      toastMessage: `Rounded up ${patches.length} cell(s) to Multiple.`,
    });
  };

  const handleClearTemplate = () => {
    if (!activeTemplate) return;
    setConfirmState({
      open: true,
      title: `Clear all quantities in ${activeTemplate.id}?`,
      message: 'All quantities will be reset to 0. You can still Undo with Ctrl+Z.',
      confirmLabel: 'Clear to 0',
      cancelLabel: 'Keep Values',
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
            toastMessage: `Cleared quantities in ${activeTemplate.id}.`,
          });
        } else {
          addToast(`All quantities in ${activeTemplate.id} are already 0.`, 'info');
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
    addToast(`Saved preset "${name}".`, 'success');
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
      toastMessage: `Loaded preset "${preset.name}".`,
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
      toastMessage: `Applied Par Level suggestions (${patches.length} items).`,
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
      addToast(ok ? `Saved snapshot "${label}".` : 'IndexedDB storage full. Delete an older snapshot first.', ok ? 'success' : 'warning');
    });
  };

  const handleRestoreSnapshot = (snap: OrderSnapshot) => {
    pushHistory();
    setTemplates(JSON.parse(JSON.stringify(snap.templates)));
    setHistoryOpen(false);
    addToast(`Restored snapshot "${snap.label}".`, 'success');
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
      addToast('Workspace is already empty.', 'info');
      return;
    }
    setConfirmState({
      open: true,
      title: 'Clear all workspace data?',
      message: 'All original templates and local drafts will be permanently deleted.',
      confirmLabel: 'Clear All',
      cancelLabel: 'Keep Data',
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
        addToast('Cleared all workspace data.', 'success');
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

  const exportSummaryModal = (
      <ExportSummaryModal
        open={exportModal.open}
        title={
          exportModal.mode === 'zip'
            ? 'Pre-Flight Check Before ZIP Download (D365FO)'
            : exportModal.mode === 'separate'
              ? 'Export Summary: Separate Files (D365FO)'
              : exportModal.mode === 'all'
                ? 'Export Summary: Combined Workbook (.xlsx)'
                : `Export Summary: ${activeTemplate?.id || ''} (.xlsx)`
        }
        confirmLabel={exportModal.mode === 'zip' ? 'Confirm ZIP Download' : exportModal.mode === 'separate' ? 'Confirm Separate Export' : 'Confirm Excel Export'}
        report={preFlightReport}
        terminalMode={false}
        onClose={() => setExportModal((m) => ({ ...m, open: false }))}
        onConfirmExport={() => {
          setExportModal((m) => ({ ...m, open: false }));
          if (exportModal.mode === 'zip') {
            void exportAllAsZipForD365FO(templates, storeCode, storeName).then((res) => {
              addToast(
                res.allPreserved
                  ? `Downloaded ${res.fileName} (${res.count} files, D365FO-ready).`
                  : `Downloaded ${res.fileName} (missing ${res.missingOriginalCount} original files).`,
                res.allPreserved ? 'success' : 'warning',
              );
            }).catch(onExportError);
          } else if (exportModal.mode === 'separate') {
            void exportSeparateTemplatesXlsx(templates, storeCode, storeName).then((res) => {
              addToast(
                res.allPreserved
                  ? `Exported ${res.count} separate files with original D365FO names.`
                  : `Exported ${res.count} files (some originals missing from IndexedDB).`,
                res.allPreserved ? 'success' : 'warning',
              );
            }).catch(onExportError);
          } else if (exportModal.mode === 'all') {
            const res = exportAllTemplatesXlsx(templates, storeCode, storeName);
            addToast(
              res.preservedOriginal
                ? `Exported ${res.fileName} (original D365FO XML preserved)`
                : `Exported ${res.fileName} (original file missing; re-upload .xlsx for D365FO)`,
              res.preservedOriginal ? 'success' : 'warning',
            );
          } else if (activeTemplate) {
            void exportTemplateXlsx(activeTemplate, storeCode, storeName).then((res) => {
              addToast(
                res.preservedOriginal
                  ? `Exported ${res.fileName} (original D365FO XML preserved)`
                  : `Exported ${res.fileName} (original file missing in session; re-upload .xlsx for D365FO)`,
                res.preservedOriginal ? 'success' : 'warning',
              );
            }).catch(onExportError);
          }
        }}
      />
  );

  const confirmModal = (
      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        cancelLabel={confirmState.cancelLabel}
        terminalMode={false}
        onCancel={() => setConfirmState((c) => ({ ...c, open: false }))}
        onConfirm={confirmState.onConfirm}
      />
  );

  if (flowStep === 'boot') {
    return (
      <BootSplashScreen
        dbReady={dbReady}
        onComplete={() => setFlowStep('home')}
      />
    );
  }

  if (flowStep === 'home' || (!isOrderMode && activeTab === 'matrix' && (!hasData || !activeTemplate))) {
    return (
      <>
        {sharedFileInput}
        <HomeScreen
          templates={templates}
          storeInfo={storeInfoText}
          defaultMode={secoViewMode === 'cmd' ? 'cryptic' : 'graphic'}
          onPickFiles={() => fileInputRef.current?.click()}
          onDropFiles={(files) => void handleImportFiles(files)}
          lastSavedAt={lastSavedAt}
          onClearTemplateQty={(tplId) => {
            const changed = clearTemplateQty(tplId);
            if (changed > 0) addToast(`Cleared Qty for ${tplId}.`, 'info');
          }}
          onDeleteTemplate={(tplId) => {
            setConfirmState({
              open: true,
              title: `Delete template ${tplId}?`,
              message: `This removes ${tplId} and its quantities from local storage.`,
              confirmLabel: 'Delete',
              onConfirm: () => {
                deleteStoreTemplate(tplId);
                addToast(`Deleted ${tplId}.`, 'info');
              },
            });
          }}
          onClearAll={handleClearAllData}
          onExportSeparateXlsx={() => {
            if (!hasData) return;
            setExportModal({ open: true, mode: 'separate' });
          }}
          onExportCombinedZip={() => {
            if (!hasData) return;
            setExportModal({ open: true, mode: 'zip' });
          }}
          onSelectMode={(mode) => {
            setInterfaceMode(mode);
            setActiveTab('matrix');
            if (mode === 'cryptic') closeAllCmdPanels();
            setFlowStep('app');
          }}
        />
        {exportSummaryModal}
        {confirmModal}
        <ToastContainer toasts={toasts} />
      </>
    );
  }

  return (
    <div
      className="h-[100dvh] flex flex-col overflow-hidden print:h-auto print:overflow-visible"
    >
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

      <SecoTopBar
        storeInfo={storeInfoText}
        isOnline={isOnline}
        lastSavedAt={lastSavedAt}
        viewMode={secoViewMode}
        onChangeViewMode={handleChangeSecoViewMode}
        actionQuery={secoActionQuery}
        onActionQueryChange={handleSecoActionChange}
        onActionSubmit={handleSecoActionSubmit}
        version={__APP_VERSION__}
      />
      <SecoTabBar
        dark={secoViewMode === 'cmd'}
        templates={templates}
        activeTab={activeTemplate?.id ?? 'home'}
        onSelectHome={() => {
          setCommandOpen(false);
          setCmdPreview(null);
          setSecoActionQuery('');
          setExternalFilter({ reset: true, label: 'Reset filters', seq: Date.now() });
          setActiveTab('matrix');
          setFlowStep('home');
        }}
        onSelectTemplate={(tplId) => {
          setActiveTemplateId(tplId);
          setActiveTab('matrix');
        }}
      />

      <div className="flex-1 min-h-0 flex overflow-hidden print:block print:overflow-visible">
        <div className="flex-1 min-w-0 min-h-0 flex flex-col">
        <main className={`flex-1 min-w-0 min-h-0 flex flex-col overflow-y-auto print:h-auto print:overflow-visible ${isOrderMode ? "amadeus-terminal px-2 sm:px-3 py-1.5" : "px-2 sm:px-3 py-1.5"}`}>
        {isOrderMode && showCheatsheetRail ? (
          <CommandCheatsheetRail recentCommands={recentCommands} />
        ) : isOrderMode && presetsOpen && activeTemplate ? (
          <CmdPresetsModule template={activeTemplate} presets={presets} />
        ) : isOrderMode && historyOpen ? (
          <CmdHistoryModule snapshots={snapshots} />
        ) : isOrderMode && parOpen && activeTemplate ? (
          <CmdParModule template={activeTemplate} parMap={parMap} search={paSearch} dayIdx={paDayIdx} />
        ) : (
        <>
        {activeTab === 'matrix' &&
          (!hasData || !activeTemplate ? (
            isOrderMode ? (
              <div className="flex-1 flex items-center justify-center bg-[#000000] text-[#a1a1a1] font-mono p-6 select-none">
                <div className="max-w-xl w-full space-y-3 text-[13px] border-l-2 border-[#333333] pl-5">
                  <div className="text-white font-bold">
                    RP/NO-FILE · D365FO:LOCK · READY
                  </div>
                  <p className="text-[#8a8a8a] leading-relaxed">
                    No ExportSO (.xlsx) files loaded. Enter a command below to start:
                  </p>
                  <div className="space-y-1 text-[12px] pt-1">
                    <div><span className="text-white font-bold">EX</span> <span className="text-[#737373]">— Return to Home screen to import / switch mode</span></div>
                    <div><span className="text-white font-bold">?</span> <span className="text-[#737373]">— Toggle inline command reference rail</span></div>
                  </div>
                </div>
              </div>
            ) : null
          ) : (
            secoViewMode === 'cmd' ? (
              <div className="amadeus-terminal h-full min-h-0 flex flex-col bg-[#000000]">
                  <MatrixView
              templates={templates}
              activeTemplate={activeTemplate}
              recentCommands={recentCommands}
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
              onOpenPresets={openPresetsPanel}
              onOpenPar={openParPanel}
              onOpenHistory={openHistoryPanel}
              onSetQuantities={setQuantities}
              onCopyPrevDay={handleCopyPrevDay}
              onFillRowWeek={handleFillRowWeek}
              onClearRow={handleClearRow}
              commandPaletteEnabled={commandPaletteEnabled}
              commandOpen={true}
              onOpenCommandPalette={() => setCommandOpen((o) => !o)}
              searchInputRef={searchInputRef}
              cmdPreview={cmdPreview}
              cmdFlashCells={cmdFlashCells}
              externalFilter={externalFilter}
              externalJumpSku={externalJumpSku}
              externalPageNav={externalPageNav}
            />
                </div>
            ) : (
              <div className="h-full min-h-0 flex flex-col bg-[#ffffff]">
                  <MatrixView
              templates={templates}
              activeTemplate={activeTemplate}
              recentCommands={recentCommands}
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
              onOpenPresets={openPresetsPanel}
              onOpenPar={openParPanel}
              onOpenHistory={openHistoryPanel}
              onSetQuantities={setQuantities}
              onCopyPrevDay={handleCopyPrevDay}
              onFillRowWeek={handleFillRowWeek}
              onClearRow={handleClearRow}
              commandPaletteEnabled={commandPaletteEnabled}
              commandOpen={false}
              onOpenCommandPalette={() => setCommandOpen((o) => !o)}
              searchInputRef={searchInputRef}
              cmdPreview={cmdPreview}
              cmdFlashCells={cmdFlashCells}
              externalFilter={externalFilter}
              externalJumpSku={externalJumpSku}
              externalPageNav={externalPageNav}
            />
              </div>
            )
          ))}

        

        </>
        )}
        </main>


      {commandPaletteEnabled && interfaceMode === 'cryptic' && (
        <div className={isOrderMode ? "amadeus-terminal shrink-0" : "contents"}>
        <CommandDialog
          open={isOrderMode}
          onJumpLine={(item) => setExternalJumpSku({ sku: item.c, seq: Date.now() })}
          onPageNav={(direction) => setExternalPageNav({ direction, seq: Date.now() })}
          cheatsheetOpen={showCheatsheetRail}
          onCloseCheatsheetRail={() => setShowCheatsheetRail(false)}
          onToggleCheatsheetRail={toggleHelpPanel}
          modalOpen={false}
          activeModule={showCheatsheetRail ? 'REF' : parOpen ? 'PA' : presetsOpen ? 'PR' : historyOpen ? 'HI' : 'OR'}
          onModuleCommand={(rawInput) => {
            const raw = rawInput.trim();
            const upper = raw.toUpperCase();
            const parts = upper.split(/\s+/);
            const first = parts[0];
            if (parOpen && activeTemplate) {
              if (first === 'FA') { setPaSearch(''); return 'FILTER CLEARED'; }
              if (first === 'SR') { const kw = raw.slice(2).trim(); setPaSearch(kw); return kw ? `FILTER: ${kw}` : 'FILTER CLEARED'; }
              if (first === 'CL') { activeTemplate.items.forEach((it) => handleUpdatePar(it.c, { par: 0, onHand: 0 })); return 'CLEARED ALL PAR'; }
              if (first === 'AP') {
                let t = paDayIdx;
                if (parts[1] && /^[1-9]$/.test(parts[1])) { const d = Number(parts[1]) - 1; if (d >= 0 && d < activeTemplate.days.length) { t = d; setPaDayIdx(d); } }
                handleApplyPar(t); return `APPLIED DAY ${t + 1}`;
              }
              const dm = /^D([1-9])$/.exec(first);
              if (dm) { const d = Number(dm[1]) - 1; if (d >= 0 && d < activeTemplate.days.length) { setPaDayIdx(d); return `TARGET DAY ${d + 1}`; } return 'INVALID DAY'; }
              const rm = /^#?(\d+)-(\d+)$/.exec(first); const sm = /^#?(\d+)$/.exec(first);
              const lns: number[] = [];
              if (rm) { const a = Math.max(1, Number(rm[1])); const b = Math.min(activeTemplate.items.length, Number(rm[2])); for (let i = Math.min(a,b); i <= Math.max(a,b); i++) lns.push(i); }
              else if (sm) lns.push(Number(sm[1]));
              if (lns.length) {
                const a1 = parts[1]; const a2 = parts[2]; let n = 0;
                for (const ln of lns) {
                  const it = activeTemplate.items[ln - 1]; if (!it) continue;
                  const cur = parMap[it.c] || { par: 0, onHand: 0 };
                  if (a1 === 'C' || a1 === 'CR') { handleUpdatePar(it.c, { par: 0, onHand: 0 }); n++; }
                  else if (a1 === 'P' && a2 && /^\d+$/.test(a2)) { handleUpdatePar(it.c, { par: Number(a2) }); n++; }
                  else if (a1 === 'H' && a2 && /^\d+$/.test(a2)) { handleUpdatePar(it.c, { onHand: Number(a2) }); n++; }
                  else if (a1 && /^[+-]\d+$/.test(a1)) { handleUpdatePar(it.c, { par: Math.max(0, cur.par + Number(a1)) }); n++; }
                  else if (a1 && /^\d+$/.test(a1) && a2 && /^\d+$/.test(a2)) { handleUpdatePar(it.c, { par: Number(a1), onHand: Number(a2) }); n++; }
                  else if (a1 && /^\d+$/.test(a1)) { handleUpdatePar(it.c, { par: Number(a1) }); n++; }
                }
                return n ? `UPDATED ${n} LINE(S)` : 'INVALID LINE CMD';
              }
              return `UNKNOWN PA CMD: ${first}`;
            }
            if (presetsOpen && activeTemplate) {
              const list = presets.filter((x) => x.templateId === activeTemplate.id);
              if (first === 'SV') { const nm = raw.slice(2).trim(); if (nm) { handleSavePreset(nm); return `SAVED: ${nm}`; } return 'USAGE: SV NAME'; }
              if ((first === 'LD' || first === 'LOAD') && parts[1] && /^\d+$/.test(parts[1])) { const it = list[Number(parts[1]) - 1]; if (it) { handleLoadPreset(it); return `LOADED: ${it.name}`; } return 'NOT FOUND'; }
              if ((first === 'DL' || first === 'DEL' || first === 'CR') && parts[1] && /^\d+$/.test(parts[1])) { const it = list[Number(parts[1]) - 1]; if (it) { handleDeletePreset(it.id); return `DELETED #${parts[1]}`; } return 'NOT FOUND'; }
              handleSavePreset(raw); return `SAVED: ${raw}`;
            }
            if (historyOpen) {
              if (first === 'SV') { const lb = raw.slice(2).trim() || `Saved ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`; handleSaveSnapshot(lb); return `SAVED: ${lb}`; }
              if ((first === 'LD' || first === 'RESTORE') && parts[1] && /^\d+$/.test(parts[1])) { const sn = snapshots[Number(parts[1]) - 1]; if (sn) { handleRestoreSnapshot(sn); return `RESTORED #${parts[1]}`; } return 'NOT FOUND'; }
              if ((first === 'DL' || first === 'DEL' || first === 'CR') && parts[1] && /^\d+$/.test(parts[1])) { const sn = snapshots[Number(parts[1]) - 1]; if (sn) { handleDeleteSnapshot(sn.id); return `DELETED #${parts[1]}`; } return 'NOT FOUND'; }
              handleSaveSnapshot(raw); return `SAVED: ${raw}`;
            }
          }}
          onOpenPresets={openPresetsPanel}
          onOpenPar={openParPanel}
          onOpenHistory={openHistoryPanel}
          onRecordCommand={(entry) =>
            setRecentCommands((prev) => [entry, ...prev].slice(0, 20))
          }
          template={activeTemplate}
          templates={templates}
          exportMode={false}
          onClose={() => {
            // Mode is locked per session
            setCmdPreview(null);
          }}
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
                ? `Set L${operations[0].item.l} ${operations[0].item.c} = ${operations[0].qtyLabel} (${operations[0].dayIndices.length}D).`
                : `Applied batch: ${operations.length} items (${patches.length} cells).`;
            setQuantities(patches, { recordHistory: true, toastMessage: toastMsg });
            setCmdFlashCells(flashKeys);
            if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
            flashTimerRef.current = window.setTimeout(() => setCmdFlashCells([]), 900);
          }}
          onSwitchTemplate={(target, templateId) => {
            if (templates.length === 0) return;
            const ordered = sortTemplates(templates);
            if (target === 'id' && templateId) {
              closeAllCmdPanels();
              setActiveTemplateId(templateId);
              setActiveTab('matrix');
              addToast(`Switched to template ${templateId}.`, 'info');
              return;
            }
            const curIdx = ordered.findIndex((t) => t.id === (activeTemplate?.id || ''));
            if (curIdx !== -1) {
              const nextIdx =
                target === 'next'
                  ? (curIdx + 1) % ordered.length
                  : (curIdx - 1 + ordered.length) % ordered.length;
              closeAllCmdPanels();
              setActiveTemplateId(ordered[nextIdx].id);
              setActiveTab('matrix');
              addToast(`Switched to template ${ordered[nextIdx].id}.`, 'info');
            }
          }}
          onApplyFilter={(filter) => {
            closeAllCmdPanels();
            setActiveTab('matrix');
            setExternalFilter({ ...filter, seq: Date.now() });
            addToast(filter.label, 'info');
          }}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onAutoRound={handleAutoRound}
          onTriggerExport={() => {
            if (!hasData) return;
            setCmdPreview(null);
            setActiveTab((prev) => (prev === 'export' ? 'matrix' : 'export'));
          }}
          onNavigateTab={(tab) => {
            closeAllCmdPanels();
            setCmdPreview(null);
            setActiveTab(tab);
          }}
          onExportSeparate={() => {
            if (!hasData) return;
            void exportSeparateTemplatesXlsx(templates, storeCode, storeName).catch(onExportError);
          }}
          onExportZip={() => {
            if (!hasData) return;
            void exportAllAsZipForD365FO(templates, storeCode, storeName).catch(onExportError);
          }}
          onClearAll={() => {
            if (!activeTemplate) return;
            const patches: QuantityPatch[] = [];
            activeTemplate.items.forEach((it) => {
              activeTemplate.days.forEach((_, dayIdx) => {
                if (it.q[dayIdx] !== 0) {
                  patches.push({ tplId: activeTemplate.id, skuCode: it.c, dayIdx, qty: 0 });
                }
              });
            });
            if (patches.length > 0) {
              setQuantities(patches, { recordHistory: true });
            }
          }}
          onExitApp={() => {
            closeAllCmdPanels();
            setCmdPreview(null);
            setActiveTab('matrix');
            setFlowStep('home');
          }}
        />
        </div>
      )}
        </div>
        <SecoUtilityRail
          onOpenOrder={() => { closeAllCmdPanels(); setActiveTab('matrix'); }}
          orderActive={!showCheatsheetRail && !presetsOpen && !parOpen && !historyOpen && activeTab === 'matrix'}
          onOpenHelp={toggleHelpPanel}
          onOpenPresets={openPresetsPanel}
          onOpenPar={openParPanel}
          onOpenHistory={openHistoryPanel}
          cmdMode={secoViewMode === 'cmd'}
          helpActive={showCheatsheetRail}
          presetsActive={presetsOpen}
          parActive={parOpen}
          historyActive={historyOpen}
        />
      </div>

      {dragOverlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/45 backdrop-blur-sm pointer-events-none p-6">
          <div className="w-full max-w-lg rounded-3xl border-2 border-dashed border-[#4495d4] bg-[#ffffff] p-10 text-center shadow-2xl">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#eef5fb] text-[#4495d4] flex items-center justify-center mb-4">
              <UploadCloud className="w-8 h-8" />
            </div>
            <div className="text-xl font-bold text-[#111827]">Drop files to import</div>
            <div className="text-sm text-[#64748b] mt-1">Supports .xlsx, .xls, and .json (multi-file)</div>
          </div>
        </div>
      )}

      <PresetsModal
        dark={false}
        open={presetsOpen && !isOrderMode}
        template={activeTemplate}
        presets={presets}
        onClose={() => setPresetsOpen(false)}
        onSavePreset={handleSavePreset}
        onLoadPreset={handleLoadPreset}
        onDeletePreset={handleDeletePreset}
      />
      <ParModal
        dark={false}
        open={parOpen && !isOrderMode}
        template={activeTemplate}
        parMap={parMap}
        onClose={() => setParOpen(false)}
        onUpdatePar={handleUpdatePar}
        onApplyPar={handleApplyPar}
      />
      <HistoryModal
        dark={false}
        open={historyOpen && !isOrderMode}
        snapshots={snapshots}
        onClose={() => setHistoryOpen(false)}
        onSaveSnapshot={handleSaveSnapshot}
        onRestoreSnapshot={handleRestoreSnapshot}
        onDeleteSnapshot={handleDeleteSnapshot}
      />
      {exportSummaryModal}
      {confirmModal}
      {!isOrderMode && <ToastContainer toasts={toasts} />}
    </div>
  );
}
