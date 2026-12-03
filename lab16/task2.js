const express = require('express');

const app = express();
app.use(express.json());

let books = [
  { id: 1, title: 'Voina i mir', author: 'Tolstoi', year: 1869 },
  { id: 2, title: 'Anna Karenina', author: 'Tolstoi', year: 1877 },
  { id: 3, title: 'Master i Margarita', author: 'Bulgakov', year: 1967 }
];
let nextId = 4;

app.get('/api/books/search', (req, res) => {
  const author = String(req.query.author || '').toLowerCase();
  const found = books.filter((b) => b.author.toLowerCase().includes(author));
  res.json(found);
});

app.get('/api/books', (req, res) => {
  res.json(books);
});

app.get('/api/books/:id', (req, res) => {
  const book = books.find((b) => b.id === Number(req.params.id));
  if (!book) {
    return res.status(404).json({ error: 'Kniga ne naidena' });
  }
  res.json(book);
});

app.post('/api/books', (req, res) => {
  const { title, author, year } = req.body || {};
  if (!title || !author || !year) {
    return res.status(400).json({ error: 'Obyazatelnye polya: title, author, year' });
  }
  const book = { id: nextId++, title, author, year: Number(year) };
  books.push(book);
  res.status(201).json(book);
});

app.put('/api/books/:id', (req, res) => {
  const idx = books.findIndex((b) => b.id === Number(req.params.id));
  if (idx === -1) {
    return res.status(404).json({ error: 'Kniga ne naidena' });
  }
  const { title, author, year } = req.body || {};
  if (!title && !author && !year) {
    return res.status(400).json({ error: 'Net dannyh dlya obnovleniya' });
  }
  books[idx] = {
    ...books[idx],
    title: title || books[idx].title,
    author: author || books[idx].author,
    year: year ? Number(year) : books[idx].year
  };
  res.json(books[idx]);
});

app.delete('/api/books/:id', (req, res) => {
  const idx = books.findIndex((b) => b.id === Number(req.params.id));
  if (idx === -1) {
    return res.status(404).json({ error: 'Kniga ne naidena' });
  }
  const removed = books.splice(idx, 1)[0];
  res.json({ message: 'Kniga udalena', book: removed });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Express Books API zapushen na http://localhost:${PORT}`);
});
