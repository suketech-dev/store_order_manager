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
 * (letters, digits, and EN symbols) so Thai layout works without switching language.
 */
export function codeToCrypticChar(code: string, shiftKey = false): string | null {
  if (/^Numpad[0-9]$/.test(code)) return code.slice(6);
  if (code === 'NumpadAdd') return '+';
  if (code === 'NumpadSubtract') return '-';
  if (code === 'NumpadMultiply') return '*';
  if (code === 'NumpadDecimal') return '.';
  if (code === 'NumpadDivide') return '/';
  if (/^Digit[0-9]$/.test(code)) {
    if (!shiftKey) return code.slice(5);
    switch (code) {
      case 'Digit1': return '!';
      case 'Digit2': return '@';
      case 'Digit3': return '#';
      case 'Digit4': return '$';
      case 'Digit5': return '%';
      case 'Digit6': return '^';
      case 'Digit7': return '&';
      case 'Digit8': return '*';
      case 'Digit9': return '(';
      case 'Digit0': return ')';
      default: return null;
    }
  }
  switch (code) {
    case 'Backquote': return shiftKey ? '~' : '`';
    case 'Minus': return shiftKey ? '_' : '-';
    case 'Equal': return shiftKey ? '+' : '=';
    case 'BracketLeft': return shiftKey ? '{' : '[';
    case 'BracketRight': return shiftKey ? '}' : ']';
    case 'Backslash': return shiftKey ? '|' : '\\';
    case 'Semicolon': return shiftKey ? ':' : ';';
    case 'Quote': return shiftKey ? '"' : "'";
    case 'Comma': return shiftKey ? '<' : ',';
    case 'Period': return shiftKey ? '>' : '.';
    case 'Slash': return shiftKey ? '?' : '/';
    default: break;
  }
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
