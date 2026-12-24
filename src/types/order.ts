export interface DayColumn {
  so: string;
  date: string;
}

export interface OrderItem {
  l: number;
  c: string;
  d: string;
  g: string;
  p: string;
  n: string;
  m: number;
  q: number[];
}

export interface OrderTemplate {
  id: string;
  file: string;
  storeCode: string;
  storeName: string;
  days: DayColumn[];
  items: OrderItem[];
}

export interface OrderPreset {
  id: string;
  name: string;
  templateId: string;
  createdAt: string;
  items: Record<string, number[]>;
}

export interface ParEntry {
  par: number;
  onHand: number;
}

export type InterfaceMode = 'graphic' | 'cryptic';

export type TabKey = 'import' | 'matrix' | 'export';

export type ToastType = 'success' | 'warning' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
}

export interface PersistedOrderState {
  storeCode: string;
  storeName: string;
  activeTemplateId: string;
  templates: OrderTemplate[];
}

export interface OrderSnapshot {
  id: string;
  label: string;
  createdAt: string;
  totalUnits: number;
  orderedSkus: number;
  templates: OrderTemplate[];
}
