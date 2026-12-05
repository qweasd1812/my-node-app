const http = require('http');

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  let status = 200;
  let body = '';

  if (req.method === 'GET' && req.url === '/') {
    body = `<h1>Laboratornaya rabota N20</h1><p>Gruppa: 477</p><p>Metod: ${req.method}</p><p>URL: ${req.url}</p>`;
  } else if (req.method === 'GET' && req.url === '/about') {
    body = '<h1>O studente</h1><p>Gruppa: 477</p><p>Student: Vdovichenko Egor Dmitrievich</p>';
  } else {
    status = 404;
    body = `<h1>404 Not Found</h1><p>Put ${req.url} ne naiden</p>`;
  }

  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(body);

  const stamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
  console.log(`[${stamp}] ${req.method} ${req.url} ${status}`);
});

server.listen(PORT, () => {
  console.log(`Server zapushen na portu ${PORT}`);
});
