const FF_COMMAND_PALETTE_KEY = 'exportso_ff_command_palette';

/**
 * Feature flag for Cryptic Command Palette (enabled by default;
 * can be turned off via ?cmd=0 or localStorage key exportso_ff_command_palette="0").
 */
export function isCommandPaletteEnabled(): boolean {
  try {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const q = params.get('cmd');
      if (q === '0' || q === 'false') return false;
      if (q === '1' || q === 'true') return true;
    }
    const stored = localStorage.getItem(FF_COMMAND_PALETTE_KEY);
    if (stored === '0' || stored === 'false') return false;
  } catch {
    // ignore
  }
  return true;
}
