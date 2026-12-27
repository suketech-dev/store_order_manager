import { sortTemplates } from '../utils/orderMath';
import { Download, FileArchive, FileSpreadsheet, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { getOriginalWorkbookEntry } from '../parsers/exportPatcher';
import type { OrderTemplate } from '../types/order';
import { itemTotal } from '../utils/orderMath';

export interface TemplateFileManagerProps {
  templates: OrderTemplate[];
  lastSavedAt?: string | null;
  onAddFiles: () => void;
  onClearTemplateQty: (tplId: string) => void;
  onDeleteTemplate: (tplId: string) => void;
  onClearAll: () => void;
  onExportSeparateXlsx?: () => void;
  onExportCombinedZip?: () => void;
}

export function TemplateFileManager({
  templates,
  lastSavedAt,
  onAddFiles,
  onClearTemplateQty,
  onDeleteTemplate,
  onClearAll,
  onExportSeparateXlsx,
  onExportCombinedZip,
}: TemplateFileManagerProps) {
  if (templates.length === 0) return null;

  const sorted = sortTemplates(templates);
  const hasQty = templates.some((t) => t.items.some((it) => itemTotal(it) > 0));
  const xmlReadyCount = sorted.filter((t) => Boolean(getOriginalWorkbookEntry(t.id))).length;

  return (
    <section
      aria-label="Template File Manager"
      className="w-full flex-1 min-h-0 flex flex-col rounded-xl border border-[#e5e5e5] bg-[#ffffff] overflow-hidden"
    >
      {/* Header */}
      <div className="shrink-0 px-4 py-3 border-b border-[#e5e5e5] flex items-center justify-between gap-3 bg-[#ffffff]">
        <div className="flex items-center gap-2.5 text-sm text-[#111827] min-w-0">
          <FileSpreadsheet className="w-4 h-4 text-[#de5833] shrink-0" />
          <span className="font-semibold">Loaded Templates ({sorted.length})</span>
          <span className="text-[12px] px-2 py-0.5 rounded-full bg-[#e5e5e5] text-[#111827] font-medium tabular-nums shrink-0">
            XML {xmlReadyCount}/{sorted.length}
          </span>
          {lastSavedAt && (
            <span className="text-[12px] text-[#111827]/70 truncate">
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onAddFiles}
          className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-[#4495d4] bg-[#ffffff] text-[#111827] hover:bg-[#4495d4]/10 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Add / Replace
        </button>
      </div>

      {/* Scrollable Table */}
      <div className="flex-1 min-h-0 overflow-auto">
        <table className="w-full text-xs border-collapse">
          <thead className="sticky top-0 z-10 bg-[#e5e5e5]/60">
            <tr className="border-b border-[#e5e5e5] text-[#111827]">
              <th scope="col" className="px-4 py-2.5 text-left font-semibold">ID</th>
              <th scope="col" className="px-4 py-2.5 text-left font-semibold">File</th>
              <th scope="col" className="px-4 py-2.5 text-right font-semibold">SKUs</th>
              <th scope="col" className="px-4 py-2.5 text-right font-semibold">Units</th>
              <th scope="col" className="px-4 py-2.5 text-center font-semibold">XML</th>
              <th scope="col" className="px-4 py-2.5 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((tpl) => {
              const orderedSkus = tpl.items.filter((it) => itemTotal(it) > 0).length;
              const units = tpl.items.reduce((sum, it) => sum + itemTotal(it), 0);
              const xmlOk = Boolean(getOriginalWorkbookEntry(tpl.id));
              return (
                <tr key={tpl.id} className="border-b border-[#e5e5e5] last:border-b-0 bg-[#ffffff] hover:bg-[#e5e5e5]/25 transition-colors">
                  <td className="px-4 py-2.5 font-semibold text-[#111827] whitespace-nowrap">{tpl.id}</td>
                  <td className="px-4 py-2.5 text-[#111827]/85 truncate max-w-[340px]" title={tpl.file}>{tpl.file}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-[#111827] whitespace-nowrap">
                    {orderedSkus}/{tpl.items.length}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-[#111827] whitespace-nowrap">
                    {units.toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 text-center whitespace-nowrap">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[12px] font-semibold ${
                        xmlOk ? 'bg-[#5b9e4d]/20 text-[#111827]' : 'bg-[#e37151]/25 text-[#111827]'
                      }`}
                    >
                      {xmlOk ? 'OK' : 'Missing'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onClearTemplateQty(tpl.id)}
                        disabled={units === 0}
                        title={`Clear Qty for ${tpl.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#e5e5e5] bg-[#ffffff] text-[#111827] font-medium hover:bg-[#e5e5e5]/40 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Clear Qty
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTemplate(tpl.id)}
                        title={`Delete ${tpl.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#e5e5e5] bg-[#ffffff] text-[#64748b] hover:border-[#e37151] hover:text-[#de5833] font-medium hover:bg-[#e37151]/10 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer Actions */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3 border-t border-[#e5e5e5] bg-[#ffffff]">
        <div className="flex items-center gap-2">
          {onExportSeparateXlsx && (
            <button
              type="button"
              onClick={onExportSeparateXlsx}
              disabled={!hasQty}
              title={hasQty ? undefined : 'ยังไม่มียอดสั่ง'}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-[#5b9e4d] bg-[#ffffff] text-[#111827] hover:bg-[#5b9e4d]/10 transition-colors disabled:opacity-35 disabled:pointer-events-none"
            >
              <Download className="w-3.5 h-3.5 text-[#5b9e4d]" />
              Export .xlsx (Separate)
            </button>
          )}
          {onExportCombinedZip && (
            <button
              type="button"
              onClick={onExportCombinedZip}
              disabled={!hasQty}
              title={hasQty ? undefined : 'ยังไม่มียอดสั่ง'}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-[#5b9e4d] bg-[#5b9e4d] text-[#111827] hover:opacity-90 transition-opacity disabled:opacity-35 disabled:pointer-events-none"
            >
              <FileArchive className="w-3.5 h-3.5" />
              Export .zip (D365FO)
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-[#e37151] bg-[#ffffff] text-[#de5833] hover:bg-[#e37151]/10 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear All
        </button>
      </div>
    </section>
  );
}
