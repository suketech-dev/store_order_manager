import { History, Keyboard, Terminal } from 'lucide-react';

export interface RecentCommandItem {
  raw: string;
  summary: string;
}

interface CommandCheatsheetRailProps {
  recentCommands: RecentCommandItem[];
}

export function CommandCheatsheetRail({ recentCommands }: CommandCheatsheetRailProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Order Terminal Command Reference"
      className="terminal-mouse-lock fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-[2px] p-4 select-none font-mono print:hidden"
    >
      <div className="w-full max-w-[680px] rounded-lg border border-[#2f2f2f] bg-[#0a0a0a] shadow-2xl overflow-hidden">
        {/* Amadeus Pop-up Header */}
        <div className="px-4 py-2.5 border-b border-[#222222] bg-[#141414] flex items-center justify-between gap-2">
          <span className="font-bold text-white inline-flex items-center gap-2 text-[13px] tracking-wide">
            <Terminal className="w-4 h-4 text-white" aria-hidden="true" />
            Command Reference · Cryptic Shell
          </span>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 border border-[#333333] bg-[#0d0d0d] text-[#ededed] rounded-[2px] uppercase">
              <Keyboard className="w-3 h-3" /> KB-ONLY
            </span>
            <span className="text-[10.5px] px-2 py-0.5 bg-white text-black font-bold rounded-[2px]">
              ? / ESC CLOSE
            </span>
          </div>
        </div>

        {/* Spacious 2-Column Command Matrix */}
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-5 text-[12px]">
          {/* Order & Smart Qty (Requires Enter) */}
          <section className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-white border-b border-[#242424] pb-1">
              ORDER ENTRY (ENTER)
            </div>
            <div className="space-y-1.5 text-zinc-300">
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">#5 10 all</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">Line 5 all days</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">#2 2m 1-5</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">2×Multiple</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">5 +10 1,3</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">Add/Sub (-5)</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">1-4 10 wd</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">Multi-line (we/odd/even)</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">cp 1 2-5</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">Copy day</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">5 fw</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">Fill week</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">5 c · clr all</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">Clear row / tab</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">a; b</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">Batch commands</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">round · x · exp</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">Round Mult / Export</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">imp · gui</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">Import file / Switch GUI</span>
              </div>
            </div>
          </section>

          {/* Zero-Enter Instant Navigation & Filters */}
          <section className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-white border-b border-[#242424] pb-1">
              INSTANT (NO ENTER)
            </div>
            <div className="space-y-1.5 text-zinc-300">
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">F1–F12</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">Jump to template</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">Tab / ⇧Tab</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">Next / prev template</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">tn / tp</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">Switch template</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">↑ / ↓ / ← / →</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">Scroll (⇧ faster)</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">#5 · g 45</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">Highlight / jump line</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">/milk</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">Live search (Esc clears)</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">f m · f o · f all</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">Live filter (⌥M/O/A)</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">⌘Z / ⇧⌘Z</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">Undo / Redo</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">Alt+↑ / ↓</code>
                <span className="text-[11.5px] text-[#9e9e9e] font-sans">Previous command</span>
              </div>
            </div>
          </section>
        </div>

        {/* Recent Executed Strip */}
        {recentCommands.length > 0 && (
          <div className="px-4 py-2.5 border-t border-[#1e1e1e] bg-[#080808]">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#8a8a8a] mb-1.5 inline-flex items-center gap-1.5">
              <History className="w-3 h-3" /> LOG RECENT
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              {recentCommands.slice(0, 3).map((item, idx) => (
                <div
                  key={`${item.raw}-${idx}`}
                  className="px-2 py-1 bg-[#111111] rounded-[2px] border border-[#242424]"
                >
                  <div className="text-[11px] font-bold text-white truncate">&gt; {item.raw}</div>
                  <div className="text-[10.5px] text-[#9a9a9a] truncate font-sans">{item.summary}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-4 py-2 border-t border-[#222222] bg-[#080808] text-[11px] text-[#9a9a9a] flex items-center justify-between">
          <span>Press ? or ESC to close and keep typing</span>
          <span className="font-bold text-white">⌘K Toggle Command Mode</span>
        </div>
      </div>
    </div>
  );
}
