const requests = new Map<string, number[]>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (requests.get(key) ?? []).filter(t => now - t < windowMs);
  if (hits.length >= limit) return false;
  hits.push(now);
  requests.set(key, hits);
  return true;
}
