import * as XLSX from 'xlsx';
import type { OrderTemplate } from '../types/order';
import { getOriginalWorkbookEntry } from './excel';
import { itemHasInvalidMult, itemTotal } from './orderMath';

export type CheckStatus = 'pass' | 'warn' | 'fail';

export interface PreFlightCheck {
  id: string;
  label: string;
  detail: string;
  status: CheckStatus;
}

export interface PreFlightIssue {
  templateId: string;
  skuCode?: string;
  message: string;
  severity: 'warn' | 'fail';
}

export interface PreFlightReport {
  overallStatus: CheckStatus;
  templateCount: number;
  originalPresentCount: number;
  orderedSkus: number;
  totalUnits: number;
  invalidMultipleCount: number;
  invalidQtyCount: number;
  structureMismatchCount: number;
  checks: PreFlightCheck[];
  issues: PreFlightIssue[];
}

const MAX_ISSUE_PREVIEW = 8;

/**
 * Read-only Excel Pre-Flight Validator executed before export to guarantee
 * D365FO template lock compliance and numeric integrity.
 */
export function runPreFlightValidation(templates: OrderTemplate[]): PreFlightReport {
  let originalPresentCount = 0;
  let orderedSkus = 0;
  let totalUnits = 0;
  let invalidMultipleCount = 0;
  let invalidQtyCount = 0;
  let structureMismatchCount = 0;
  const issues: PreFlightIssue[] = [];

  const pushIssue = (issue: PreFlightIssue) => {
    if (issues.length < MAX_ISSUE_PREVIEW) issues.push(issue);
  };

  templates.forEach((tpl) => {
    const cached = getOriginalWorkbookEntry(tpl.id);
    if (cached) {
      originalPresentCount++;
      try {
        const wb = XLSX.read(new Uint8Array(cached.buffer.slice(0)), { type: 'array' });
        const ws = wb.Sheets[cached.sheetName] || wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<(string | number)[]>(ws, { header: 1, defval: '' });

        // Validate locked SO numbers
        const headerRow = rows[10] || [];
        const origSos: string[] = [];
        for (let c = 7; c < headerRow.length; c++) {
          if (String(headerRow[c]).trim().toLowerCase() === 'qty') {
            origSos.push(String(rows[4]?.[c] || '').trim());
          }
        }
        const currSos = tpl.days.map((d) => String(d.so || '').trim());
        const soMatch =
          origSos.length === currSos.length && origSos.every((val, i) => val === currSos[i]);

        // Validate locked SKU list & line numbers
        const origCodes: string[] = [];
        for (let r = 11; r < rows.length; r++) {
          const row = rows[r];
          const code = String(row[1] || '').trim();
          const desc = String(row[2] || '').trim();
          const grp = String(row[3] || '').trim();
          if (!code && grp.toLowerCase() === 'total') continue;
          if (!code && !desc) continue;
          origCodes.push(code);
        }
        const codeMatch =
          origCodes.length === tpl.items.length &&
          origCodes.every((code, i) => code === String(tpl.items[i].c || '').trim());

        if (!soMatch || !codeMatch) {
          structureMismatchCount++;
          pushIssue({
            templateId: tpl.id,
            message: !soMatch
              ? `เลข SO หรือจำนวนคอลัมน์วันไม่ตรงไฟล์ต้นฉบับ (${origSos.length} vs ${currSos.length})`
              : `ลำดับหรือจำนวนรายการ SKU ไม่ตรงไฟล์ต้นฉบับ (${origCodes.length} vs ${tpl.items.length})`,
            severity: 'fail',
          });
        }
      } catch {
        structureMismatchCount++;
        pushIssue({
          templateId: tpl.id,
          message: 'ไม่สามารถอ่านโครงสร้างไฟล์ต้นฉบับเพื่อตรวจยืนยันได้',
          severity: 'fail',
        });
      }
    } else {
      pushIssue({
        templateId: tpl.id,
        message: 'ไม่พบไฟล์ .xlsx ต้นฉบับในแคช/IndexedDB แนะนำอัปโหลดไฟล์ใหม่ก่อนนำเข้า D365FO',
        severity: 'warn',
      });
    }

    tpl.items.forEach((it) => {
      it.q.forEach((rawQty, dayIdx) => {
        const n = Number(rawQty);
        if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) {
          invalidQtyCount++;
          pushIssue({
            templateId: tpl.id,
            skuCode: it.c,
            message: `ยอดสั่งวันที่ ${tpl.days[dayIdx]?.date || dayIdx + 1} ไม่ใช่จำนวนเต็ม 0–9 (${String(rawQty)})`,
            severity: 'fail',
          });
        }
      });

      const sum = itemTotal(it);
      if (sum > 0) {
        orderedSkus++;
        totalUnits += sum;
        if (itemHasInvalidMult(it)) {
          invalidMultipleCount++;
          pushIssue({
            templateId: tpl.id,
            skuCode: it.c,
            message: `ยอดสั่งไม่ลงตัวกับ Multiple Qty (${it.m})`,
            severity: 'warn',
          });
        }
      }
    });
  });

  const missingOrig = templates.length - originalPresentCount;
  const checks: PreFlightCheck[] = [
    {
      id: 'original-cache',
      label: 'ไฟล์ต้นฉบับ D365FO ใน IndexedDB',
      detail:
        missingOrig === 0
          ? `ครบ ${originalPresentCount}/${templates.length} Templates`
          : `พบ ${originalPresentCount}/${templates.length} Templates (ขาด ${missingOrig} ไฟล์)`,
      status: missingOrig === 0 ? 'pass' : 'warn',
    },
    {
      id: 'structure-lock',
      label: 'โครงสร้าง SO / Line / SKU ตรงต้นฉบับ',
      detail:
        originalPresentCount === 0
          ? 'รอไฟล์ต้นฉบับเพื่อเทียบโครงสร้าง'
          : structureMismatchCount === 0
            ? 'ตรงต้นฉบับ 100% (ไม่แก้คอลัมน์ที่ล็อก)'
            : `พบไม่ตรงต้นฉบับ ${structureMismatchCount} Templates`,
      status: structureMismatchCount > 0 ? 'fail' : originalPresentCount === 0 ? 'warn' : 'pass',
    },
    {
      id: 'qty-integer',
      label: 'ความถูกต้องของค่า Qty (จำนวนเต็ม 0–9)',
      detail:
        invalidQtyCount === 0
          ? 'ผ่านทั้งหมด ไม่มีค่าติดลบ/ทศนิยม/NaN'
          : `พบค่าผิดรูปแบบ ${invalidQtyCount} ช่อง`,
      status: invalidQtyCount > 0 ? 'fail' : 'pass',
    },
    {
      id: 'multiple-qty',
      label: 'ความลงตัวของ Multiple Qty',
      detail:
        invalidMultipleCount === 0
          ? 'ยอดสั่งซื้อทุกรายการลงตัว'
          : `พบ ${invalidMultipleCount} รายการไม่ลงตัว (ส่งออกต่อได้)`,
      status: invalidMultipleCount > 0 ? 'warn' : 'pass',
    },
  ];

  const hasFail = checks.some((c) => c.status === 'fail');
  const hasWarn = checks.some((c) => c.status === 'warn');

  return {
    overallStatus: hasFail ? 'fail' : hasWarn ? 'warn' : 'pass',
    templateCount: templates.length,
    originalPresentCount,
    orderedSkus,
    totalUnits,
    invalidMultipleCount,
    invalidQtyCount,
    structureMismatchCount,
    checks,
    issues,
  };
}
