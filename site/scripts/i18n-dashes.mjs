const DASH_RE = /[–—]/;

export function keysWithDashes(translations) {
  return Object.entries(translations)
    .filter(([, value]) => DASH_RE.test(value))
    .map(([key]) => key)
    .sort((a, b) => a.localeCompare(b));
}
