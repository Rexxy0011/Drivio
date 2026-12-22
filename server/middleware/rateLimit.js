// Lightweight sliding-window rate limiter middleware (Vercel / Express 5 compatible).
export const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 20,
  message = "Too many requests. Please try again later.",
} = {}) => {
  const hits = new Map();
  const MAX_TRACKED_KEYS = 5000;

  const getClientKey = (req) => {
    const forwarded = req.headers["x-forwarded-for"];
    if (typeof forwarded === "string" && forwarded.trim()) {
      return forwarded.split(",")[0].trim();
    }
    return req.ip || req.socket?.remoteAddress || "unknown";
  };

  return (req, res, next) => {
    const now = Date.now();
    const key = getClientKey(req);

    // Opportunistic cleanup to keep memory bounded
    if (hits.size > MAX_TRACKED_KEYS) {
      for (const [k, record] of hits.entries()) {
        if (record.resetAt <= now) hits.delete(k);
      }
    }

    let record = hits.get(key);
    if (!record || record.resetAt <= now) {
      record = { count: 0, resetAt: now + windowMs };
      hits.set(key, record);
    }

    record.count += 1;
    const remaining = Math.max(0, max - record.count);
    const retryAfterSec = Math.max(1, Math.ceil((record.resetAt - now) / 1000));

    res.setHeader("X-RateLimit-Limit", String(max));
    res.setHeader("X-RateLimit-Remaining", String(remaining));
    res.setHeader("X-RateLimit-Reset", String(Math.ceil(record.resetAt / 1000)));

    if (record.count > max) {
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        success: false,
        code: "RATE_LIMITED",
        message,
      });
    }

    next();
  };
};
