/**
 * Layout-independent keyboard helpers using KeyboardEvent.code
 * so shortcuts and numeric/cryptic entry work reliably on both Thai and English layouts.
 */

export function codeToDigit(code: string): string | null {
  if (/^Digit[0-9]$/.test(code)) return code.slice(5);
  if (/^Numpad[0-9]$/.test(code)) return code.slice(6);
  return null;
}

/**
 * Maps physical key codes to ASCII characters accepted by Cryptic Command Mode
 * (digits 0-9, letters a-z, '#', '+', '-', ',', ';', '.', '/', '?')
 * so Thai layout works without switching language.
 */
export function codeToCrypticChar(code: string, shiftKey = false): string | null {
  if (/^Numpad[0-9]$/.test(code)) return code.slice(6);
  if (code === 'NumpadAdd' || (shiftKey && code === 'Equal')) return '+';
  if (code === 'NumpadSubtract' || (!shiftKey && code === 'Minus')) return '-';
  if (code === 'NumpadDecimal' || (!shiftKey && code === 'Period')) return '.';
  if (code === 'NumpadDivide' || (!shiftKey && code === 'Slash')) return '/';
  if (shiftKey && code === 'Slash') return '?';
  if (shiftKey && code === 'Digit3') return '#';
  if (!shiftKey && /^Digit[0-9]$/.test(code)) return code.slice(5);
  if (!shiftKey && code === 'Comma') return ',';
  if (!shiftKey && code === 'Semicolon') return ';';
  if (/^Key[A-Z]$/.test(code)) {
    const ch = code.slice(3);
    return shiftKey ? ch : ch.toLowerCase();
  }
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
