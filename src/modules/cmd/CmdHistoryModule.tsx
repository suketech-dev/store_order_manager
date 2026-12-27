import type { OrderSnapshot } from '../../types/order';

export interface CmdHistoryModuleProps {
  snapshots: OrderSnapshot[];
}

export function CmdHistoryModule({ snapshots }: CmdHistoryModuleProps) {
  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#000000] text-[#f1f5f9] font-mono text-[13px] terminal-mouse-lock overflow-hidden">
      <div className="px-4 py-2 border-b border-[#262626] flex items-center justify-between gap-4 shrink-0">
        <div className="font-bold tracking-wide text-[#f1f5f9]">
          [HI] DRAFT SNAPSHOTS (MAX 5)
        </div>
        <div className="text-[12px] text-[#94a3b8]">
          {snapshots.length} / 5 SAVED · SV LABEL · LD 1 · DL 1
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-2 scrollbar-thin">
        <div className="grid grid-cols-[40px_1fr_170px_140px] gap-3 py-1.5 text-[11px] text-[#94a3b8] uppercase border-b border-[#1c2128]">
          <span>LN</span>
          <span>LABEL</span>
          <span>CREATED</span>
          <span className="text-right">SKUS / UNITS</span>
        </div>
        {snapshots.length === 0 ? (
          <div className="py-10 text-[#94a3b8] text-[13px]">
            -- NO SAVED SNAPSHOTS --
          </div>
        ) : (
          snapshots.map((snap, idx) => (
            <div
              key={snap.id}
              className="grid grid-cols-[40px_1fr_170px_140px] gap-3 py-1.5 text-[13px] text-[#f1f5f9]"
            >
              <span className="tabular-nums text-[#94a3b8]">{String(idx + 1).padStart(2, '0')}</span>
              <span className="truncate font-medium">{snap.label}</span>
              <span className="tabular-nums text-[12px] text-[#94a3b8]">{snap.createdAt}</span>
              <span className="text-right tabular-nums">{snap.orderedSkus} / {snap.totalUnits.toLocaleString()}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
