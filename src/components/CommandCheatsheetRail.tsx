import { Keyboard, Terminal } from 'lucide-react';

export interface RecentCommandItem {
  raw: string;
  summary: string;
}

interface CommandCheatsheetRailProps {
  recentCommands?: RecentCommandItem[];
}

export function CommandCheatsheetRail(_props: CommandCheatsheetRailProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="OrderDesk Command Reference"
      className="terminal-mouse-lock fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-[2px] p-4 select-none font-mono print:hidden"
    >
      <div className="w-full max-w-[720px] rounded-none border border-[#2f2f35] bg-[#09090b] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-2.5 border-b border-[#222228] bg-[#111114] flex items-center justify-between gap-2">
          <span className="font-bold text-white inline-flex items-center gap-2 text-[13px] tracking-wide">
            <Terminal className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            OrderDesk · Command Reference
          </span>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 border border-[#33333b] bg-[#0d0d10] text-[#d4d4d8] rounded-none uppercase">
              <Keyboard className="w-3 h-3 text-emerald-400" /> KB-ONLY
            </span>
            <span className="text-[10.5px] px-2 py-0.5 bg-emerald-400 text-black font-bold rounded-none">
              ? / ESC CLOSE
            </span>
          </div>
        </div>

        {/* Complete Deduplicated 2-Column Command Matrix */}
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-6 text-[12px]">
          <section className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 border-b border-[#222228] pb-1">
              Order &amp; Edit (Enter)
            </div>
            <div className="space-y-1.5 text-zinc-300">
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-emerald-300">#5 10 all</code>
                <span className="text-[11.5px] text-[#9e9ea6] font-sans">Set qty line 5, all days</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-emerald-300">#2 2m 1-5</code>
                <span className="text-[11.5px] text-[#9e9ea6] font-sans">2× Multiple on days 1–5</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-emerald-300">5 +10 1,3</code>
                <span className="text-[11.5px] text-[#9e9ea6] font-sans">Add / subtract (-5)</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-emerald-300">1-4 10 wd</code>
                <span className="text-[11.5px] text-[#9e9ea6] font-sans">Range (wd/we/odd/even)</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-sky-300">cp 1 2-5</code>
                <span className="text-[11.5px] text-[#9e9ea6] font-sans">Copy day 1 → 2–5</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-sky-300">5 fw</code>
                <span className="text-[11.5px] text-[#9e9ea6] font-sans">Fill day 1 across week</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-rose-300">5 c · clr all</code>
                <span className="text-[11.5px] text-[#9e9ea6] font-sans">Clear row / active tab</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">a; b</code>
                <span className="text-[11.5px] text-[#9e9ea6] font-sans">Batch commands</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-amber-300">round</code>
                <span className="text-[11.5px] text-[#9e9ea6] font-sans">Auto-round invalid mult</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-emerald-300">x · exp</code>
                <span className="text-[11.5px] text-[#9e9ea6] font-sans">Open Export pre-flight</span>
              </div>
            </div>
          </section>

          <section className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400 border-b border-[#222228] pb-1">
              Navigate, Filter &amp; System
            </div>
            <div className="space-y-1.5 text-zinc-300">
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">F1–F12 · t &lt;id&gt;</code>
                <span className="text-[11.5px] text-[#9e9ea6] font-sans">Jump to template</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">Tab / ⇧Tab · tn / tp</code>
                <span className="text-[11.5px] text-[#9e9ea6] font-sans">Next / prev template</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">↑ ↓ ← →</code>
                <span className="text-[11.5px] text-[#9e9ea6] font-sans">Scroll grid (⇧ faster)</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">#5 · g 45</code>
                <span className="text-[11.5px] text-[#9e9ea6] font-sans">Highlight / jump line</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-amber-300">/text</code>
                <span className="text-[11.5px] text-[#9e9ea6] font-sans">Live search (Esc clear)</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-sky-300">gr &lt;name&gt; · gr all</code>
                <span className="text-[11.5px] text-[#9e9ea6] font-sans">Filter group / reset</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-amber-300">f m · f o · f all</code>
                <span className="text-[11.5px] text-[#9e9ea6] font-sans">Invalid / ordered / reset</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">u / r · ⌘Z / ⇧⌘Z</code>
                <span className="text-[11.5px] text-[#9e9ea6] font-sans">Undo / Redo</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">Alt+↑ / Alt+↓</code>
                <span className="text-[11.5px] text-[#9e9ea6] font-sans">Command history</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <code className="font-bold text-white">? · Esc</code>
                <span className="text-[11.5px] text-[#9e9ea6] font-sans">Toggle / close panel</span>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-[#222228] bg-[#060608] text-[11px] text-[#9a9aa2] flex items-center justify-between">
          <span>Press ? or ESC to close · All mouse clicks blocked</span>
          <span className="font-semibold text-white">Close &amp; reopen app to switch mode</span>
        </div>
      </div>
    </div>
  );
}
