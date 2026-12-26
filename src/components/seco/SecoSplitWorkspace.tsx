import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { SecoViewMode } from './SecoTopBar';

const STORAGE_KEY = 'orderdesk.seco.splitRatio';
const DEFAULT_RATIO = 42;
const MIN_RATIO = 30;
const MAX_RATIO = 70;

function readInitialRatio(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const n = raw ? Number(raw) : NaN;
    if (Number.isFinite(n) && n >= MIN_RATIO && n <= MAX_RATIO) return n;
  } catch {
    // ignore storage errors
  }
  return DEFAULT_RATIO;
}

interface SecoSplitWorkspaceProps {
  mode: SecoViewMode;
  commandPane: ReactNode;
  graphicPane: ReactNode;
}

/**
 * SECO Release 29.4 split-screen workspace (pages 6 & 8):
 * - Resizable between 30/70 and 70/30
 * - Persists split size in localStorage
 */
export function SecoSplitWorkspace({
  mode,
  commandPane,
  graphicPane,
}: SecoSplitWorkspaceProps) {
  const [ratio, setRatio] = useState<number>(readInitialRatio);
  const [dragging, setDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(Math.round(ratio)));
    } catch {
      // ignore storage errors
    }
  }, [ratio]);

  const handlePointerMove = useCallback((e: PointerEvent) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    setRatio(Math.min(MAX_RATIO, Math.max(MIN_RATIO, pct)));
  }, []);

  const stopDragging = useCallback(() => {
    setDragging(false);
  }, []);

  useEffect(() => {
    if (!dragging) return;
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', stopDragging);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', stopDragging);
    };
  }, [dragging, handlePointerMove, stopDragging]);

  if (mode === 'cmd') {
    return <div className="flex-1 min-h-0 flex flex-col overflow-hidden">{commandPane}</div>;
  }
  if (mode === 'gui') {
    return <div className="flex-1 min-h-0 flex flex-col overflow-hidden">{graphicPane}</div>;
  }

  return (
    <div
      ref={containerRef}
      className={`flex-1 min-h-0 flex overflow-hidden ${dragging ? 'select-none cursor-col-resize' : ''}`}
    >
      <div
        style={{ width: `${ratio}%` }}
        className="min-w-0 h-full flex flex-col overflow-hidden shrink-0"
      >
        {commandPane}
      </div>

      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize command and graphical panes"
        aria-valuemin={MIN_RATIO}
        aria-valuemax={MAX_RATIO}
        aria-valuenow={Math.round(ratio)}
        title="Drag to resize (double-click to reset)"
        onPointerDown={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDoubleClick={() => setRatio(DEFAULT_RATIO)}
        className={`w-1.5 shrink-0 cursor-col-resize transition-colors ${
          dragging ? 'bg-[#4495d4]' : 'bg-[#e5e5e5] hover:bg-[#4495d4]'
        }`}
      />

      <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
        {graphicPane}
      </div>
    </div>
  );
}
