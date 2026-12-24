import {
  AlertTriangle,
  Archive,
  ArrowUpRight,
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
    <div className="space-y-8 pb-8 view-animate max-w-4xl mx-auto w-full pt-4">
      {/* Vercel-style Page Heading */}
      <div className="flex flex-wrap items-end justify-between gap-2 pb-4 border-b border-[#1f1f1f]">
        <div>
          <h1 className="text-lg font-semibold text-white tracking-tight">Export File</h1>
          <p className="text-xs text-[#888888] mt-0.5 font-mono">
            {storeCode || storeName ? `${storeCode} ${storeName}`.trim() : 'Workspace'} · {sorted.length} templates
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#888888]">
            <Lock className="w-3 h-3 text-amber-400" /> QTY ONLY
          </span>
          <button
            type="button"
            onClick={onClearAll}
            className="h-8 px-3 rounded-md border border-[#242424] bg-[#0a0a0a] hover:bg-[#1a0f0f] hover:border-rose-500/40 text-[#a1a1a1] hover:text-rose-300 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear
          </button>
        </div>
      </div>

      {/* 2 Export Choices — Vercel Card Architecture */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          disabled={!hasData}
          onClick={onExportSeparateXlsx}
          className="group text-left rounded-lg border border-[#2a2a2a] hover:border-white/70 bg-[#0a0a0a] hover:bg-[#0f0f0f] disabled:opacity-40 disabled:cursor-not-allowed p-5 transition-colors flex flex-col justify-between gap-5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="w-9 h-9 rounded-md bg-white text-black flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#888888] group-hover:text-white transition-colors">
              .XLSX <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white tracking-tight">Separate Templates</h3>
            <p className="text-xs text-[#888888] mt-1 leading-relaxed">
              Download each .xlsx separately with original D365FO filenames.
            </p>
          </div>
        </button>

        <button
          type="button"
          disabled={!hasData}
          onClick={onExportCombinedZip}
          className="group text-left rounded-lg border border-[#242424] hover:border-[#555555] bg-[#0a0a0a] hover:bg-[#0f0f0f] disabled:opacity-40 disabled:cursor-not-allowed p-5 transition-colors flex flex-col justify-between gap-5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="w-9 h-9 rounded-md bg-[#171717] border border-[#2a2a2a] text-white flex items-center justify-center shrink-0">
              <Archive className="w-4 h-4" />
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#888888] group-hover:text-white transition-colors">
              .ZIP <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white tracking-tight">Combined Template</h3>
            <p className="text-xs text-[#888888] mt-1 leading-relaxed">
              1 ZIP containing separate .xlsx files with original D365FO filenames.
            </p>
          </div>
        </button>
      </div>

      {/* Vercel-style XML Status List */}
      <div className="border border-[#1f1f1f] rounded-lg overflow-hidden bg-[#0a0a0a]">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="text-[#666666] uppercase border-b border-[#1f1f1f] bg-[#050505]">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium tracking-wider text-[10px]">ID</th>
                <th className="px-4 py-2.5 text-left font-medium tracking-wider text-[10px]">Filename</th>
                <th className="px-3 py-2.5 text-center font-medium tracking-wider text-[10px]">Days</th>
                <th className="px-3 py-2.5 text-right font-medium tracking-wider text-[10px]">Ordered</th>
                <th className="px-3 py-2.5 text-right font-medium tracking-wider text-[10px]">Units</th>
                <th className="px-4 py-2.5 text-center font-medium tracking-wider text-[10px]">XML</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a1a1a]">
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#666666]">
                    No templates loaded.
                  </td>
                </tr>
              ) : (
                sorted.map((tpl) => {
                  const hasOrig = Boolean(getOriginalWorkbookEntry(tpl.id));
                  const ordered = tpl.items.filter((it) => itemTotal(it) > 0).length;
                  const units = tpl.items.reduce((s, it) => s + itemTotal(it), 0);
                  return (
                    <tr key={tpl.id} className="hover:bg-[#111111] transition-colors">
                      <td className="px-4 py-2.5 font-mono font-medium text-white">{tpl.id}</td>
                      <td className="px-4 py-2.5 text-[#888888] font-mono truncate max-w-[260px]" title={tpl.file}>
                        {tpl.file}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono tabular-nums text-[#888888]">{tpl.days.length}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#ededed]">{ordered}/{tpl.items.length}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums font-medium text-emerald-400">
                        {units.toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 text-center">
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
