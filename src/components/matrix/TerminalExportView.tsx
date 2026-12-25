import { getOriginalWorkbookEntry } from '../../parsers/exportPatcher';
import type { OrderTemplate } from '../../types/order';
import { itemHasInvalidMult, itemTotal, sortTemplates } from '../../utils/orderMath';

interface TerminalExportViewProps {
  hasData: boolean;
  storeCode: string;
  storeName: string;
  templates: OrderTemplate[];
}

export function TerminalExportView({
  hasData,
  storeCode,
  storeName,
  templates,
}: TerminalExportViewProps) {
  const sorted = sortTemplates(templates);
  const totalSkus = templates.reduce((s, t) => s + t.items.length, 0);
  const orderedSkus = templates.reduce(
    (s, t) => s + t.items.filter((it) => itemTotal(it) > 0).length,
    0,
  );
  const totalUnits = templates.reduce(
    (s, t) => s + t.items.reduce((a, it) => a + itemTotal(it), 0),
    0,
  );
  const invalidTotal = templates.reduce(
    (s, t) => s + t.items.filter((it) => itemHasInvalidMult(it)).length,
    0,
  );
  const xmlReadyCount = templates.filter((t) => Boolean(getOriginalWorkbookEntry(t.id))).length;

  return (
    <div className="terminal-mouse-lock flex-1 min-h-0 flex flex-col bg-[#000000] text-[#ededed] text-xs font-mono uppercase select-none overflow-hidden">
      {/* Sub-header matching Matrix / Ref */}
      <div className="shrink-0 px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold text-white truncate">
          EXPORT MODULE · {storeCode ? `${storeCode} ${storeName}`.trim() : 'NO STORE'}
        </span>
        <span className="text-[#a1a1a1] tabular-nums">
          XML LOCK: {xmlReadyCount}/{templates.length}
        </span>
      </div>

      {/* Monochrome Summary KPI Row */}
      <div className="shrink-0 grid grid-cols-4 bg-[#000000] text-center">
        <div className="py-2 px-2">
          <div className="text-[#a3a3a3]">TEMPLATES</div>
          <div className="font-bold text-white tabular-nums">{templates.length}</div>
        </div>
        <div className="py-2 px-2">
          <div className="text-[#a3a3a3]">ORDERED SKUS</div>
          <div className="font-bold text-white tabular-nums">
            {orderedSkus}/{totalSkus}
          </div>
        </div>
        <div className="py-2 px-2">
          <div className="text-[#a3a3a3]">TOTAL UNITS</div>
          <div className="font-bold text-white tabular-nums">
            {totalUnits.toLocaleString()}
          </div>
        </div>
        <div className="py-2 px-2">
          <div className="text-[#a3a3a3]">INVALID MULT</div>
          <div className={`font-bold tabular-nums ${invalidTotal > 0 ? 'text-white underline' : 'text-[#a1a1a1]'}`}>
            {invalidTotal}
          </div>
        </div>
      </div>

      {/* Monochrome Template Status Table */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar">
        {!hasData ? (
          <div className="h-full flex items-center justify-center p-6 text-[#a3a3a3]">
            NO TEMPLATES LOADED · TYPE EX TO RETURN HOME
          </div>
        ) : (
          <table className="w-full border-collapse tabular-nums">
            <thead className="sticky top-0 text-[#a1a1a1]">
              <tr>
                <th scope="col" className="px-2.5 py-1.5 text-center w-10">#</th>
                <th scope="col" className="px-2.5 py-1.5 text-left w-20">ID</th>
                <th scope="col" className="px-2.5 py-1.5 text-left">FILE</th>
                <th scope="col" className="px-2.5 py-1.5 text-right w-20">SKUS</th>
                <th scope="col" className="px-2.5 py-1.5 text-right w-20">ORD</th>
                <th scope="col" className="px-2.5 py-1.5 text-right w-24">UNITS</th>
                <th scope="col" className="px-2.5 py-1.5 text-right w-20">ERR</th>
                <th scope="col" className="px-2.5 py-1.5 text-center w-20">XML</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a1a1a]">
              {sorted.map((tpl, idx) => {
                const ord = tpl.items.filter((it) => itemTotal(it) > 0).length;
                const units = tpl.items.reduce((a, it) => a + itemTotal(it), 0);
                const bad = tpl.items.filter((it) => itemHasInvalidMult(it)).length;
                const xmlOk = Boolean(getOriginalWorkbookEntry(tpl.id));
                return (
                  <tr key={tpl.id} className={idx % 2 === 1 ? 'bg-[#050505]' : 'bg-[#000000]'}>
                    <td className="px-2.5 py-1.5 text-center text-[#a3a3a3]">{idx + 1}</td>
                    <td className="px-2.5 py-1.5 font-bold text-white">{tpl.id}</td>
                    <td className="px-2.5 py-1.5 text-[#d4d4d4] truncate max-w-[260px]" title={tpl.file}>
                      {tpl.file}
                    </td>
                    <td className="px-2.5 py-1.5 text-right text-[#a1a1a1]">{tpl.items.length}</td>
                    <td className={`px-2.5 py-1.5 text-right ${ord > 0 ? 'text-white font-bold' : 'text-[#767676]'}`}>
                      {ord}
                    </td>
                    <td className={`px-2.5 py-1.5 text-right ${units > 0 ? 'text-white font-bold' : 'text-[#767676]'}`}>
                      {units.toLocaleString()}
                    </td>
                    <td className={`px-2.5 py-1.5 text-right ${bad > 0 ? 'text-white font-bold underline' : 'text-[#767676]'}`}>
                      {bad}
                    </td>
                    <td className="px-2.5 py-1.5 text-center">
                      <span
                        className={`inline-block px-1.5 py-0.5 border font-bold rounded-none ${
                          xmlOk
                            ? 'bg-white text-black border-white'
                            : 'bg-[#000000] text-[#a1a1a1] border-[#767676]'
                        }`}
                      >
                        {xmlOk ? 'OK' : 'MISS'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Monochrome Command-Driven Export Deck (KB-Only) */}
      <div className="shrink-0 px-4 py-2 flex flex-wrap gap-x-8 gap-y-2">
        <div className={`bg-[#000000] px-2.5 py-1.5 flex items-center gap-2 rounded-none ${totalUnits === 0 ? 'opacity-70' : ''}`}>
          <span className="px-1 bg-white text-black font-bold">ES</span>
          <span className="text-[#d4d4d4] truncate">{totalUnits === 0 ? 'ยังไม่มียอดสั่ง' : 'EXPORT .XLSX (แยกไฟล์)'}</span>
        </div>
        <div className={`bg-[#000000] px-2.5 py-1.5 flex items-center gap-2 rounded-none ${totalUnits === 0 ? 'opacity-70' : ''}`}>
          <span className="px-1 bg-white text-black font-bold">EZ</span>
          <span className="text-[#d4d4d4] truncate">{totalUnits === 0 ? 'ยังไม่มียอดสั่ง' : 'EXPORT .ZIP (รวมไฟล์)'}</span>
        </div>
        <div className="bg-[#000000] px-2.5 py-1.5 flex items-center gap-2 rounded-none">
          <span className="px-1 border border-white text-white font-bold">CL</span>
          <span className="text-[#a1a1a1] truncate">CLEAR QTY (ล้างยอด)</span>
        </div>
        <div className="bg-[#000000] px-2.5 py-1.5 flex items-center gap-2 rounded-none">
          <span className="font-bold text-white">OR / EX</span>
          <span className="text-[#a3a3a3] truncate">ORDER / HOME</span>
        </div>
      </div>
    </div>
  );
}
