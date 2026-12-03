const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'lab24-jwt-secret';
const rateMap = new Map();

function securityHeaders() {
  return async (ctx, next) => {
    ctx.set('X-Group', '477');
    ctx.set('X-Content-Type-Options', 'nosniff');
    ctx.set('X-Frame-Options', 'DENY');
    ctx.set('Access-Control-Allow-Origin', '*');
    await next();
  };
}

function errorMiddleware() {
  return async (ctx, next) => {
    try {
      await next();
    } catch (err) {
      ctx.status = err.status || 500;
      ctx.body = {
        error: err.message || 'Internal Server Error',
        status: ctx.status,
        ...(err.details ? { details: err.details } : {})
      };
    }
  };
}

function loggerMiddleware(metrics) {
  return async (ctx, next) => {
    const t0 = Date.now();
    await next();
    const ms = Date.now() - t0;
    metrics.requests++;
    const key = `${ctx.method}:${ctx.path}:${ctx.status}`;
    metrics.byRoute[key] = (metrics.byRoute[key] || 0) + 1;
    console.log(`[${new Date().toISOString().substring(0, 19)}] [477] ${ctx.method} ${ctx.url} ${ctx.status} - ${ms}ms`);
  };
}

function rateLimitMiddleware(limit = 100, windowMs = 60000) {
  return async (ctx, next) => {
    const ip = ctx.ip || '127.0.0.1';
    const now = Date.now();
    let entry = rateMap.get(ip);
    if (!entry || now - entry.start > windowMs) {
      entry = { count: 0, start: now };
    }
    entry.count++;
    rateMap.set(ip, entry);
    ctx.set('X-RateLimit-Limit', String(limit));
    ctx.set('X-RateLimit-Remaining', String(Math.max(0, limit - entry.count)));
    if (entry.count > limit) {
      ctx.status = 429;
      ctx.body = { error: 'Too Many Requests', status: 429 };
      return;
    }
    await next();
  };
}

function validateBody(schema) {
  return async (ctx, next) => {
    const { error, value } = schema.validate(ctx.request.body || {}, { abortEarly: false });
    if (error) {
      const err = new Error('Validation failed');
      err.status = 400;
      err.details = error.details.map((d) => ({ field: d.path.join('.'), message: d.message }));
      throw err;
    }
    ctx.request.body = value;
    await next();
  };
}

function validateQuery(schema) {
  return async (ctx, next) => {
    const { error, value } = schema.validate(ctx.query || {}, { abortEarly: false });
    if (error) {
      const err = new Error('Validation failed');
      err.status = 400;
      err.details = error.details.map((d) => ({ field: d.path.join('.'), message: d.message }));
      throw err;
    }
    ctx.validatedQuery = value;
    await next();
  };
}

function authMiddleware() {
  return async (ctx, next) => {
    const header = ctx.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      ctx.status = 401;
      ctx.body = { error: 'Unauthorized', status: 401 };
      return;
    }
    try {
      ctx.user = jwt.verify(token, JWT_SECRET);
      await next();
    } catch {
      ctx.status = 401;
      ctx.body = { error: 'Invalid or expired token', status: 401 };
    }
  };
}

function requireRole(role) {
  return async (ctx, next) => {
    if (!ctx.user || ctx.user.role !== role) {
      ctx.status = 403;
      ctx.body = { error: `Forbidden: ${role} role required`, status: 403 };
      return;
    }
    await next();
  };
}

module.exports = {
  securityHeaders,
  errorMiddleware,
  loggerMiddleware,
  rateLimitMiddleware,
  validateBody,
  validateQuery,
  authMiddleware,
  requireRole
};
