type LogLevel = 'debug' | 'info' | 'warn' | 'error';

function safe(obj: Record<string, unknown>) {
  const copy: Record<string, unknown> = {};
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  function sanitize(val: unknown): unknown {
    if (val == null) return val;
    if (typeof val === 'string') return /@/.test(val) || /\d{6,}/.test(val) ? '[redacted]' : val;
    if (Array.isArray(val)) return val.map(sanitize);
    if (typeof val === 'object') {
      const o: Record<string, unknown> = {};
      for (const k of Object.keys(val as Record<string, unknown>)) {
        if (/email|phone|notes?|key|secret|token|service_role/i.test(k)) {
          o[k] = '[redacted]';
        } else {
          o[k] = sanitize((val as Record<string, unknown>)[k]);
        }
      }
      return o;
    }
    return val;
  }

  for (const k of Object.keys(obj)) {
    copy[k] = sanitize(obj[k]);
  }
  return copy;
}

export function log(level: LogLevel, message: string, meta?: Record<string, unknown>) {
  const out = { level, message, ...(meta ? safe(meta) : {}) };
  // Simple console sink; replaceable with structured logger in future
  if (level === 'error') console.error(JSON.stringify(out));
  else if (level === 'warn') console.warn(JSON.stringify(out));
  else console.log(JSON.stringify(out));
}

const Logger = { log };
export default Logger;
