const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
  res.send(`
    <!DOCTYPE html>
    <html>
      <head><title>Laboratornaya rabota 16</title></head>
      <body>
        <h1>Laboratornaya rabota N16</h1>
        <p>Gruppa: 477</p>
        <p>Tekushchee vremya: ${now}</p>
        <p>Dobro pozhalovat na server Express.js!</p>
        <ul>
          <li><a href="/">/</a></li>
          <li><a href="/about">/about</a></li>
          <li><a href="/contacts">/contacts</a></li>
        </ul>
      </body>
    </html>
  `);
});

app.get('/about', (req, res) => {
  res.send('<h1>O razrabotchike</h1><p>Student: Vdovichenko Egor Dmitrievich, Gruppa: 477</p>');
});

app.get('/contacts', (req, res) => {
  res.send('<h1>Kontakty</h1><p>Email: egor.vdovichenko@example.com</p>');
});

app.listen(PORT, () => {
  console.log(`Express server zapushen na http://localhost:${PORT}`);
});
