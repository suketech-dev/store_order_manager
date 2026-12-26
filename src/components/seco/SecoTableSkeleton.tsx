/**
 * SECO Release 29.4 skeleton loader (page 7).
 */
export function SecoTableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="flex-1 min-h-0 p-4 bg-[#ffffff] space-y-2.5 overflow-hidden" aria-busy="true" aria-label="Loading templates">
      <div className="flex items-center gap-3 pb-2 border-b border-[#e5e5e5]">
        <div className="seco-skeleton h-4 w-10" />
        <div className="seco-skeleton h-4 w-48" />
        <div className="seco-skeleton h-4 w-24" />
        <div className="flex-1" />
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="seco-skeleton h-4 w-14" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-3 py-1">
          <div className="seco-skeleton h-6 w-10" />
          <div className="seco-skeleton h-6 w-48" />
          <div className="seco-skeleton h-6 w-24" />
          <div className="flex-1" />
          {Array.from({ length: 7 }).map((_, c) => (
            <div key={c} className="seco-skeleton h-7 w-14 rounded-full" />
          ))}
        </div>
      ))}
    </div>
  );
}
