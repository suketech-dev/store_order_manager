import { useCallback, useMemo, useState } from 'react';
import { applyQuantityPatches, type QuantityPatch } from '../application/setQuantities';
import type { OrderTemplate } from '../types/order';
import { itemTotal } from '../utils/orderMath';

const MAX_HISTORY = 30;

export interface OrderStoreInit {
  templates?: OrderTemplate[];
  storeCode?: string;
  storeName?: string;
  activeTemplateId?: string;
}

export function useOrderStore(initial?: OrderStoreInit) {
  const [templates, setTemplates] = useState<OrderTemplate[]>(initial?.templates ?? []);
  const [storeCode, setStoreCode] = useState<string>(initial?.storeCode ?? '');
  const [storeName, setStoreName] = useState<string>(initial?.storeName ?? '');
  const [activeTemplateId, setActiveTemplateId] = useState<string>(
    initial?.activeTemplateId ?? initial?.templates?.[0]?.id ?? '',
  );
  const [undoStack, setUndoStack] = useState<OrderTemplate[][]>([]);
  const [redoStack, setRedoStack] = useState<OrderTemplate[][]>([]);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [dbReady, setDbReady] = useState<boolean>(false);

  const sortedTemplates = useMemo(
    () => [...templates].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true })),
    [templates],
  );

  const activeTemplate = useMemo(
    () =>
      templates.find((t) => t.id === activeTemplateId) ??
      sortedTemplates[0] ??
      null,
    [templates, sortedTemplates, activeTemplateId],
  );

  const pushHistory = useCallback(() => {
    setUndoStack((prev) => [
      ...prev.slice(-(MAX_HISTORY - 1)),
      JSON.parse(JSON.stringify(templates)) as OrderTemplate[],
    ]);
    setRedoStack([]);
  }, [templates]);

  const setQuantities = useCallback(
    (patches: QuantityPatch[], recordHistory = true) => {
      if (patches.length === 0) return;
      if (recordHistory) {
        pushHistory();
      }
      setTemplates((prev) => applyQuantityPatches(prev, patches));
    },
    [pushHistory],
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return false;
    const previous = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, JSON.parse(JSON.stringify(templates)) as OrderTemplate[]]);
    setUndoStack((u) => u.slice(0, -1));
    setTemplates(previous);
    return true;
  }, [undoStack, templates]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return false;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, JSON.parse(JSON.stringify(templates)) as OrderTemplate[]]);
    setRedoStack((r) => r.slice(0, -1));
    setTemplates(next);
    return true;
  }, [redoStack, templates]);

  const clearTemplateQty = useCallback(
    (tplId: string) => {
      const tpl = templates.find((t) => t.id === tplId);
      if (!tpl) return 0;
      const patches: QuantityPatch[] = [];
      for (const it of tpl.items) {
        it.q.forEach((q: number, dIdx: number) => {
          if (q !== 0) {
            patches.push({ tplId: tpl.id, skuCode: it.c, dayIdx: dIdx, qty: 0 });
          }
        });
      }
      if (patches.length > 0) setQuantities(patches, true);
      return patches.length;
    },
    [templates, setQuantities],
  );

  const deleteTemplate = useCallback(
    (tplId: string) => {
      pushHistory();
      setTemplates((prev) => {
        const next = prev.filter((t) => t.id !== tplId);
        if (activeTemplateId === tplId) {
          setActiveTemplateId(next[0]?.id ?? '');
        }
        return next;
      });
    },
    [pushHistory, activeTemplateId],
  );

  const totals = useMemo(() => {
    const allItems = sortedTemplates.flatMap((t) => t.items);
    const orderedSkus = allItems.filter((it) => itemTotal(it) > 0).length;
    const totalUnits = allItems.reduce((sum, it) => sum + itemTotal(it), 0);
    return {
      templateCount: sortedTemplates.length,
      totalSkus: allItems.length,
      orderedSkus,
      totalUnits,
    };
  }, [sortedTemplates]);

  return {
    templates,
    setTemplates,
    storeCode,
    setStoreCode,
    storeName,
    setStoreName,
    activeTemplateId,
    setActiveTemplateId,
    sortedTemplates,
    activeTemplate,
    undoStack,
    setUndoStack,
    redoStack,
    setRedoStack,
    lastSavedAt,
    setLastSavedAt,
    dbReady,
    setDbReady,
    pushHistory,
    setQuantities,
    handleUndo,
    handleRedo,
    clearTemplateQty,
    deleteTemplate,
    totals,
  };
}

export type OrderStore = ReturnType<typeof useOrderStore>;
