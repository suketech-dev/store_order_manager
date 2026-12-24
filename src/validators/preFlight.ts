import * as XLSX from 'xlsx';
import type { OrderTemplate } from '../types/order';
import { getOriginalWorkbookEntry } from '../parsers/exportPatcher';
import { itemHasInvalidMult, itemTotal } from '../utils/orderMath';
import { isValidQtyInteger } from './cellRules';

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
  canExport: boolean;
  templateCount: number;
  originalPresentCount: number;
  orderedSkus: number;
  totalUnits: number;
  invalidMultipleCount: number;
  invalidQtyCount: number;
  structureMismatchCount: number;
  failCount: number;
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
              ? `SO count or day columns do not match original (${origSos.length} vs ${currSos.length}) — re-upload original .xlsx before export`
              : `SKU order or count does not match original (${origCodes.length} vs ${tpl.items.length}) — re-upload original .xlsx before export`,
            severity: 'fail',
          });
        }
      } catch {
        structureMismatchCount++;
        pushIssue({
          templateId: tpl.id,
          message: 'Unable to read original template structure — please re-upload original .xlsx',
          severity: 'fail',
        });
      }
    } else {
      pushIssue({
        templateId: tpl.id,
        message: 'Original .xlsx not found in IndexedDB — re-upload to guarantee D365FO compatibility',
        severity: 'warn',
      });
    }

    tpl.items.forEach((it) => {
      it.q.forEach((rawQty, dayIdx) => {
        if (!isValidQtyInteger(rawQty)) {
          invalidQtyCount++;
          pushIssue({
            templateId: tpl.id,
            skuCode: it.c,
            message: `Day ${tpl.days[dayIdx]?.date || dayIdx + 1} has invalid value (${String(rawQty)}) — digits 0–9 only`,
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
            message: `Not divisible by Multiple (${it.m}) — round up or adjust to a multiple of ${it.m}`,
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
      label: 'Original D365FO Templates in IndexedDB',
      detail:
        missingOrig === 0
          ? `${originalPresentCount}/${templates.length} Templates ready`
          : `${originalPresentCount}/${templates.length} Templates found (${missingOrig} missing)`,
      status: missingOrig === 0 ? 'pass' : 'warn',
    },
    {
      id: 'structure-lock',
      label: 'SO / Line / SKU Structure Integrity',
      detail:
        originalPresentCount === 0
          ? 'Waiting for original files to compare'
          : structureMismatchCount === 0
            ? 'Matches original 100% (locked columns intact)'
            : `${structureMismatchCount} template mismatch(es) — export blocked until re-uploaded`,
      status: structureMismatchCount > 0 ? 'fail' : originalPresentCount === 0 ? 'warn' : 'pass',
    },
    {
      id: 'qty-integer',
      label: 'Quantity Validity (Whole Digits 0–9)',
      detail:
        invalidQtyCount === 0
          ? 'All cells valid (no negative/decimal/NaN)'
          : `${invalidQtyCount} invalid cell(s) — export blocked until fixed`,
      status: invalidQtyCount > 0 ? 'fail' : 'pass',
    },
    {
      id: 'multiple-qty',
      label: 'Multiple Qty Compliance',
      detail:
        invalidMultipleCount === 0
          ? 'All ordered items match multiple rules'
          : `${invalidMultipleCount} non-multiple item(s) (warning only)`,
      status: invalidMultipleCount > 0 ? 'warn' : 'pass',
    },
  ];

  const failCount = structureMismatchCount + invalidQtyCount;
  const hasFail = failCount > 0;
  const hasWarn = checks.some((c) => c.status === 'warn');

  return {
    overallStatus: hasFail ? 'fail' : hasWarn ? 'warn' : 'pass',
    canExport: !hasFail,
    templateCount: templates.length,
    originalPresentCount,
    orderedSkus,
    totalUnits,
    invalidMultipleCount,
    invalidQtyCount,
    structureMismatchCount,
    failCount,
    checks,
    issues,
  };
}
