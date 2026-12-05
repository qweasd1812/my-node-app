const http = require('http');
const querystring = require('querystring');

const PORT = process.env.PORT || 3000;
const MAX_BODY = 1024 * 1024;

const server = http.createServer((req, res) => {
  const chunks = [];
  let size = 0;
  let aborted = false;

  req.on('data', (chunk) => {
    size += chunk.length;
    if (size > MAX_BODY) {
      aborted = true;
      res.writeHead(413, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('413 Payload Too Large');
      req.destroy();
      return;
    }
    chunks.push(chunk);
  });

  req.on('end', () => {
    if (aborted) return;
    const raw = Buffer.concat(chunks);
    const ctype = (req.headers['content-type'] || '').split(';')[0].trim();
    console.log(`[BODY] ${req.method} ${req.url} | Content-Type: ${ctype || 'none'} | Razmer: ${size} bait`);

    if (req.method === 'POST' && req.url === '/echo') {
      if (ctype === 'application/json') {
        try {
          const parsed = JSON.parse(raw.toString('utf8'));
          parsed.group = '477';
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify(parsed, null, 2));
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid JSON' }));
        }
        return;
      }
      if (ctype === 'application/octet-stream') {
        res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
        res.end(raw);
        return;
      }
      res.writeHead(200, { 'Content-Type': ctype || 'text/plain; charset=utf-8' });
      res.end(raw.toString('utf8'));
      return;
    }

    if (req.method === 'POST' && req.url === '/form') {
      const parsed = querystring.parse(raw.toString('utf8'));
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(parsed, null, 2));
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  });

  req.on('error', (err) => {
    if (!aborted) {
      res.writeHead(500);
      res.end(err.message);
    }
  });
});

server.listen(PORT, () => {
  console.log(`HTTP Body server zapushen na portu ${PORT}`);
});
