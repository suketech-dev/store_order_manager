import { useState } from 'react';
import { ArrowRight, CheckCircle2, FileSpreadsheet, Lock, UploadCloud } from 'lucide-react';
import type { OrderTemplate } from '../types/order';
import { itemTotal, sortTemplates } from '../utils/orderMath';

interface ImportStepScreenProps {
  templates: OrderTemplate[];
  storeInfo: string;
  onPickFiles: () => void;
  onDropFiles: (files: FileList) => void;
  onContinueWithExisting: () => void;
}

export function ImportStepScreen({
  templates,
  storeInfo,
  onPickFiles,
  onDropFiles,
  onContinueWithExisting,
}: ImportStepScreenProps) {
  const [dragging, setDragging] = useState(false);
  const hasExisting = templates.length > 0;
  const sorted = sortTemplates(templates);
  const orderedSkus = templates.reduce(
    (sum, tpl) => sum + tpl.items.filter((it) => itemTotal(it) > 0).length,
    0,
  );

  return (
    <div className="min-h-screen bg-[#000000] text-[#ededed] flex flex-col items-center justify-center p-5 sm:p-8 select-none">
      <div className="w-full max-w-3xl space-y-6">
        {/* Step Breadcrumb */}
        <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono text-[#737373]">
          <span className="text-emerald-400">✓ Update</span>
          <span className="text-[#333333]">›</span>
          <span className="text-white font-bold">2. Import File</span>
          <span className="text-[#333333]">›</span>
          <span>3. Select Mode</span>
          <span className="text-[#333333]">›</span>
          <span>4. Order</span>
          <span className="text-[#333333]">›</span>
          <span>5. Export ZIP</span>
        </div>

        <div
          onDragEnter={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragOver={(e) => e.preventDefault()}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (e.dataTransfer.files?.length) onDropFiles(e.dataTransfer.files);
          }}
          className={`w-full bg-[#0a0a0a] border-2 border-dashed rounded-3xl p-8 sm:p-10 text-center transition-all duration-150 ${
            dragging ? 'border-emerald-400 bg-emerald-500/10 scale-[1.01]' : 'border-[#262626]'
          }`}
        >
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30 mb-5">
            <Lock className="w-3.5 h-3.5" /> D365FO ExportSO · Template Locked
          </div>

          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#111111] border border-emerald-500/40 text-emerald-400 flex items-center justify-center mb-4">
            <FileSpreadsheet className="w-7 h-7" />
          </div>

          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Import ExportSO Files (.xlsx)
          </h1>
          <p className="text-xs sm:text-sm text-[#a1a1a1] mt-2 max-w-lg mx-auto leading-relaxed">
            Drag & drop or select original D365FO template files (multi-file supported). After import, you will proceed to Select Mode.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onPickFiles}
              className="h-11 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-sm font-semibold shadow-sm transition inline-flex items-center gap-2"
            >
              <UploadCloud className="w-4 h-4" />
              {hasExisting ? 'Import New Files (.xlsx)' : 'Select ExportSO Files (.xlsx)'}
            </button>

            {hasExisting && (
              <button
                type="button"
                onClick={onContinueWithExisting}
                className="h-11 px-6 rounded-xl border border-[#333333] bg-[#111111] hover:bg-[#1a1a1a] text-white text-sm font-semibold transition inline-flex items-center gap-2"
              >
                <span>Continue with Saved Files</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>

          {hasExisting && (
            <div className="mt-6 pt-5 border-t border-[#1c1c1c] text-left space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Saved workspace found ({storeInfo})
                </span>
                <span className="font-mono text-[#a1a1a1]">
                  {templates.length} templates · {orderedSkus} ordered SKUs
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {sorted.map((tpl) => (
                  <span
                    key={tpl.id}
                    className="px-2 py-0.5 rounded bg-[#141414] border border-[#262626] font-mono text-[11px] text-[#ededed]"
                  >
                    {tpl.id}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
