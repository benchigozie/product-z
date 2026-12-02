
export function parsePriceToKobo(input: string): number | null {
    const raw = input.trim().toLowerCase();
    if (!raw) return null;
  
    // Strip commas and ₦ signs
    const cleaned = raw.replace(/[₦,\s]/g, '');
  
    const match = cleaned.match(/^(\d+(?:\.\d+)?)(k|m)?$/);
    if (!match) return null;
  
    const [, numStr, unit] = match;
    const num = Number(numStr);
    if (!Number.isFinite(num) || num < 0) return null;
  
    let naira: number;
    if (unit === 'k') naira = num * 1_000;
    else if (unit === 'm') naira = num * 1_000_000;
    else naira = num;
  
    return Math.round(naira * 100);
  }
  
  /**
   * Formats kobo into a compact display string.
   *   500_000_000   → "₦5M"
   *   50_000_000    → "₦500k"
   *   123_450_000   → "₦1.23M"
   */
  export function formatKoboShort(kobo: number): string {
    const naira = kobo / 100;
  
    if (naira >= 1_000_000) {
      const m = naira / 1_000_000;
      const rounded = m >= 100 ? Math.round(m) : Math.round(m * 100) / 100;
      return `₦${rounded}M`;
    }
    if (naira >= 1_000) {
      const k = naira / 1_000;
      const rounded = k >= 100 ? Math.round(k) : Math.round(k * 10) / 10;
      return `₦${rounded}k`;
    }
    return `₦${Math.round(naira)}`;
  }