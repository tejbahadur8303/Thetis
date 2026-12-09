const SENSITIVE_KEYS = new Set(['password', 'passwordHash', 'token', 'accessToken', 'refreshToken', 'resetToken', 'authorization', 'cookie']);

function redact(obj: unknown): unknown {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(redact);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    out[k] = SENSITIVE_KEYS.has(k) ? '[REDACTED]' : redact(v);
  }
  return out;
}

export const logger = {
  info(message: string, meta?: Record<string, unknown>) {
    if (process.env.NODE_ENV === 'test') return;
    console.log(JSON.stringify({ level: 'info', time: new Date().toISOString(), message, ...(meta ? { meta: redact(meta) } : {}) }));
  },
  warn(message: string, meta?: Record<string, unknown>) {
    if (process.env.NODE_ENV === 'test') return;
    console.warn(JSON.stringify({ level: 'warn', time: new Date().toISOString(), message, ...(meta ? { meta: redact(meta) } : {}) }));
  },
  error(message: string, meta?: Record<string, unknown>) {
    if (process.env.NODE_ENV === 'test') return;
    console.error(JSON.stringify({ level: 'error', time: new Date().toISOString(), message, ...(meta ? { meta: redact(meta) } : {}) }));
  },
};
