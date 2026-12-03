const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');
const { WebSocketServer } = require('ws');
const { connectDb } = require('./db');
const UserService = require('./services/userService');
const usersRouter = require('./routes/users');
const {
  securityHeaders,
  errorMiddleware,
  loggerMiddleware,
  rateLimitMiddleware
} = require('./middleware');

async function createApp() {
  const app = new Koa();
  const rootRouter = new Router();
  const { db } = await connectDb();
  const metrics = { requests: 0, byRoute: {}, startTime: Date.now() };
  const wsClients = new Set();

  const wsNotify = (payload) => {
    const msg = JSON.stringify(payload);
    for (const c of wsClients) {
      if (c.readyState === 1) c.send(msg);
    }
  };

  await UserService.createUser(db, {
    name: 'Vdovichenko Egor',
    email: 'egor@477.ru',
    group_name: '477',
    age: 20,
    course: 3,
    password: 'password123',
    role: 'admin'
  });
  await UserService.createUser(db, {
    name: 'Mariya Petrova',
    email: 'maria@477.ru',
    group_name: '477',
    age: 21,
    course: 3,
    password: 'password123',
    role: 'user'
  });

  app.use(securityHeaders());
  app.use(errorMiddleware());
  app.use(loggerMiddleware(metrics));
  app.use(rateLimitMiddleware(100, 60000));
  app.use(bodyParser());

  app.use(async (ctx, next) => {
    ctx.db = db;
    ctx.wsNotify = wsNotify;
    await next();
  });

  rootRouter.get('/health', (ctx) => {
    ctx.body = {
      status: 'ok',
      uptime: Math.floor((Date.now() - metrics.startTime) / 1000),
      db: 'connected'
    };
  });

  rootRouter.get('/metrics', (ctx) => {
    const lines = [
      '# HELP http_requests_total Total HTTP requests',
      '# TYPE http_requests_total counter'
    ];
    for (const [k, v] of Object.entries(metrics.byRoute)) {
      const [method, path, status] = k.split(':');
      lines.push(`http_requests_total{method="${method}",path="${path}",status="${status}"} ${v}`);
    }
    ctx.set('Content-Type', 'text/plain; charset=utf-8');
    ctx.body = lines.join('\n') + '\n';
  });

  rootRouter.get('/api-docs', (ctx) => {
    ctx.type = 'text/html; charset=utf-8';
    ctx.body = '<h1>Swagger UI - Lab 24 Users REST API</h1><p>OpenAPI 3.0 Spec: <a href="/api-docs.json">/api-docs.json</a></p>';
  });

  rootRouter.get('/api-docs.json', (ctx) => {
    ctx.body = {
      openapi: '3.0.0',
      info: { title: 'Lab 24 Users REST API', version: '1.0.0' },
      paths: {
        '/api/auth/register': { post: { summary: 'Register user' } },
        '/api/auth/login': { post: { summary: 'Login' } },
        '/api/users': { get: { summary: 'List users' }, post: { summary: 'Create user' } },
        '/health': { get: { summary: 'Healthcheck' } },
        '/metrics': { get: { summary: 'Prometheus metrics' } }
      }
    };
  });

  app.use(rootRouter.routes());
  app.use(usersRouter.routes());
  app.use(usersRouter.allowedMethods());

  return { app, db, wsClients };
}

if (require.main === module) {
  createApp().then(({ app, wsClients }) => {
    const PORT = process.env.PORT || 3000;
    const WS_PORT = process.env.WS_PORT || 3001;
    const wss = new WebSocketServer({ port: WS_PORT });
    wss.on('connection', (ws) => {
      wsClients.add(ws);
      ws.on('close', () => wsClients.delete(ws));
    });
    app.listen(PORT, () => {
      console.log('[INFO] MongoDB podklyuchena');
      console.log(`[INFO] Koa-server na portu ${PORT}`);
      console.log(`[INFO] Swagger: http://localhost:${PORT}/api-docs`);
      console.log(`[INFO] Metrics: http://localhost:${PORT}/metrics`);
      console.log(`[INFO] Health: http://localhost:${PORT}/health`);
      console.log('[INFO] Gruppa: 477');
    });
  });
}

module.exports = { createApp };
