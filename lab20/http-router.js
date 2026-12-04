const http = require('http');

const PORT = process.env.PORT || 3000;

let students = [
  { id: 1, name: 'Vdovichenko Egor', group: '477' },
  { id: 2, name: 'Mariya Ivanova', group: '477' },
  { id: 3, name: 'Petr Petrov', group: '478' }
];
let nextId = 4;

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch (e) {
        reject(e);
      }
    });
  });
}

const routes = [
  {
    method: 'GET',
    pattern: /^\/api\/students$/,
    handler: (req, res, params, query) => {
      const group = query.get('group');
      const list = group ? students.filter((s) => s.group === group) : students;
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(list, null, 2));
    }
  },
  {
    method: 'GET',
    pattern: /^\/api\/students\/(\d+)$/,
    handler: (req, res, params) => {
      const st = students.find((s) => s.id === Number(params[0]));
      if (!st) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Student ne naiden' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(st));
    }
  },
  {
    method: 'POST',
    pattern: /^\/api\/students$/,
    handler: async (req, res) => {
      const body = await readJson(req);
      const st = { id: nextId++, name: body.name || 'Bez imeni', group: body.group || '477' };
      students.push(st);
      res.writeHead(201, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(st));
    }
  },
  {
    method: 'PUT',
    pattern: /^\/api\/students\/(\d+)$/,
    handler: async (req, res, params) => {
      const idx = students.findIndex((s) => s.id === Number(params[0]));
      if (idx === -1) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Student ne naiden' }));
        return;
      }
      const body = await readJson(req);
      students[idx] = { ...students[idx], ...body };
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(students[idx]));
    }
  },
  {
    method: 'DELETE',
    pattern: /^\/api\/students\/(\d+)$/,
    handler: (req, res, params) => {
      const idx = students.findIndex((s) => s.id === Number(params[0]));
      if (idx === -1) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Student ne naiden' }));
        return;
      }
      students.splice(idx, 1);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ deleted: true, id: Number(params[0]) }));
    }
  }
];

const server = http.createServer(async (req, res) => {
  const parsed = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = parsed.pathname;

  let pathMatched = false;
  let handled = false;

  for (const r of routes) {
    const m = pathname.match(r.pattern);
    if (m) {
      pathMatched = true;
      if (r.method === req.method) {
        await r.handler(req, res, m.slice(1), parsed.searchParams);
        handled = true;
        break;
      }
    }
  }

  if (!handled) {
    if (pathMatched) {
      res.writeHead(405, { 'Content-Type': 'text/plain' });
      res.end('405 Method Not Allowed');
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
    }
  }

  const stamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
  console.log(`[${stamp}] [477] ${req.method} ${req.url} ${res.statusCode}`);
});

server.listen(PORT, () => {
  console.log(`HTTP Router zapushen na portu ${PORT}`);
});
