import {
  BarChart3,
  Download,
  FileSpreadsheet,
  Keyboard,
  Moon,
  PackageCheck,
  Sun,
  Table2,
  WifiOff,
} from 'lucide-react';
import type { TabKey } from '../types/order';

interface HeaderProps {
  activeTab: TabKey;
  onChangeTab: (tab: TabKey) => void;
  storeInfo: string;
  hasData: boolean;
  dark: boolean;
  isOnline: boolean;
  lastSavedAt: string | null;
  onToggleTheme: () => void;
  onOpenShortcuts: () => void;
  onQuickExport: () => void;
}

const NAV_ITEMS: { key: TabKey; label: string; icon: typeof Table2 }[] = [
  { key: 'matrix', label: 'ตารางสั่งซื้อ', icon: Table2 },
  { key: 'dashboard', label: 'แดชบอร์ด', icon: BarChart3 },
  { key: 'export', label: 'นำเข้า / ส่งออก', icon: FileSpreadsheet },
];

export function Header({
  activeTab,
  onChangeTab,
  storeInfo,
  hasData,
  dark,
  isOnline,
  lastSavedAt,
  onToggleTheme,
  onOpenShortcuts,
  onQuickExport,
}: HeaderProps) {
  return (
    <header className="bg-white/85 dark:bg-[#111822]/90 backdrop-blur-md border-b border-zinc-200/80 dark:border-slate-800 sticky top-0 z-30 print:static">
      <div className="w-full px-2.5 sm:px-3.5 py-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-600 to-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm ring-1 ring-teal-500/20">
            <PackageCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-100 truncate leading-tight">
              Store Order Management{' '}
              <span className="ml-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-teal-50 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-700 align-middle">
                v{__APP_VERSION__}
              </span>
            </h1>
            <p className="text-xs text-zinc-500 dark:text-slate-400 truncate">{storeInfo}</p>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-1 bg-zinc-100 dark:bg-slate-800/80 p-1 rounded-xl">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChangeTab(key)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition flex items-center gap-1.5 whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-teal-700 text-teal-800 dark:text-white shadow-sm'
                    : 'text-zinc-600 dark:text-slate-300 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {isOnline ? (
            <span className="hidden lg:inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {lastSavedAt ? `ออนไลน์ · บันทึกแล้ว ${lastSavedAt}` : 'ออนไลน์ · บันทึกอัตโนมัติ'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
              <WifiOff className="w-3 h-3 shrink-0" />
              <span className="hidden sm:inline">ออฟไลน์ · บันทึกในเครื่องแล้ว</span>
            </span>
          )}
          <button
            type="button"
            onClick={onOpenShortcuts}
            aria-label="ดูคีย์ลัดทั้งหมด"
            title="คีย์ลัด (?)"
            className="w-8 h-8 rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-zinc-50 dark:hover:bg-slate-800 text-zinc-600 dark:text-slate-300 inline-flex items-center justify-center transition"
          >
            <Keyboard className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="สลับโหมดสว่างหรือมืด"
            title="สลับ Dark / Light Mode"
            className="w-8 h-8 rounded-lg border border-zinc-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-zinc-50 dark:hover:bg-slate-800 text-zinc-600 dark:text-slate-300 inline-flex items-center justify-center transition"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            disabled={!hasData}
            onClick={onQuickExport}
            className="h-8 px-2.5 rounded-lg bg-gradient-to-r from-teal-700 to-emerald-700 hover:from-teal-800 hover:to-emerald-800 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-medium transition flex items-center gap-1.5 shadow-sm whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">ส่งออก ExportSO</span>
          </button>
        </div>
      </div>

      <div className="md:hidden border-t border-zinc-100 dark:border-slate-800 px-3 py-2 flex items-center gap-1 overflow-x-auto bg-zinc-50/70 dark:bg-slate-900/50">
        {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onChangeTab(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap flex items-center gap-1 ${
                active
                  ? 'bg-white dark:bg-teal-700 text-teal-800 dark:text-white shadow-sm'
                  : 'text-zinc-600 dark:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
