/**
 * Validate and normalize external URLs. Only allows http: and https: schemes
 * to prevent javascript:/data: XSS vectors.
 */
export function isValidSafeUrl(raw?: string | null): boolean {
  if (!raw || raw.trim() === '') return true;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function normalizeUrl(raw?: string | null): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const parsed = new URL(trimmed);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http and https URLs are allowed');
  }
  return trimmed;
}
