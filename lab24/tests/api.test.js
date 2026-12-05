const assert = require('assert');
const http = require('http');
const { createApp } = require('../app');

function requestJson(port, method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = http.request({
      hostname: '127.0.0.1',
      port,
      path,
      method,
      headers: {
        ...headers,
        ...(data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {})
      }
    }, (res) => {
      let raw = '';
      res.on('data', (c) => (raw += c));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(raw) });
        } catch {
          resolve({ status: res.statusCode, headers: res.headers, body: raw });
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function runTests() {
  const { app } = await createApp();
  const server = app.listen(0);
  const port = server.address().port;
  let passed = 0;

  async function test(name, fn) {
    await fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  }

  console.log('=== Zapusk testov Lab 24 ===');

  await test('GET /health vozvrashchaet ok', async () => {
    const r = await requestJson(port, 'GET', '/health');
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.status, 'ok');
    assert.strictEqual(r.headers['x-group'], '477');
  });

  await test('GET /api/users vozvrashchaet spisok s paginaciei', async () => {
    const r = await requestJson(port, 'GET', '/api/users?page=1&limit=2');
    assert.strictEqual(r.status, 200);
    assert.ok(Array.isArray(r.body.data));
    assert.strictEqual(r.body.pagination.limit, 2);
  });

  await test('POST /api/users bez tokena vozvrashchaet 401', async () => {
    const r = await requestJson(port, 'POST', '/api/users', { name: 'Test', email: 't@477.ru', group_name: '477' });
    assert.strictEqual(r.status, 401);
  });

  await test('POST /api/auth/login i dostup k zashchishchennym marshrutam', async () => {
    const login = await requestJson(port, 'POST', '/api/auth/login', { email: 'egor@477.ru', password: 'password123' });
    assert.strictEqual(login.status, 200);
    assert.ok(login.body.accessToken);
    const created = await requestJson(
      port,
      'POST',
      '/api/users',
      { name: 'Petr Petrov', email: 'petr@477.ru', group_name: '477', age: 20, course: 3 },
      { Authorization: `Bearer ${login.body.accessToken}` }
    );
    assert.strictEqual(created.status, 201);
  });

  await test('GET /api/users/999 vozvrashchaet 404', async () => {
    const r = await requestJson(port, 'GET', '/api/users/999');
    assert.strictEqual(r.status, 404);
  });

  server.close();
  console.log(`\nTests: ${passed} passed, ${passed} total`);
}

runTests();
