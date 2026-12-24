import { useEffect } from 'react';
import { Lock, MousePointerClick, PackageCheck, Terminal } from 'lucide-react';
import { modKeyLabel } from '../domain/keyboard';
import type { InterfaceMode } from '../types/order';

interface ModeSelectScreenProps {
  templateCount: number;
  orderedSkus: number;
  storeInfo: string;
  onSelectMode: (mode: InterfaceMode) => void;
  onBackToImport?: () => void;
}

export function ModeSelectScreen({
  templateCount,
  orderedSkus,
  storeInfo,
  onSelectMode,
  onBackToImport,
}: ModeSelectScreenProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '1') {
        e.preventDefault();
        onSelectMode('graphic');
      } else if (e.key === '2') {
        e.preventDefault();
        onSelectMode('cryptic');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onSelectMode]);

  return (
    <div className="min-h-screen bg-[#000000] text-[#ededed] flex flex-col items-center justify-center p-5 sm:p-8 select-none">
      <div className="w-full max-w-4xl space-y-7">
        {/* Step Breadcrumb */}
        <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono text-[#737373]">
          <span className="text-emerald-400">✓ Update</span>
          <span className="text-[#333333]">›</span>
          <span className="text-emerald-400">✓ Import ({templateCount})</span>
          <span className="text-[#333333]">›</span>
          <span className="text-white font-bold">3. Select Mode</span>
          <span className="text-[#333333]">›</span>
          <span>4. Order</span>
          <span className="text-[#333333]">›</span>
          <span>5. Export ZIP</span>
        </div>

        {/* Header / Brand */}
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#262626] bg-[#0a0a0a] text-[11px] font-mono text-[#a1a1a1]">
            <PackageCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Store Order Management (ExportSO)</span>
            <span className="text-[#404040]">·</span>
            <span className="text-emerald-400 font-semibold">v{__APP_VERSION__}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            เลือกโหมดหน้าจอการทำงาน
          </h1>
          <p className="text-xs sm:text-sm text-[#8a8a8a] max-w-xl mx-auto leading-relaxed">
            ทั้ง 2 โหมดทำงานแยกอิสระ แต่ใช้ฐานข้อมูลชุดเดียวกันและซิงก์ข้อมูลถึงกันทันที — สลับโหมดได้ตลอดเวลาด้วย{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-[#141414] border border-[#2e2e2e] text-[#ededed] font-mono text-[11px]">
              {modKeyLabel()}K
            </kbd>
          </p>
        </div>

        {/* 2 Mode Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Graphic Mode (GUI) */}
          <button
            type="button"
            onClick={() => onSelectMode('graphic')}
            className="group text-left rounded-2xl border border-[#262626] hover:border-emerald-500/60 bg-[#0a0a0a] hover:bg-[#0e1210] p-6 sm:p-7 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 flex flex-col justify-between gap-6"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                  <MousePointerClick className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded border border-[#262626] bg-[#111111] text-[#a1a1a1] group-hover:border-emerald-500/40 group-hover:text-emerald-300 transition">
                  PRESS 1 · GUI
                </span>
              </div>
              <div>
                <h2 className="text-lg font-bold text-white group-hover:text-emerald-300 transition">
                  Graphic Mode
                </h2>
                <p className="text-xs font-mono text-[#737373] mt-0.5">
                  หน้าจอกราฟิก · Import › Order › Export
                </p>
              </div>
              <p className="text-xs sm:text-[13px] text-[#a1a1a1] leading-relaxed">
                คลิกเลือกเมนู กรอกยอดสั่งซื้อลงในช่องตาราง คล้ายเว็บไซต์ทั่วไป เหมาะสำหรับผู้เริ่มต้นและงานตรวจก่อนส่งออก
              </p>
            </div>
            <div className="pt-3 border-t border-[#1c1c1c] flex items-center justify-between text-xs font-medium text-emerald-400">
              <span>เข้าสู่ Graphic Mode</span>
              <span className="font-mono group-hover:translate-x-1 transition-transform">→</span>
            </div>
          </button>

          {/* Cryptic Mode (Command Page) */}
          <button
            type="button"
            onClick={() => onSelectMode('cryptic')}
            className="group text-left rounded-2xl border border-[#262626] hover:border-white/60 bg-[#0a0a0a] hover:bg-[#101010] p-6 sm:p-7 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 flex flex-col justify-between gap-6"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="w-11 h-11 rounded-xl bg-white/10 border border-white/25 text-white flex items-center justify-center">
                  <Terminal className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded border border-[#262626] bg-[#111111] text-[#a1a1a1] group-hover:border-white/40 group-hover:text-white transition">
                  PRESS 2 · CMD
                </span>
              </div>
              <div>
                <h2 className="text-lg font-bold text-white font-mono">
                  Cryptic Mode
                </h2>
                <p className="text-xs font-mono text-[#737373] mt-0.5">
                  Command Page · KB-100% Terminal
                </p>
              </div>
              <p className="text-xs sm:text-[13px] text-[#a1a1a1] leading-relaxed">
                พิมพ์ชุดคำสั่งสื่อสารกับระบบโดยตรง สลับไฟล์ด้วย <span className="font-mono text-[#ededed]">F1–F12 / Tab</span> คลีนไร้แถบเลื่อน เหมาะสำหรับพนักงานที่ชำนาญ
              </p>
            </div>
            <div className="pt-3 border-t border-[#1c1c1c] flex items-center justify-between text-xs font-medium text-white">
              <span>เข้าสู่ Cryptic Mode</span>
              <span className="font-mono group-hover:translate-x-1 transition-transform">→</span>
            </div>
          </button>
        </div>

        {/* Footer Sync / Draft Status */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-[#1c1c1c] bg-[#080808] text-[11px] font-mono text-[#737373]">
          <div className="flex items-center gap-2 min-w-0 truncate">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
            {templateCount > 0 ? (
              <span className="text-[#ededed] truncate">
                พบข้อมูลงานค้างในเครื่อง: <strong className="text-emerald-400">{templateCount}</strong> เทมเพลต ·{' '}
                <strong>{orderedSkus}</strong> รายการสั่งแล้ว ({storeInfo})
              </span>
            ) : (
              <span>ยังไม่มีไฟล์งานในเครื่อง · พร้อมนำเข้าไฟล์ ExportSO (.xlsx)</span>
            )}
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {onBackToImport && (
              <button
                type="button"
                onClick={onBackToImport}
                className="text-[#a1a1a1] hover:text-white transition underline-offset-2 hover:underline"
              >
                ← เปลี่ยนไฟล์
              </button>
            )}
            <div className="inline-flex items-center gap-1.5 text-[#8a8a8a]">
              <Lock className="w-3 h-3 text-amber-400" />
              <span>D365FO Locked · Sync</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
