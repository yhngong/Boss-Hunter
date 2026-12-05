const STANDARD_SUFFIXES = [
  '',
  'K',
  'M',
  'B',
  'T',
  'Qa',
  'Qi',
  'Sx',
  'Sp',
  'Oc',
  'No',
  'Dc',
];

function getAlphaSuffix(tierBeyondStandard: number): string {
  // 0 -> aa, 1 -> ab ... 25 -> az, 26 -> ba ...
  const first = Math.floor(tierBeyondStandard / 26);
  const second = tierBeyondStandard % 26;
  const c1 = String.fromCharCode(97 + Math.min(25, first));
  const c2 = String.fromCharCode(97 + second);
  return `${c1}${c2}`;
}

export function formatNumber(value: number, decimalsForSmall = 0): string {
  if (!Number.isFinite(value)) return '∞';
  if (value < 0) return '-' + formatNumber(-value, decimalsForSmall);
  if (value < 1000) {
    if (decimalsForSmall > 0 && value < 100) {
      return value.toFixed(decimalsForSmall);
    }
    return Math.floor(value).toLocaleString('en-US');
  }
  if (value < 10000) {
    return Math.floor(value).toLocaleString('en-US');
  }

  const tier = Math.floor(Math.log10(value) / 3);
  const scale = Math.pow(10, tier * 3);
  const scaled = value / scale;

  const suffix =
    tier < STANDARD_SUFFIXES.length
      ? STANDARD_SUFFIXES[tier]
      : getAlphaSuffix(tier - STANDARD_SUFFIXES.length);

  const digits = scaled >= 100 ? 1 : scaled >= 10 ? 2 : 2;
  return `${scaled.toFixed(digits)}${suffix}`;
}

export function formatPercent(value: number, decimals = 1): string {
  const pct = value * 100;
  if (Math.abs(pct - Math.round(pct)) < 0.01) {
    return `${Math.round(pct)}%`;
  }
  return `${pct.toFixed(decimals)}%`;
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  if (s < 60) return `${s}s`;
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  if (mins < 60) {
    return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
  }
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m`;
}
