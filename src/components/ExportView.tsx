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
    <div className="space-y-8 pb-8 view-animate max-w-4xl mx-auto w-full pt-4 text-[#000000]">
      <div className="flex flex-wrap items-end justify-between gap-2 pb-4 border-b border-[#000000]">
        <div>
          <h1 className="text-lg font-bold text-[#000000] tracking-tight">Export File</h1>
          <p className="text-xs text-[#000000]/65 mt-0.5 font-mono">
            {storeCode || storeName ? `${storeCode} ${storeName}`.trim() : 'Workspace'} · {sorted.length} templates
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#000000]/75">
            <Lock className="w-3 h-3 text-[#f50537]" /> QTY ONLY
          </span>
          <button
            type="button"
            onClick={onClearAll}
            className="h-8 px-3 rounded-md border border-[#000000] bg-[#ffffff] hover:bg-[#f50537] hover:border-[#f50537] hover:text-[#ffffff] text-[#000000] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          disabled={!hasData}
          onClick={onExportSeparateXlsx}
          className="group text-left rounded-lg border-2 border-[#000000] hover:border-[#f50537] bg-[#ffffff] disabled:opacity-40 disabled:cursor-not-allowed p-5 transition-colors flex flex-col justify-between gap-5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="w-9 h-9 rounded-md bg-[#f50537] text-[#ffffff] flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#000000] group-hover:text-[#f50537] font-semibold transition-colors">
              .XLSX <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#000000] tracking-tight">Separate Templates</h3>
            <p className="text-xs text-[#000000]/65 mt-1 leading-relaxed">
              Download each .xlsx separately with original D365FO filenames.
            </p>
          </div>
        </button>

        <button
          type="button"
          disabled={!hasData}
          onClick={onExportCombinedZip}
          className="group text-left rounded-lg border-2 border-[#000000] hover:border-[#f50537] bg-[#000000] text-[#ffffff] disabled:opacity-40 disabled:cursor-not-allowed p-5 transition-colors flex flex-col justify-between gap-5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="w-9 h-9 rounded-md bg-[#ffffff] text-[#000000] flex items-center justify-center shrink-0">
              <Archive className="w-4 h-4" />
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#ffffff]/80 group-hover:text-[#f50537] font-semibold transition-colors">
              .ZIP <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#ffffff] tracking-tight">Combined Template</h3>
            <p className="text-xs text-[#ffffff]/70 mt-1 leading-relaxed">
              1 ZIP containing separate .xlsx files with original D365FO filenames.
            </p>
          </div>
        </button>
      </div>

      <div className="border border-[#000000] rounded-lg overflow-hidden bg-[#ffffff]">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="text-[#ffffff] uppercase bg-[#000000]">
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
                  <td colSpan={6} className="px-4 py-8 text-center text-[#000000]/50">
                    No templates loaded.
                  </td>
                </tr>
              ) : (
                sorted.map((tpl) => {
                  const hasOrig = Boolean(getOriginalWorkbookEntry(tpl.id));
                  const ordered = tpl.items.filter((it) => itemTotal(it) > 0).length;
                  const units = tpl.items.reduce((s, it) => s + itemTotal(it), 0);
                  return (
                    <tr key={tpl.id} className="hover:bg-[#f5f5f5] transition-colors">
                      <td className="px-4 py-2.5 font-mono font-bold text-[#000000]">{tpl.id}</td>
                      <td className="px-4 py-2.5 text-[#000000]/70 font-mono truncate max-w-[260px]" title={tpl.file}>
                        {tpl.file}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono tabular-nums text-[#000000]/70">{tpl.days.length}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#000000]">{ordered}/{tpl.items.length}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums font-bold text-[#f50537]">
                        {units.toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        {hasOrig ? (
                          <span className="inline-flex items-center gap-1 text-[#000000] font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#f50537]" /> OK
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#f50537] font-semibold">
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
