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
  const hasQty = sorted.some((t) => t.items.some((it) => itemTotal(it) > 0));
  const canExport = hasData && hasQty;

  return (
    <div className="space-y-8 pb-8 view-animate max-w-4xl mx-auto w-full pt-4 text-[#111827]">
      <div className="flex flex-wrap items-end justify-between gap-2 pb-4 border-b border-[#e5e5e5]">
        <div>
          <h1 className="text-lg font-bold text-[#111827] tracking-tight">Export File</h1>
          <p className="text-xs text-[#64748b] mt-0.5 font-mono">
            {storeCode || storeName ? `${storeCode} ${storeName}`.trim() : 'Workspace'} · {sorted.length} {sorted.length === 1 ? 'template' : 'templates'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#e37151] font-semibold">
            <Lock className="w-3 h-3" /> QTY ONLY
          </span>
          <button
            type="button"
            onClick={onClearAll}
            className="h-8 px-3 rounded-md border border-[#e37151]/60 bg-[#ffffff] hover:bg-[#de5833] hover:border-[#de5833] hover:text-[#ffffff] text-[#de5833] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear All
          </button>
        </div>
      </div>

      {!hasQty && (
        <p className="text-xs font-semibold text-[#111827]">No quantities ordered yet (ยังไม่มียอดสั่ง). Enter quantities to export.</p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          disabled={!canExport}
          onClick={onExportSeparateXlsx}
          className="group text-left rounded-lg border border-[#e5e5e5] hover:border-[#5b9e4d] bg-[#ffffff] disabled:opacity-40 disabled:cursor-not-allowed p-5 transition-colors flex flex-col justify-between gap-5 shadow-sm"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="w-9 h-9 rounded-md bg-[#5b9e4d] text-[#ffffff] flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#5b9e4d] font-semibold">
              .XLSX <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#111827] tracking-tight">Separate Templates</h3>
            <p className="text-xs text-[#64748b] mt-1 leading-relaxed">
              Download each .xlsx separately with original D365FO filenames.
            </p>
          </div>
        </button>

        <button
          type="button"
          disabled={!canExport}
          onClick={onExportCombinedZip}
          className="group text-left rounded-lg border border-[#e5e5e5] hover:border-[#4495d4] bg-[#ffffff] disabled:opacity-40 disabled:cursor-not-allowed p-5 transition-colors flex flex-col justify-between gap-5 shadow-sm"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="w-9 h-9 rounded-md bg-[#4495d4] text-[#ffffff] flex items-center justify-center shrink-0">
              <Archive className="w-4 h-4" />
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#4495d4] font-semibold">
              .ZIP <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#111827] tracking-tight">Download ZIP</h3>
            <p className="text-xs text-[#64748b] mt-1 leading-relaxed">
              All .xlsx files in one ZIP, with original D365FO filenames.
            </p>
          </div>
        </button>
      </div>

      <div className="border border-[#e5e5e5] rounded-lg overflow-hidden bg-[#ffffff] shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="text-[#111827] uppercase bg-[#e5e5e5]/70 border-b border-[#e5e5e5]">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold tracking-wider text-[11px]">ID</th>
                <th className="px-4 py-2.5 text-left font-semibold tracking-wider text-[11px]">Filename</th>
                <th className="px-3 py-2.5 text-center font-semibold tracking-wider text-[11px]">Days</th>
                <th className="px-3 py-2.5 text-right font-semibold tracking-wider text-[11px]">Ordered</th>
                <th className="px-3 py-2.5 text-right font-semibold tracking-wider text-[11px]">Units</th>
                <th className="px-4 py-2.5 text-center font-semibold tracking-wider text-[11px]">XML</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e5e5]">
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#64748b]">
                    No templates loaded.
                  </td>
                </tr>
              ) : (
                sorted.map((tpl) => {
                  const hasOrig = Boolean(getOriginalWorkbookEntry(tpl.id));
                  const ordered = tpl.items.filter((it) => itemTotal(it) > 0).length;
                  const units = tpl.items.reduce((s, it) => s + itemTotal(it), 0);
                  return (
                    <tr key={tpl.id} className="hover:bg-[#f5f9fd] transition-colors">
                      <td className="px-4 py-2.5 font-mono font-bold text-[#4495d4]">{tpl.id}</td>
                      <td className="px-4 py-2.5 text-[#475569] font-mono truncate max-w-[260px]" title={tpl.file}>
                        {tpl.file}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono tabular-nums text-[#64748b]">{tpl.days.length}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#111827]">{ordered}/{tpl.items.length}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums font-bold text-[#5b9e4d]">
                        {units.toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        {hasOrig ? (
                          <span className="inline-flex items-center gap-1 text-[#5b9e4d] font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> OK
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#de5833] font-semibold">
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
