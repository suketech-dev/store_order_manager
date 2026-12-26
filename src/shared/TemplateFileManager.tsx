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

  const sorted = [...templates].sort((a, b) =>
    a.id.localeCompare(b.id, undefined, { numeric: true }),
  );
  const xmlReadyCount = sorted.filter((t) => Boolean(getOriginalWorkbookEntry(t.id))).length;

  return (
    <section
      aria-label="Template File Manager"
      className="w-full max-w-4xl mx-auto mt-6 rounded-xl border border-[#e5e5e5] bg-white overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-[#e5e5e5] flex flex-wrap items-center justify-between gap-2 bg-[#ffffff]">
        <div className="flex items-center gap-2 text-sm text-[#1a1a1a]">
          <FileSpreadsheet className="w-4 h-4 text-[#e37151]" />
          <span className="font-semibold">Loaded Templates ({sorted.length})</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-[#e5e5e5]/60 text-[#333333] tabular-nums">
            XML Lock {xmlReadyCount}/{sorted.length}
          </span>
          {lastSavedAt && (
            <span className="text-xs text-[#666666] hidden sm:inline">
              Saved {lastSavedAt}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onAddFiles}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#4495d4] text-[#111827] hover:opacity-90 transition-opacity"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Files
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#e5e5e5] text-[#666666] bg-[#fafafa]">
              <th scope="col" className="px-3 py-2 text-left font-medium">ID</th>
              <th scope="col" className="px-3 py-2 text-left font-medium">File</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">SKUs</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Units</th>
              <th scope="col" className="px-3 py-2 text-center font-medium">XML</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((tpl) => {
              const orderedSkus = tpl.items.filter((it) => itemTotal(it) > 0).length;
              const units = tpl.items.reduce((sum, it) => sum + itemTotal(it), 0);
              const xmlOk = Boolean(getOriginalWorkbookEntry(tpl.id));
              return (
                <tr key={tpl.id} className="border-b border-[#e5e5e5]/70 last:border-b-0 hover:bg-[#fafafa]">
                  <td className="px-3 py-2 font-semibold text-[#1a1a1a] whitespace-nowrap">{tpl.id}</td>
                  <td className="px-3 py-2 text-[#444444] truncate max-w-[260px]" title={tpl.file}>{tpl.file}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-[#333333] whitespace-nowrap">
                    {orderedSkus}/{tpl.items.length}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums font-medium text-[#1a1a1a] whitespace-nowrap">
                    {units.toLocaleString()}
                  </td>
                  <td className="px-3 py-2 text-center whitespace-nowrap">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        xmlOk ? 'bg-[#5b9e4d]/15 text-[#5b9e4d]' : 'bg-[#de5833]/15 text-[#e37151]'
                      }`}
                    >
                      {xmlOk ? 'OK' : 'Missing'}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onClearTemplateQty(tpl.id)}
                        disabled={units === 0}
                        title={`Clear Qty for ${tpl.id}`}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#e5e5e5] text-[#444444] hover:bg-[#e5e5e5]/40 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Clear Qty
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTemplate(tpl.id)}
                        title={`Delete ${tpl.id}`}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#e5e5e5] text-[#e37151] hover:bg-[#de5833]/10"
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

      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-[#e5e5e5] bg-[#fafafa]">
        <div className="flex flex-wrap items-center gap-2">
          {onExportSeparateXlsx && (
            <button
              type="button"
              onClick={onExportSeparateXlsx}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#5b9e4d]/40 bg-white text-[#5b9e4d] hover:bg-[#5b9e4d]/10 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export .xlsx (Separate)
            </button>
          )}
          {onExportCombinedZip && (
            <button
              type="button"
              onClick={onExportCombinedZip}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5b9e4d] text-white hover:opacity-90 transition-opacity"
            >
              <FileArchive className="w-3.5 h-3.5" />
              Export .zip (D365FO)
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#e5e5e5] text-[#e37151] hover:bg-[#de5833]/5 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear All
        </button>
      </div>
    </section>
  );
}
