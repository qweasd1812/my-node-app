const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const selfsigned = require('selfsigned');

const HTTP_PORT = process.env.PORT || 3000;
const HTTPS_PORT = process.env.HTTPS_PORT || 3443;
const publicDir = path.join(__dirname, 'public');
const logPath = path.join(__dirname, 'access.log');
const streamFile = path.join(__dirname, 'stream-sample.txt');

if (!fs.existsSync(streamFile)) {
  fs.writeFileSync(streamFile, 'Potokovye dannye Lab 20 (Gruppa 477)\n'.repeat(5000), 'utf8');
}

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

const metrics = {
  group: '477',
  total: 0,
  byMethod: {},
  byStatus: {},
  startTime: Date.now()
};

const middlewares = [
  (req, res, next) => {
    res.setHeader('X-Group', '477');
    metrics.total++;
    metrics.byMethod[req.method] = (metrics.byMethod[req.method] || 0) + 1;
    res.on('finish', () => {
      metrics.byStatus[res.statusCode] = (metrics.byStatus[res.statusCode] || 0) + 1;
      const stamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
      const line = `[${stamp}] [477] ${req.method} ${req.url} ${res.statusCode}\n`;
      fs.appendFile(logPath, line, () => {});
      console.log(line.trim());
    });
    next();
  }
];

function runMiddlewares(req, res, finalHandler) {
  let idx = 0;
  function next(err) {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
      return;
    }
    const fn = middlewares[idx++];
    if (fn) fn(req, res, next);
    else finalHandler(req, res);
  }
  next();
}

function handleRequest(req, res) {
  const pathname = new URL(req.url, 'http://localhost').pathname;

  if (pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('=== HTTP/HTTPS server rabotaet! ===\nGruppa: 477');
    return;
  }

  if (pathname === '/metrics') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({
      ...metrics,
      uptime: Math.floor((Date.now() - metrics.startTime) / 1000)
    }, null, 2));
    return;
  }

  if (pathname === '/stream') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    fs.createReadStream(streamFile).pipe(res);
    return;
  }

  if (pathname.startsWith('/static/')) {
    const rel = pathname.slice('/static/'.length);
    if (rel.includes('..')) {
      res.writeHead(403, { 'Content-Type': 'text/plain' });
      res.end('403 Forbidden');
      return;
    }
    const target = path.resolve(publicDir, rel);
    if (!target.startsWith(publicDir) || !fs.existsSync(target)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
      return;
    }
    const content = fs.readFileSync(target);
    const etag = `"${crypto.createHash('md5').update(content).digest('hex').slice(0, 8)}"`;
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304);
      res.end();
      return;
    }
    const ext = path.extname(target);
    res.writeHead(200, {
      'Content-Type': mimeTypes[ext] || 'application/octet-stream',
      'Cache-Control': 'max-age=60',
      ETag: etag
    });
    res.end(content);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('404 Not Found');
}

const appHandler = (req, res) => runMiddlewares(req, res, handleRequest);

const pems = selfsigned.generate([{ name: 'commonName', value: 'localhost' }], { days: 30, keySize: 2048 });
const httpServer = http.createServer(appHandler);
const httpsServer = https.createServer({ key: pems.private, cert: pems.cert }, appHandler);

httpServer.on('clientError', (err, socket) => {
  socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
});

httpServer.listen(HTTP_PORT, () => {
  console.log(`[INFO] HTTP-server zapushen na portu ${HTTP_PORT}`);
});
httpsServer.listen(HTTPS_PORT, () => {
  console.log(`[INFO] HTTPS-server zapushen na portu ${HTTPS_PORT}`);
  console.log('[INFO] Gruppa: 477');
});

process.on('SIGINT', () => {
  console.log('\n[INFO] Korrektnoe zavershenie servera...');
  httpServer.close(() => {
    httpsServer.close(() => process.exit(0));
  });
});
