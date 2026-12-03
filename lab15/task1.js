const Koa = require('koa');

const app = new Koa();
const PORT = process.env.PORT || 3000;

app.use(async (ctx) => {
  if (ctx.path === '/') {
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    ctx.type = 'text/html; charset=utf-8';
    ctx.body = `
      <!DOCTYPE html>
      <html>
        <head><title>Laboratornaya rabota 15</title></head>
        <body>
          <h1>Laboratornaya rabota N15</h1>
          <p>Gruppa: 477</p>
          <p>Tekushchee vremya: ${now}</p>
          <p>Dobro pozhalovat na server Koa.js!</p>
        </body>
      </html>
    `;
  } else {
    ctx.status = 404;
    ctx.body = 'Stranica ne naidena';
  }
});

app.listen(PORT, () => {
  console.log(`Koa server zapushen na http://localhost:${PORT}`);
});
