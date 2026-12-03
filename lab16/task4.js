const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());

const logFile = path.join(__dirname, 'books.log');
function logOp(action, details) {
  const line = `[${new Date().toISOString()}] ${action}: ${JSON.stringify(details)}\n`;
  fs.appendFile(logFile, line, () => {});
}

let books = [
  { id: 1, title: 'Voina i mir', author: 'Tolstoi', year: 1869, genre: 'roman' },
  { id: 2, title: 'Prestuplenie i nakazanie', author: 'Dostoevskii', year: 1866, genre: 'roman' },
  { id: 3, title: 'Master i Margarita', author: 'Bulgakov', year: 1967, genre: 'fantastika' },
  { id: 4, title: '1984', author: 'Oruell', year: 1949, genre: 'antiutopiya' },
  { id: 5, title: 'Idiot', author: 'Dostoevskii', year: 1869, genre: 'roman' }
];
let nextId = 6;

app.get('/api/books/stats', (req, res) => {
  const byAuthor = {};
  const byGenre = {};
  let minYear = Infinity;
  let maxYear = -Infinity;
  for (const b of books) {
    byAuthor[b.author] = (byAuthor[b.author] || 0) + 1;
    byGenre[b.genre] = (byGenre[b.genre] || 0) + 1;
    if (b.year < minYear) minYear = b.year;
    if (b.year > maxYear) maxYear = b.year;
  }
  res.json({
    total: books.length,
    byAuthor,
    byGenre,
    oldestYear: books.length ? minYear : null,
    newestYear: books.length ? maxYear : null
  });
});

app.get('/api/books', (req, res) => {
  let resBooks = [...books];
  const { author, year, yearFrom, yearTo, sort, search, limit = 10, page = 1 } = req.query;

  if (author) {
    resBooks = resBooks.filter((b) => b.author.toLowerCase().includes(String(author).toLowerCase()));
  }
  if (year) {
    resBooks = resBooks.filter((b) => b.year === Number(year));
  }
  if (yearFrom) {
    resBooks = resBooks.filter((b) => b.year >= Number(yearFrom));
  }
  if (yearTo) {
    resBooks = resBooks.filter((b) => b.year <= Number(yearTo));
  }
  if (search) {
    const q = String(search).toLowerCase();
    resBooks = resBooks.filter(
      (b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)
    );
  }
  if (sort) {
    const desc = String(sort).startsWith('-');
    const field = desc ? String(sort).slice(1) : String(sort);
    resBooks.sort((a, b) => {
      if (a[field] < b[field]) return desc ? 1 : -1;
      if (a[field] > b[field]) return desc ? -1 : 1;
      return 0;
    });
  }

  const lim = Math.max(1, parseInt(limit, 10) || 10);
  const pg = Math.max(1, parseInt(page, 10) || 1);
  const offset = (pg - 1) * lim;
  res.json({
    total: resBooks.length,
    page: pg,
    limit: lim,
    items: resBooks.slice(offset, offset + lim)
  });
});

app.get('/api/books/:id', (req, res) => {
  const book = books.find((b) => b.id === Number(req.params.id));
  if (!book) {
    return res.status(404).json({ error: 'Kniga ne naidena' });
  }
  res.json(book);
});

app.post('/api/books', (req, res) => {
  const { title, author, year, genre = 'roman' } = req.body || {};
  if (!title || !String(title).trim() || !author || !year || Number(year) < 1000 || Number(year) > 2100) {
    return res.status(400).json({ error: 'Nekorrektnye dannye knigi' });
  }
  const dup = books.find(
    (b) => b.title.toLowerCase() === String(title).toLowerCase() && b.author.toLowerCase() === String(author).toLowerCase()
  );
  if (dup) {
    return res.status(409).json({ error: 'Dublikat knigi uzhe sushchestvuet' });
  }
  const book = { id: nextId++, title: String(title).trim(), author: String(author).trim(), year: Number(year), genre };
  books.push(book);
  logOp('CREATE', book);
  res.status(201).json(book);
});

app.put('/api/books/:id', (req, res) => {
  const idx = books.findIndex((b) => b.id === Number(req.params.id));
  if (idx === -1) {
    return res.status(404).json({ error: 'Kniga ne naidena' });
  }
  const { title, author, year, genre } = req.body || {};
  books[idx] = {
    ...books[idx],
    title: title || books[idx].title,
    author: author || books[idx].author,
    year: year ? Number(year) : books[idx].year,
    genre: genre || books[idx].genre
  };
  logOp('UPDATE', books[idx]);
  res.json(books[idx]);
});

app.delete('/api/books/:id', (req, res) => {
  const idx = books.findIndex((b) => b.id === Number(req.params.id));
  if (idx === -1) {
    return res.status(404).json({ error: 'Kniga ne naidena' });
  }
  const removed = books.splice(idx, 1)[0];
  logOp('DELETE', { id: removed.id });
  res.json({ message: 'Kniga udalena', book: removed });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Express Library API zapushen na http://localhost:${PORT}`);
});
