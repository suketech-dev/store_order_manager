import {
  AlertTriangle,
  Archive,
  CheckCircle2,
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
  onExportSeparateXlsx: () => void;
  onExportCombinedZip: () => void;
  onClearAll: () => void;
}

export function ExportView({
  hasData,
  storeCode,
  storeName,
  templates,
  onExportSeparateXlsx,
  onExportCombinedZip,
  onClearAll,
}: ExportViewProps) {
  const sorted = sortTemplates(templates);

  return (
    <div className="space-y-4 pb-6 view-animate max-w-4xl mx-auto w-full">
      {/* 2 Export Choices Only: Separate Templates (.zip) vs Combined Template (.xlsx) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          disabled={!hasData}
          onClick={onExportSeparateXlsx}
          className="text-left rounded-xl border border-emerald-500/40 bg-[#0a0a0a] hover:bg-[#0e1411] disabled:opacity-40 disabled:cursor-not-allowed p-5 transition flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
              <Archive className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              .XLSX · D365FO
            </span>
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Separate Templates</h3>
            <p className="text-xs text-[#8a8a8a] mt-1">
              Download each .xlsx separately with original D365FO filenames.
            </p>
          </div>
        </button>

        <button
          type="button"
          disabled={!hasData}
          onClick={onExportCombinedZip}
          className="text-left rounded-xl border border-[#262626] hover:border-[#404040] bg-[#0a0a0a] hover:bg-[#111111] disabled:opacity-40 disabled:cursor-not-allowed p-5 transition flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#141414] border border-[#2e2e2e] text-[#ededed] flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-[#141414] text-[#a1a1a1] border border-[#2e2e2e]">
              .ZIP · D365FO
            </span>
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Combined Template</h3>
            <p className="text-xs text-[#8a8a8a] mt-1">
              1 ZIP containing separate .xlsx files with original D365FO filenames.
            </p>
          </div>
        </button>
      </div>

      {/* Template Status Table */}
      <div className="bg-[#0a0a0a] border border-[#262626] rounded-xl overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#262626] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#ededed]">
            <span>Templates ({sorted.length})</span>
            {(storeCode || storeName) && (
              <span className="font-mono font-normal text-[#8a8a8a]">
                · {storeCode} {storeName}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded border border-amber-500/30 bg-amber-500/10 text-amber-300">
              <Lock className="w-2.5 h-2.5" /> QTY ONLY
            </span>
            <button
              type="button"
              onClick={onClearAll}
              className="h-7 px-2.5 rounded border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-[11px] font-medium inline-flex items-center gap-1 transition"
            >
              <Trash2 className="w-3 h-3" /> Clear
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#111111] text-[#8a8a8a] uppercase">
              <tr>
                <th className="px-4 py-2 text-left font-medium">ID</th>
                <th className="px-4 py-2 text-left font-medium">Filename</th>
                <th className="px-3 py-2 text-center font-medium">Days</th>
                <th className="px-3 py-2 text-right font-medium">Ordered</th>
                <th className="px-3 py-2 text-right font-medium">Units</th>
                <th className="px-4 py-2 text-center font-medium">XML</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a1a1a]">
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-[#737373]">
                    No templates loaded.
                  </td>
                </tr>
              ) : (
                sorted.map((tpl) => {
                  const hasOrig = Boolean(getOriginalWorkbookEntry(tpl.id));
                  const ordered = tpl.items.filter((it) => itemTotal(it) > 0).length;
                  const units = tpl.items.reduce((s, it) => s + itemTotal(it), 0);
                  return (
                    <tr key={tpl.id} className="hover:bg-[#111111]/60 transition">
                      <td className="px-4 py-2 font-mono font-semibold text-white">{tpl.id}</td>
                      <td className="px-4 py-2 text-[#a1a1a1] font-mono truncate max-w-[260px]" title={tpl.file}>
                        {tpl.file}
                      </td>
                      <td className="px-3 py-2 text-center tabular-nums text-[#a1a1a1]">{tpl.days.length}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-[#ededed]">{ordered}/{tpl.items.length}</td>
                      <td className="px-3 py-2 text-right tabular-nums font-semibold text-emerald-400">
                        {units.toLocaleString()}
                      </td>
                      <td className="px-4 py-2 text-center">
                        {hasOrig ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" /> OK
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
