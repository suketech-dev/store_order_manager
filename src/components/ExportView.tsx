import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Lock,
  Trash2,
} from 'lucide-react';
import type { OrderTemplate } from '../types/order';
import { getOriginalWorkbookEntry } from '../parsers/exportPatcher';
import { itemTotal, sortTemplates } from '../utils/orderMath';

interface ExportViewProps {
  hasData: boolean;
  storeCode: string;
  storeName: string;
  templates: OrderTemplate[];
  onExportCurrentXlsx: () => void;
  onExportAllXlsx: () => void;
  onExportSeparateXlsx: () => void;
  onExportZipForD365: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onClearAll: () => void;
}

export function ExportView({
  hasData,
  storeCode,
  storeName,
  templates,
  onExportCurrentXlsx,
  onExportAllXlsx,
  onExportSeparateXlsx,
  onExportZipForD365,
  onExportCsv,
  onExportJson,
  onClearAll,
}: ExportViewProps) {
  const sorted = sortTemplates(templates);

  return (
    <div className="space-y-4 pb-6 view-animate max-w-5xl mx-auto w-full">
      {/* Primary Export Card (1-Click ZIP) */}
      <div className="bg-[#0a0a0a] border border-[#262626] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#ededed]">Export Order Files</h3>
              <p className="text-xs text-[#8a8a8a] mt-0.5">
                Runs Pre-Flight checks and preserves original D365FO template XML and filenames.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={!hasData}
            onClick={onExportZipForD365}
            className="h-11 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-black text-sm font-semibold inline-flex items-center justify-center gap-2 transition shadow-sm whitespace-nowrap"
          >
            <Archive className="w-4 h-4" /> Download ZIP (Separate Files for D365FO)
          </button>
        </div>

        {/* Secondary Export Formats */}
        <div className="pt-4 border-t border-[#1f1f1f] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono text-[#737373] mr-1">OTHER FORMATS:</span>
            <button
              type="button"
              disabled={!hasData}
              onClick={onExportSeparateXlsx}
              className="h-8 px-3 rounded-lg border border-[#262626] bg-[#111111] hover:bg-[#1a1a1a] disabled:opacity-40 disabled:cursor-not-allowed text-[#ededed] text-xs font-medium inline-flex items-center gap-1.5 transition"
            >
              <Download className="w-3 h-3 text-emerald-400" /> Separate .xlsx
            </button>
            <button
              type="button"
              disabled={!hasData}
              onClick={onExportCurrentXlsx}
              className="h-8 px-3 rounded-lg border border-[#262626] bg-[#111111] hover:bg-[#1a1a1a] disabled:opacity-40 disabled:cursor-not-allowed text-[#ededed] text-xs font-medium inline-flex items-center gap-1.5 transition"
            >
              <Download className="w-3 h-3 text-sky-400" /> Current Template
            </button>
            <button
              type="button"
              disabled={!hasData}
              onClick={onExportAllXlsx}
              className="h-8 px-3 rounded-lg border border-[#262626] bg-[#111111] hover:bg-[#1a1a1a] disabled:opacity-40 disabled:cursor-not-allowed text-[#a1a1a1] hover:text-white text-xs font-medium transition"
            >
              Combined .xlsx
            </button>
            <button
              type="button"
              disabled={!hasData}
              onClick={onExportCsv}
              className="h-8 px-3 rounded-lg border border-[#262626] bg-[#111111] hover:bg-[#1a1a1a] disabled:opacity-40 disabled:cursor-not-allowed text-[#a1a1a1] hover:text-white text-xs font-medium transition"
            >
              .csv
            </button>
            <button
              type="button"
              disabled={!hasData}
              onClick={onExportJson}
              className="h-8 px-3 rounded-lg border border-[#262626] bg-[#111111] hover:bg-[#1a1a1a] disabled:opacity-40 disabled:cursor-not-allowed text-[#a1a1a1] hover:text-white text-xs font-medium transition"
            >
              Backup .json
            </button>
          </div>

          <button
            type="button"
            onClick={onClearAll}
            className="h-8 px-3 rounded-lg border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-medium inline-flex items-center gap-1.5 transition shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear All Data
          </button>
        </div>
      </div>

      {/* Read-only D365FO template status */}
      <div className="bg-[#0a0a0a] border border-[#262626] rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#262626] flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-semibold text-[#ededed]">
            D365FO Original Template Status
            {(storeCode || storeName) && (
              <span className="ml-2 text-xs font-normal text-[#8a8a8a]">
                · {storeCode} {storeName}
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30">
            <Lock className="w-3 h-3" />
            Locked Template · Qty Only
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#111111] text-[#8a8a8a] uppercase">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Template</th>
                <th className="px-4 py-2.5 text-left font-medium">Original Filename</th>
                <th className="px-3 py-2.5 text-center font-medium">Days</th>
                <th className="px-3 py-2.5 text-right font-medium">SKU</th>
                <th className="px-3 py-2.5 text-right font-medium">Ordered</th>
                <th className="px-3 py-2.5 text-right font-medium">Total Units</th>
                <th className="px-4 py-2.5 text-center font-medium">Original XML</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1f1f1f]">
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#737373]">
                    No templates loaded yet.
                  </td>
                </tr>
              ) : (
                sorted.map((tpl) => {
                  const hasOrig = Boolean(getOriginalWorkbookEntry(tpl.id));
                  const ordered = tpl.items.filter((it) => itemTotal(it) > 0).length;
                  const units = tpl.items.reduce((s, it) => s + itemTotal(it), 0);
                  return (
                    <tr key={tpl.id} className="hover:bg-[#111111]/60 transition">
                      <td className="px-4 py-2.5 font-mono font-semibold text-white">{tpl.id}</td>
                      <td className="px-4 py-2.5 text-[#a1a1a1] font-mono truncate max-w-[260px]" title={tpl.file}>
                        {tpl.file}
                      </td>
                      <td className="px-3 py-2.5 text-center tabular-nums text-[#a1a1a1]">{tpl.days.length}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-[#a1a1a1]">{tpl.items.length}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-[#ededed]">{ordered}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums font-semibold text-emerald-400">
                        {units.toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        {hasOrig ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-300 font-medium">
                            <AlertTriangle className="w-3.5 h-3.5" /> Missing
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
