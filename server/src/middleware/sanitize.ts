import { NextFunction, Request, Response } from 'express';

/**
 * Strips MongoDB operator keys ($..., keys containing '.') from req.body,
 * req.query, and req.params recursively to prevent NoSQL operator injection.
 */
function cleanObject(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(cleanObject);
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith('$') || k.includes('.')) continue;
      out[k] = cleanObject(v);
    }
    return out;
  }
  return value;
}

export function sanitizeInput(req: Request, _res: Response, next: NextFunction): void {
  if (req.body && typeof req.body === 'object') {
    req.body = cleanObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = cleanObject(req.query) as Request['query'];
  }
  if (req.params && typeof req.params === 'object') {
    req.params = cleanObject(req.params) as Request['params'];
  }
  next();
}
