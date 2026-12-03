const express = require('express');
const compression = require('compression');

const app = express();
app.use(compression());

const rateStore = new Map();
const LIMIT = 100;
const WINDOW_MS = 60000;

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    const stamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    console.log(`[${stamp}] ${req.method} ${req.originalUrl} ${res.statusCode} - ${ms}ms`);
  });
  next();
});

app.use((req, res, next) => {
  const ip = req.ip || '127.0.0.1';
  const now = Date.now();
  let rec = rateStore.get(ip);
  if (!rec || now - rec.start > WINDOW_MS) {
    rec = { count: 0, start: now };
  }
  rec.count++;
  rateStore.set(ip, rec);
  res.setHeader('X-RateLimit-Limit', LIMIT);
  res.setHeader('X-RateLimit-Remaining', Math.max(0, LIMIT - rec.count));
  if (rec.count > LIMIT) {
    return res.status(429).json({ error: 'Too Many Requests', status: 429 });
  }
  next();
});

app.get('/books', (req, res) => {
  res.json([{ id: 1, title: 'Voina i mir' }]);
});

app.get('/error', () => {
  const err = new Error('Kniga ne naidena');
  err.status = 404;
  throw err;
});

app.get('/async-error', async (req, res, next) => {
  try {
    await Promise.reject(new Error('Asinhronnaya oshibka servera'));
  } catch (err) {
    err.status = 500;
    next(err);
  }
});

app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Vnutrennyaya oshibka servera', status });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Express Middleware server zapushen na http://localhost:${PORT}`);
});
