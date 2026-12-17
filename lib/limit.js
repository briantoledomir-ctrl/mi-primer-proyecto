const hits = new Map();

export function allowRequest(key, limit = 30, windowMs = 60_000) {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((time) => now - time < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

/**
 * Build a rate-limit key from platform-controlled forwarding headers only.
 * Do not trust client-spoofable headers such as X-Real-IP first.
 */
export function requestKey(request) {
  const vercel = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (vercel) return vercel;

  // Prefer the last hop in X-Forwarded-For; the first value can be set by the client.
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded.split(",").map((part) => part.trim()).filter(Boolean);
    if (parts.length) return parts[parts.length - 1];
  }

  return "local";
}
