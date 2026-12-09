const NAMED_SUFFIXES = ['', 'K', 'M', 'B', 'T'];

/** Suffix for 1000^tier: K, M, B, T, then aa, ab, … az, ba, … */
function suffix(tier: number): string {
  if (tier < NAMED_SUFFIXES.length) return NAMED_SUFFIXES[tier];
  const index = tier - NAMED_SUFFIXES.length;
  const first = String.fromCharCode(97 + (Math.floor(index / 26) % 26));
  const second = String.fromCharCode(97 + (index % 26));
  return first + second;
}

/**
 * Short form of a large number, rounded down so the player is never shown
 * more than they have: 999, 1.23K, 45.6M, 789B, 1.00aa.
 */
export function formatNumber(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  if (value < 1000) return String(Math.floor(value));
  let tier = Math.floor(Math.log10(value) / 3);
  let scaled = value / Math.pow(1000, tier);
  // Guard against floating-point edges such as 999999.9999 / 1000 → 1000.
  if (scaled >= 1000) {
    scaled /= 1000;
    tier++;
  } else if (scaled < 1) {
    scaled *= 1000;
    tier--;
  }
  const decimals = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
  const factor = Math.pow(10, decimals);
  return (Math.floor(scaled * factor) / factor).toFixed(decimals) + suffix(tier);
}

/** 45s, 12m, 3h 05m */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${String(minutes % 60).padStart(2, '0')}m`;
}

/** 04:59 */
export function formatCountdown(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}
