/**
 * Layout-independent keyboard helpers using KeyboardEvent.code
 * so shortcuts and numeric entry work reliably on both Thai and English layouts.
 */

export function codeToDigit(code: string): string | null {
  if (/^Digit[0-9]$/.test(code)) return code.slice(5);
  if (/^Numpad[0-9]$/.test(code)) return code.slice(6);
  return null;
}

export function isStepUpEvent(e: { code: string; key: string }): boolean {
  return e.code === 'NumpadAdd' || e.key === '+' || e.code === 'Equal';
}

export function isStepDownEvent(e: { code: string; key: string }): boolean {
  return e.code === 'NumpadSubtract' || e.key === '-' || e.code === 'Minus';
}

export function isMacPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
}

export function modKeyLabel(): string {
  return isMacPlatform() ? '⌘' : 'Ctrl';
}
