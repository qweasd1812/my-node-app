const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');
const { WebSocketServer } = require('ws');
const { createMongoClientSafe } = require('./config/mongo');
const StudentDAO = require('./dao/studentDao');

const app = new Koa();
const router = new Router({ prefix: '/api' });

const metrics = { queries: 0, totalMs: 0, errors: 0 };
const cache = new Map();

async function start() {
  const { client } = await createMongoClientSafe();
  const db = client.db('group_477');
  const dao = new StudentDAO(db, client);
  await dao.initIndexes();

  await dao.create({ name: 'Vdovichenko Egor', group_name: '477', course: 3, grade: 4.8 });
  await dao.create({ name: 'Ivan Ivanov', group_name: '477', course: 3, grade: 4.5 });
  await dao.create({ name: 'Mariya Petrova', group_name: '478', course: 2, grade: 3.9 });

  const WS_PORT = process.env.WS_PORT || 3001;
  const wss = new WebSocketServer({ port: WS_PORT });
  const clients = new Set();
  wss.on('connection', (ws) => {
    clients.add(ws);
    ws.on('close', () => clients.delete(ws));
  });

  const cs = db.collection('students').watch();
  cs.on('change', (ev) => {
    const msg = `[CHANGE] ${ev.operationType}: ${JSON.stringify(ev.fullDocument || ev.documentKey)}`;
    console.log(msg);
    for (const ws of clients) {
      if (ws.readyState === 1) ws.send(msg);
    }
  });

  app.use(async (ctx, next) => {
    const t0 = performance.now();
    try {
      await next();
      metrics.queries++;
      const ms = performance.now() - t0;
      metrics.totalMs += ms;
      console.log(`[${new Date().toISOString().substring(0, 19)}] [477] ${ctx.method} ${ctx.url} (${ms.toFixed(2)}ms)`);
    } catch (err) {
      metrics.errors++;
      ctx.status = err.status || 500;
      ctx.body = { error: err.message };
    }
  });

  router.get('/students', async (ctx) => {
    const key = ctx.url;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.ts < 60000) {
      ctx.set('X-Cache', 'HIT');
      ctx.body = hit.data;
      return;
    }
    const limit = parseInt(ctx.query.limit, 10) || 10;
    const offset = parseInt(ctx.query.offset, 10) || 0;
    const data = await dao.findAll({ limit, offset });
    cache.set(key, { ts: Date.now(), data });
    ctx.set('X-Cache', 'MISS');
    ctx.body = data;
  });

  router.get('/students/stats', async (ctx) => {
    ctx.body = await dao.getStats();
  });

  router.get('/students/search', async (ctx) => {
    ctx.body = await dao.search(ctx.query.q || '');
  });

  router.post('/students', async (ctx) => {
    cache.clear();
    ctx.status = 201;
    ctx.body = await dao.create(ctx.request.body);
  });

  router.post('/students/batch', async (ctx) => {
    cache.clear();
    ctx.status = 201;
    ctx.body = await dao.batchCreate(ctx.request.body || []);
  });

  router.get('/metrics', (ctx) => {
    ctx.body = {
      queries: metrics.queries,
      avgTime: metrics.queries ? Number((metrics.totalMs / metrics.queries).toFixed(2)) : 0,
      errors: metrics.errors
    };
  });

  app.use(bodyParser());
  app.use(router.routes());
  app.use(router.allowedMethods());

  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log('[INFO] MongoDB podklyuchena: group_477');
    console.log('[INFO] Change Stream zapushen');
    console.log(`[INFO] Koa-server na portu ${PORT}`);
    console.log(`[INFO] WebSocket na portu ${WS_PORT}`);
  });
}

start();
