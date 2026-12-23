import type { OrderItem, OrderTemplate } from '../types/order';

export function itemTotal(item: OrderItem): number {
  return item.q.reduce((sum, v) => sum + (Number(v) || 0), 0);
}

export function itemHasInvalidMult(item: OrderItem): boolean {
  const m = Math.max(1, Number(item.m) || 1);
  if (m <= 1) return false;
  return item.q.some((v) => v > 0 && v % m !== 0);
}

export function roundUpToMultiple(qty: number, mult: number): number {
  if (qty <= 0) return 0;
  const m = Math.max(1, Number(mult) || 1);
  return Math.ceil(qty / m) * m;
}

export function calcSuggestedQty(par: number, onHand: number, mult: number): number {
  const need = Math.max(0, (Number(par) || 0) - (Number(onHand) || 0));
  if (need <= 0) return 0;
  return roundUpToMultiple(need, mult);
}

export function sortTemplates(templates: OrderTemplate[]): OrderTemplate[] {
  const order = ['F3', 'F1.6', 'F1.8', 'F1', 'A1.10', 'A1.5', 'A1.6'];
  return [...templates].sort((a, b) => {
    const ia = order.indexOf(a.id);
    const ib = order.indexOf(b.id);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
}

export function shiftTemplatesWeekDates(templates: OrderTemplate[], startDateStr: string): OrderTemplate[] {
  const [y, m, d] = startDateStr.split('-').map(Number);
  const startDt = new Date(y, m - 1, d);
  if (isNaN(startDt.getTime())) return templates;

  return templates.map((tpl) => ({
    ...tpl,
    days: tpl.days.map((day, idx) => {
      const nd = new Date(startDt);
      nd.setDate(startDt.getDate() + idx);
      const dd = String(nd.getDate()).padStart(2, '0');
      const mm = String(nd.getMonth() + 1).padStart(2, '0');
      return { ...day, date: `${dd}/${mm}/${nd.getFullYear()}` };
    }),
  }));
}
