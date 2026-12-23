import { AlertTriangle, Bookmark, Calculator, CheckCircle2, Clock, Download, History, Keyboard, Plus, RotateCcw, ShieldCheck, Trash2, X, XCircle } from 'lucide-react';
import { useState } from 'react';
import type { OrderPreset, OrderSnapshot, OrderTemplate, ParEntry } from '../types/order';
import { calcSuggestedQty } from '../utils/orderMath';
import type { PreFlightReport } from '../utils/validator';

export function ConfirmModal({
  open,
  title,
  message,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 backdrop-blur-sm p-4"
      onClick={onCancel}
    >
      <div
        className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden view-animate"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-slate-800">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">{title}</h3>
        </div>
        <div className="p-5 text-sm text-zinc-600 dark:text-slate-300 leading-relaxed">{message}</div>
        <div className="px-5 py-3 bg-zinc-50 dark:bg-slate-900/60 border-t border-zinc-200 dark:border-slate-800 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-zinc-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-zinc-100 dark:hover:bg-slate-800 text-sm font-medium"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium"
          >
            ยืนยัน
          </button>
        </div>
      </div>
    </div>
  );
}

export function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  const rows = [
    ['ค้นหารหัสหรือชื่อสินค้า', '/'],
    ['เลื่อนช่องในตารางแบบ Excel', '↑ ↓ ← → / Enter'],
    ['ย้อนกลับ (Undo)', 'Ctrl + Z'],
    ['ทำซ้ำ (Redo)', 'Ctrl + Y'],
    ['เปิดหน้าต่างคีย์ลัดนี้', '?'],
    ['ปิดหน้าต่างป็อปอัป', 'Esc'],
  ];
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden view-animate"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-teal-700 dark:text-teal-400" /> คีย์ลัดสำหรับทำงานไว
          </h3>
          <button type="button" onClick={onClose} aria-label="ปิด" className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-2.5 text-sm">
          {rows.map(([label, key]) => (
            <div key={label} className="flex items-center justify-between py-1.5 border-b border-zinc-100 dark:border-slate-800 last:border-0">
              <span className="text-zinc-600 dark:text-slate-300">{label}</span>
              <kbd className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-slate-800 border border-zinc-200 dark:border-slate-700 text-xs font-mono">
                {key}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AddSkuModal({
  open,
  templateId,
  onClose,
  onAdd,
}: {
  open: boolean;
  templateId: string;
  onClose: () => void;
  onAdd: (payload: { code: string; desc: string; group: string; promo: string; note: string; mult: number }) => void;
}) {
  const [code, setCode] = useState('');
  const [desc, setDesc] = useState('');
  const [group, setGroup] = useState('General');
  const [promo, setPromo] = useState('');
  const [note, setNote] = useState('');
  const [mult, setMult] = useState(1);

  if (!open) return null;

  const submit = () => {
    if (!code.trim() || !desc.trim()) return;
    onAdd({ code: code.trim(), desc: desc.trim(), group: group.trim() || 'General', promo: promo.trim(), note: note.trim(), mult: Math.max(1, Number(mult) || 1) });
    setCode('');
    setDesc('');
    setPromo('');
    setNote('');
    setMult(1);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden view-animate"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Plus className="w-4 h-4 text-teal-700" /> เพิ่มรายการ SKU ({templateId})
          </h3>
          <button type="button" onClick={onClose} aria-label="ปิด" className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-3 text-sm">
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-slate-300 mb-1">รหัสสินค้า (Code) *</label>
            <input value={code} onChange={(e) => setCode(e.target.value)} type="text" placeholder="เช่น TL000099" className="w-full px-3 py-2 border border-zinc-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900" />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-slate-300 mb-1">ชื่อสินค้า (Description) *</label>
            <input value={desc} onChange={(e) => setDesc(e.target.value)} type="text" placeholder="ระบุชื่อสินค้า" className="w-full px-3 py-2 border border-zinc-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-slate-300 mb-1">กลุ่มสินค้า (Group)</label>
              <input value={group} onChange={(e) => setGroup(e.target.value)} type="text" className="w-full px-3 py-2 border border-zinc-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900" />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-slate-300 mb-1">Multiple Qty</label>
              <input value={mult} min={1} onChange={(e) => setMult(Math.max(1, Number(e.target.value) || 1))} type="number" className="w-full px-3 py-2 border border-zinc-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 tabular-nums" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-slate-300 mb-1">Promo</label>
              <input value={promo} onChange={(e) => setPromo(e.target.value)} type="text" className="w-full px-3 py-2 border border-zinc-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900" />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-slate-300 mb-1">หมายเหตุ (Note)</label>
              <input value={note} onChange={(e) => setNote(e.target.value)} type="text" className="w-full px-3 py-2 border border-zinc-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900" />
            </div>
          </div>
        </div>
        <div className="px-5 py-3 bg-zinc-50 dark:bg-slate-900/60 border-t border-zinc-200 dark:border-slate-800 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-zinc-300 dark:border-slate-700 text-sm font-medium">ยกเลิก</button>
          <button type="button" onClick={submit} disabled={!code.trim() || !desc.trim()} className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-45 text-white text-sm font-medium">
            เพิ่มรายการ
          </button>
        </div>
      </div>
    </div>
  );
}

export function PresetsModal({
  open,
  template,
  presets,
  onClose,
  onSavePreset,
  onLoadPreset,
  onDeletePreset,
}: {
  open: boolean;
  template: OrderTemplate | null;
  presets: OrderPreset[];
  onClose: () => void;
  onSavePreset: (name: string) => void;
  onLoadPreset: (preset: OrderPreset) => void;
  onDeletePreset: (id: string) => void;
}) {
  const [name, setName] = useState('');
  if (!open || !template) return null;

  const list = presets.filter((p) => p.templateId === template.id);

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden view-animate" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-teal-700" /> ชุดสั่งซื้อ (Presets) · {template.id}
          </h3>
          <button type="button" onClick={onClose} aria-label="ปิด" className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              type="text"
              placeholder="ตั้งชื่อชุดสั่ง เช่น สัปดาห์ปกติ / วันหยุดยาว"
              className="flex-1 px-3 py-2 text-sm border border-zinc-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900"
            />
            <button
              type="button"
              onClick={() => {
                if (!name.trim()) return;
                onSavePreset(name.trim());
                setName('');
              }}
              className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium whitespace-nowrap"
            >
              บันทึกชุดปัจจุบัน
            </button>
          </div>
          <div className="max-h-72 overflow-y-auto space-y-2 scrollbar-thin">
            {list.length === 0 ? (
              <div className="text-center text-sm text-zinc-400 py-8">ยังไม่มีชุดสั่งซื้อที่บันทึกไว้สำหรับ {template.id}</div>
            ) : (
              list.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 p-3 rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900/50">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">{p.name}</div>
                    <div className="text-xs text-zinc-500">{p.createdAt} · {Object.keys(p.items).length} รายการ</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button type="button" onClick={() => onLoadPreset(p)} className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium">
                      โหลดใช้
                    </button>
                    <button type="button" onClick={() => onDeletePreset(p.id)} aria-label="ลบชุดสั่ง" className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ParModal({
  open,
  template,
  parMap,
  onClose,
  onUpdatePar,
  onApplyPar,
}: {
  open: boolean;
  template: OrderTemplate | null;
  parMap: Record<string, ParEntry>;
  onClose: () => void;
  onUpdatePar: (code: string, patch: Partial<ParEntry>) => void;
  onApplyPar: (dayIdx: number) => void;
}) {
  const [search, setSearch] = useState('');
  const [dayIdx, setDayIdx] = useState(0);
  const [showAll, setShowAll] = useState(false);
  if (!open || !template) return null;

  const q = search.trim().toLowerCase();
  const matched = template.items.filter((it) => !q || `${it.c} ${it.d}`.toLowerCase().includes(q));
  const rows = showAll || q ? matched : matched.slice(0, 80);
  const hasMore = !showAll && !q && matched.length > rows.length;

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden view-animate" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Calculator className="w-4 h-4 text-teal-700" /> คำนวณยอดแนะนำจาก Par Level · {template.id}
          </h3>
          <button type="button" onClick={onClose} aria-label="ปิด" className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-5 py-3 border-b border-zinc-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
          <input value={search} onChange={(e) => setSearch(e.target.value)} type="text" placeholder="ค้นหารหัสหรือชื่อสินค้า..." className="flex-1 min-w-[180px] px-3 py-1.5 text-sm border border-zinc-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900" />
          <div className="flex items-center gap-2 text-xs">
            <span className="text-zinc-500">ลงยอดวันที่:</span>
            <select value={dayIdx} onChange={(e) => setDayIdx(Number(e.target.value))} className="px-2.5 py-1.5 border border-zinc-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
              {template.days.map((d, i) => (
                <option key={i} value={i}>{d.date || `Day ${i + 1}`}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex-1 overflow-auto scrollbar-thin">
          <table className="w-full text-xs sm:text-sm">
            <thead className="sticky top-0 bg-zinc-50 dark:bg-slate-900 border-b border-zinc-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-2 text-left">SKU / สินค้า</th>
                <th className="px-2 py-2 text-right">Mult</th>
                <th className="px-2 py-2 text-right">Par</th>
                <th className="px-2 py-2 text-right">คงเหลือ</th>
                <th className="px-4 py-2 text-right">ยอดแนะนำ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-slate-800">
              {rows.map((it) => {
                const entry = parMap[it.c] || { par: 0, onHand: 0 };
                const sug = calcSuggestedQty(entry.par, entry.onHand, it.m);
                return (
                  <tr key={it.c}>
                    <td className="px-4 py-2">
                      <div className="font-mono text-[11px] text-zinc-500">{it.c}</div>
                      <div className="text-xs font-medium text-zinc-800 dark:text-zinc-100 truncate max-w-[260px]">{it.d}</div>
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums text-zinc-500">{it.m}</td>
                    <td className="px-2 py-2 text-right">
                      <input type="number" min={0} value={entry.par || ''} onChange={(e) => onUpdatePar(it.c, { par: Math.max(0, Number(e.target.value) || 0) })} className="qty-input" />
                    </td>
                    <td className="px-2 py-2 text-right">
                      <input type="number" min={0} value={entry.onHand || ''} onChange={(e) => onUpdatePar(it.c, { onHand: Math.max(0, Number(e.target.value) || 0) })} className="qty-input" />
                    </td>
                    <td className={`px-4 py-2 text-right tabular-nums font-bold ${sug > 0 ? 'text-teal-700 dark:text-teal-400' : 'text-zinc-400'}`}>
                      {sug.toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 bg-zinc-50 dark:bg-slate-900/60 border-t border-zinc-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
            <span>แสดง {rows.length} / {matched.length} รายการ</span>
            {hasMore && (
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="px-2.5 py-1 rounded-lg border border-teal-300 dark:border-teal-700 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 font-medium hover:bg-teal-100"
              >
                แสดงทั้งหมด ({matched.length})
              </button>
            )}
            {showAll && matched.length > 80 && !q && (
              <button
                type="button"
                onClick={() => setShowAll(false)}
                className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-slate-700 text-zinc-600 dark:text-slate-300 font-medium"
              >
                ย่อเหลือ 80 รายการ
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-zinc-300 dark:border-slate-700 text-sm font-medium">ยกเลิก</button>
            <button type="button" onClick={() => onApplyPar(dayIdx)} className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium">
              นำยอดแนะนำลงตาราง
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HistoryModal({
  open,
  snapshots,
  onClose,
  onSaveSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
}: {
  open: boolean;
  snapshots: OrderSnapshot[];
  onClose: () => void;
  onSaveSnapshot: (label: string) => void;
  onRestoreSnapshot: (snap: OrderSnapshot) => void;
  onDeleteSnapshot: (id: string) => void;
}) {
  const [label, setLabel] = useState('');
  if (!open) return null;

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden view-animate" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <History className="w-4 h-4 text-teal-700 dark:text-teal-400" /> ประวัติเวอร์ชันร่าง (สูงสุด 5 รายการ)
          </h3>
          <button type="button" onClick={onClose} aria-label="ปิด" className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex gap-2">
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              type="text"
              placeholder="ตั้งชื่อจุดบันทึก เช่น ก่อนปัด Multiple / เช็กสต็อกรอบเช้า"
              className="flex-1 px-3 py-2 text-sm border border-zinc-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900"
            />
            <button
              type="button"
              onClick={() => {
                onSaveSnapshot(label.trim() || `บันทึกเมื่อ ${new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}`);
                setLabel('');
              }}
              className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium whitespace-nowrap"
            >
              บันทึก Snapshot
            </button>
          </div>
          <div className="max-h-72 overflow-y-auto space-y-2 scrollbar-thin">
            {snapshots.length === 0 ? (
              <div className="text-center text-sm text-zinc-400 py-8">ยังไม่มีประวัติเวอร์ชันที่บันทึกไว้</div>
            ) : (
              snapshots.map((snap) => (
                <div key={snap.id} className="flex items-center justify-between gap-3 p-3 rounded-xl border border-zinc-200 dark:border-slate-800 bg-zinc-50 dark:bg-slate-900/50">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">{snap.label}</div>
                    <div className="text-[11px] text-zinc-500 flex items-center gap-1.5 mt-0.5 tabular-nums">
                      <Clock className="w-3 h-3" /> {snap.createdAt} · สั่งแล้ว {snap.orderedSkus} SKU ({snap.totalUnits.toLocaleString()} หน่วย)
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onRestoreSnapshot(snap)}
                      className="px-2.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" /> กู้คืน
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSnapshot(snap.id)}
                      aria-label="ลบ Snapshot"
                      className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ExportSummaryModal({
  open,
  title,
  confirmLabel = 'ยืนยันส่งออก Excel',
  report,
  onClose,
  onConfirmExport,
}: {
  open: boolean;
  title: string;
  confirmLabel?: string;
  report: PreFlightReport;
  onClose: () => void;
  onConfirmExport: () => void;
}) {
  if (!open) return null;

  const badgeStyles =
    report.overallStatus === 'pass'
      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
      : report.overallStatus === 'warn'
        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800'
        : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800';

  const badgeText =
    report.overallStatus === 'pass'
      ? 'พร้อมนำเข้า D365FO'
      : report.overallStatus === 'warn'
        ? 'ควรตรวจสอบคำเตือน'
        : 'พบข้อผิดพลาด';

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white dark:bg-[#131b26] border border-zinc-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-lg max-h-[88vh] flex flex-col overflow-hidden view-animate" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 truncate">{title}</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="ปิด" className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-slate-800 shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto scrollbar-thin">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 p-2.5">
              <div className="text-[11px] text-zinc-500">Templates</div>
              <div className="text-lg font-bold tabular-nums">{report.templateCount}</div>
            </div>
            <div className="rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 p-2.5">
              <div className="text-[11px] text-zinc-500">SKU ที่สั่ง</div>
              <div className="text-lg font-bold tabular-nums">{report.orderedSkus}</div>
            </div>
            <div className="rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 p-2.5">
              <div className="text-[11px] text-teal-700 dark:text-teal-300">รวมหน่วย</div>
              <div className="text-lg font-bold text-teal-800 dark:text-teal-200 tabular-nums">{report.totalUnits.toLocaleString()}</div>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-slate-800 overflow-hidden">
            <div className="px-3.5 py-2.5 bg-zinc-50 dark:bg-slate-900/70 border-b border-zinc-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400" /> Excel Pre-Flight Validator
              </span>
              <span className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${badgeStyles}`}>
                {badgeText}
              </span>
            </div>
            <div className="divide-y divide-zinc-100 dark:divide-slate-800">
              {report.checks.map((chk) => (
                <div key={chk.id} className="px-3.5 py-2.5 flex items-start gap-2.5 text-xs">
                  {chk.status === 'pass' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : chk.status === 'warn' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-zinc-800 dark:text-zinc-100">{chk.label}</div>
                    <div className="text-zinc-500 dark:text-slate-400 mt-0.5">{chk.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {report.issues.length > 0 && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 p-3 space-y-1.5">
              <div className="text-[11px] font-semibold text-amber-900 dark:text-amber-200">
                รายละเอียดที่พบ (แสดงสูงสุด {report.issues.length} รายการ)
              </div>
              <ul className="space-y-1 text-[11px] text-amber-900/90 dark:text-amber-200/90">
                {report.issues.map((iss, idx) => (
                  <li key={`${iss.templateId}-${iss.skuCode || 'tpl'}-${idx}`} className="flex items-start gap-1.5">
                    <span className={`font-mono font-semibold shrink-0 ${iss.severity === 'fail' ? 'text-rose-700 dark:text-rose-300' : 'text-amber-700 dark:text-amber-300'}`}>
                      [{iss.templateId}{iss.skuCode ? ` · ${iss.skuCode}` : ''}]
                    </span>
                    <span>{iss.message}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="px-5 py-3 bg-zinc-50 dark:bg-slate-900/60 border-t border-zinc-200 dark:border-slate-800 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-zinc-300 dark:border-slate-700 text-sm font-medium">ยกเลิก</button>
          <button
            type="button"
            onClick={onConfirmExport}
            className={`px-4 py-2 rounded-xl text-white text-sm font-medium inline-flex items-center gap-1.5 ${
              report.overallStatus === 'fail' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-teal-700 hover:bg-teal-800'
            }`}
          >
            <Download className="w-4 h-4" /> {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
