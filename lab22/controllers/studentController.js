const StudentService = require('../services/studentService');

const cache = new Map();
const TTL = 60000;

function invalidate() {
  cache.clear();
}

module.exports = {
  async getStudents(ctx) {
    const key = ctx.url;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.ts < TTL) {
      ctx.dbMetrics.cacheHits++;
      ctx.set('X-Cache', 'HIT');
      ctx.body = hit.data;
      return;
    }
    ctx.dbMetrics.cacheMisses++;
    const limit = Math.max(1, parseInt(ctx.query.limit, 10) || 10);
    const offset = Math.max(0, parseInt(ctx.query.offset, 10) || 0);
    const svc = new StudentService(ctx.db, ctx.dbMetrics);
    const res = await svc.list(limit, offset);
    cache.set(key, { ts: Date.now(), data: res });
    ctx.set('X-Cache', 'MISS');
    ctx.body = res;
  },

  async batchCreate(ctx) {
    const items = Array.isArray(ctx.request.body) ? ctx.request.body : [];
    const svc = new StudentService(ctx.db, ctx.dbMetrics);
    const res = await svc.batchCreate(items);
    invalidate();
    ctx.status = 201;
    ctx.body = res;
  },

  async getStats(ctx) {
    const svc = new StudentService(ctx.db, ctx.dbMetrics);
    ctx.body = await svc.stats();
  },

  async getMetrics(ctx) {
    const m = ctx.dbMetrics;
    const totalCache = m.cacheHits + m.cacheMisses;
    ctx.body = {
      queries: m.queries,
      avgTime: m.queries ? Number((m.totalMs / m.queries).toFixed(2)) : 0,
      errors: m.errors,
      cacheHitRate: totalCache ? Number((m.cacheHits / totalCache).toFixed(2)) : 0
    };
  },

  async getCacheStats(ctx) {
    ctx.body = { size: cache.size, hits: ctx.dbMetrics.cacheHits, misses: ctx.dbMetrics.cacheMisses };
  }
};
