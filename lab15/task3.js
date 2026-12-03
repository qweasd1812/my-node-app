const Koa = require('koa');
const Router = require('@koa/router');

const app = new Koa();
const router = new Router();

app.use(async (ctx, next) => {
  try {
    await next();
  } catch (err) {
    ctx.status = err.status || 500;
    ctx.body = {
      error: err.message || 'Vnutrennyaya oshibka servera',
      status: ctx.status
    };
  }
});

app.use(async (ctx, next) => {
  const start = Date.now();
  await next();
  const ms = Date.now() - start;
  const stamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
  console.log(`[${stamp}] ${ctx.method} ${ctx.url} ${ctx.status} - ${ms}ms`);
});

const requireAuth = async (ctx, next) => {
  const authHeader = ctx.headers.authorization;
  if (!authHeader) {
    ctx.status = 401;
    ctx.body = { error: 'Otsutstvuet zagolovok Authorization', status: 401 };
    return;
  }
  await next();
};

router.get('/', (ctx) => {
  ctx.body = { message: 'Koa Middleware server rabotaet' };
});

router.get('/protected', requireAuth, (ctx) => {
  ctx.body = { message: 'Dostup razreshen', token: ctx.headers.authorization };
});

router.get('/error', () => {
  const err = new Error('Testovaya oshibka servera');
  err.status = 500;
  throw err;
});

app.use(router.routes());
app.use(router.allowedMethods());

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Koa Middleware server zapushen na http://localhost:${PORT}`);
});
