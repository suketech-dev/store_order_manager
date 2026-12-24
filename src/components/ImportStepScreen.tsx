import { useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, UploadCloud } from 'lucide-react';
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
      <div className="w-full max-w-2xl space-y-5">
        {/* Unified 5-Step Flow */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] font-mono text-[#525252] whitespace-nowrap">
          <span className="text-emerald-400">1. Update</span>
          <span>›</span>
          <span className="text-white font-semibold">2. Import</span>
          <span>›</span>
          <span>3. Mode</span>
          <span>›</span>
          <span>4. Order</span>
          <span>›</span>
          <span>5. Export</span>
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
          className={`w-full bg-[#0a0a0a] border border-dashed rounded-2xl p-8 sm:p-10 text-center transition-all duration-150 ${
            dragging ? 'border-emerald-400 bg-emerald-500/10' : 'border-[#27272a]'
          }`}
        >
          <img
            src="/icon.svg"
            alt="ExportSO"
            className="w-12 h-12 mx-auto rounded-xl mb-4 select-none"
            draggable={false}
          />

          <h1 className="text-xl font-bold tracking-tight text-white">
            Import ExportSO Files (.xlsx)
          </h1>
          <p className="text-xs text-[#8a8a8a] mt-1.5 max-w-md mx-auto">
            Drop or select original D365FO template files.
            <span className="inline-flex items-center gap-1 ml-1.5 text-amber-300/90 font-mono text-[11px]">
              <Lock className="w-3 h-3" /> QTY ONLY
            </span>
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onPickFiles}
              className="h-10 px-5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs sm:text-sm font-semibold transition inline-flex items-center gap-2"
            >
              <UploadCloud className="w-4 h-4" />
              {hasExisting ? 'Import New Files' : 'Select Files (.xlsx)'}
            </button>

            {hasExisting && (
              <button
                type="button"
                onClick={onContinueWithExisting}
                className="h-10 px-5 rounded-lg bg-[#141418] hover:bg-[#1e1e24] text-white text-xs sm:text-sm font-medium transition inline-flex items-center gap-2"
              >
                <span>Continue Saved</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>

          {hasExisting && (
            <div className="mt-7 pt-4 border-t border-[#1c1c1f] text-left space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {storeInfo}
                </span>
                <span className="font-mono text-[#737373]">
                  {templates.length} templates · {orderedSkus} ordered
                </span>
              </div>
              <div className="flex flex-wrap gap-x-2.5 gap-y-1 font-mono text-[11px] text-[#a1a1a1]">
                {sorted.map((tpl) => (
                  <span key={tpl.id}>{tpl.id}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
