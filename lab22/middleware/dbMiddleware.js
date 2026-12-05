const { createPoolSafe } = require('../config/db');

let cachedPool = null;
const metrics = { queries: 0, totalMs: 0, errors: 0, cacheHits: 0, cacheMisses: 0 };

async function dbMiddleware(ctx, next) {
  if (!cachedPool) {
    const res = await createPoolSafe();
    cachedPool = res.pool;
  }
  ctx.db = cachedPool;
  ctx.dbMetrics = metrics;
  await next();
}

module.exports = { dbMiddleware, metrics };
