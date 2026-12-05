const Koa = require('koa');
const bodyParser = require('koa-bodyparser');
const { dbMiddleware } = require('./middleware/dbMiddleware');
const { migrate } = require('./migrate');
const { createPoolSafe } = require('./config/db');
const router = require('./routes/api');

const app = new Koa();

app.use(async (ctx, next) => {
  try {
    await next();
  } catch (err) {
    let status = err.status || 500;
    if (err.code === 'ER_DUP_ENTRY') status = 409;
    else if (err.code === 'ER_NO_REFERENCED_ROW') status = 400;
    else if (err.code === 'ECONNREFUSED') status = 503;
    ctx.status = status;
    ctx.body = { error: err.message, code: err.code || 'ERROR', status };
  }
});

app.use(bodyParser({ jsonLimit: '1mb' }));
app.use(dbMiddleware);
app.use(router.routes());
app.use(router.allowedMethods());

async function start() {
  await migrate('up');
  const { pool } = await createPoolSafe();
  const [rows] = await pool.query('SELECT * FROM students');
  if (rows.length === 0) {
    await pool.execute('INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)', ['Vdovichenko Egor', '477', 3, 4.8]);
    await pool.execute('INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)', ['Mariya Ivanova', '477', 3, 4.2]);
    await pool.execute('INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)', ['Petr Petrov', '478', 2, 3.9]);
  }
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log('[INFO] Pul MySQL sozdan (limit: 10)');
    console.log(`[INFO] Koa-server zapushen na portu ${PORT}`);
    console.log('[INFO] Gruppa: 477');
  });
}

start();
