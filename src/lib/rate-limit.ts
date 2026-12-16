// Basic per-process protection. Add a shared edge/WAF limit for multi-instance deployments.
const attempts = new Map<string, { count: number; expires: number }>();
export function rateLimited(key: string, now = Date.now()) {
  for (const [ip, entry] of attempts)
    if (entry.expires <= now) attempts.delete(ip);
  const entry = attempts.get(key);
  if (entry) {
    entry.count++;
    return entry.count > 5;
  }
  if (attempts.size >= 10000) return true;
  attempts.set(key, { count: 1, expires: now + 10 * 60 * 1000 });
  return false;
}
