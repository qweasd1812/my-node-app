const express = require('express');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'lab16-secret-key';
const CACHE_TTL = 5 * 60 * 1000;
const cache = new Map();

const authors = ['Tolstoi', 'Dostoevskii', 'Bulgakov', 'Chehov', 'Pushkin'];
const genres = ['roman', 'fantastika', 'rasskaz', 'poema'];
const books = Array.from({ length: 100 }, (_, i) => ({
  id: i + 1,
  title: `Kniga N${i + 1} (Gruppa 477)`,
  author: authors[i % authors.length],
  year: 1850 + (i % 150),
  genre: genres[i % genres.length],
  isbn: `978-5-477-${String(i + 1).padStart(5, '0')}`,
  available: i % 3 !== 0,
  reviews: []
}));
let nextBookId = 101;

const users = [
  { id: 1, email: 'admin@477.ru', password: 'admin', name: 'Admin', role: 'admin' }
];
let nextUserId = 2;

function invalidateCache() {
  cache.clear();
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Trebuetsya JWT token' });
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Nekorrektnyi JWT token' });
  }
}

function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Dostup tolko dlya administratora' });
  }
  next();
}

app.post('/auth/register', (req, res) => {
  const { email, password, name, role = 'user' } = req.body || {};
  if (!email || !password || !name) {
    return res.status(400).json({ error: 'Obyazatelnye polya: email, password, name' });
  }
  if (users.some((u) => u.email === email)) {
    return res.status(409).json({ error: 'Polzovatel uzhe sushchestvuet' });
  }
  const user = { id: nextUserId++, email, password, name, role: role === 'admin' ? 'admin' : 'user' };
  users.push(user);
  res.status(201).json({ message: 'Registraciya uspeshna', id: user.id, email: user.email, role: user.role });
});

app.post('/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = users.find((u) => u.email === email && u.password === password);
  if (!user) {
    return res.status(401).json({ error: 'Nevernyi email ili parol' });
  }
  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '1h' });
  res.json({ token, role: user.role });
});

app.get('/api/books/available', authMiddleware, (req, res) => {
  res.json(books.filter((b) => b.available));
});

app.get('/api/books/recommendations', authMiddleware, (req, res) => {
  const genre = String(req.query.genre || 'roman');
  res.json(books.filter((b) => b.genre === genre).slice(0, 5));
});

app.get('/api/books/export', authMiddleware, (req, res) => {
  if (req.query.format === 'csv') {
    const csv = ['id,title,author,year,genre,isbn']
      .concat(books.map((b) => `${b.id},"${b.title}","${b.author}",${b.year},${b.genre},${b.isbn}`))
      .join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    return res.send(csv);
  }
  res.json(books);
});

app.post('/api/books/import', authMiddleware, adminOnly, (req, res) => {
  const csv = String((req.body && req.body.csv) || '');
  const lines = csv.split('\n').map((l) => l.trim()).filter(Boolean);
  let added = 0;
  for (const line of lines) {
    const [title, author, year, genre = 'roman'] = line.split(',');
    if (title && author && year) {
      books.push({
        id: nextBookId++,
        title: title.trim(),
        author: author.trim(),
        year: Number(year),
        genre: genre.trim(),
        isbn: `978-5-477-${String(nextBookId).padStart(5, '0')}`,
        available: true,
        reviews: []
      });
      added++;
    }
  }
  invalidateCache();
  res.status(201).json({ imported: added });
});

app.get('/api/books', authMiddleware, (req, res) => {
  const key = req.originalUrl;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.ts < CACHE_TTL) {
    res.setHeader('X-Cache', 'HIT');
    return res.json(cached.data);
  }
  let result = [...books];
  const { author, search, limit = 10, page = 1 } = req.query;
  if (author) result = result.filter((b) => b.author.toLowerCase().includes(String(author).toLowerCase()));
  if (search) result = result.filter((b) => b.title.toLowerCase().includes(String(search).toLowerCase()));
  const lim = Math.max(1, parseInt(limit, 10) || 10);
  const pg = Math.max(1, parseInt(page, 10) || 1);
  const payload = { total: result.length, page: pg, limit: lim, items: result.slice((pg - 1) * lim, pg * lim) };
  cache.set(key, { ts: Date.now(), data: payload });
  res.setHeader('X-Cache', 'MISS');
  res.json(payload);
});

app.get('/api/books/:id', authMiddleware, (req, res) => {
  const book = books.find((b) => b.id === Number(req.params.id));
  if (!book) return res.status(404).json({ error: 'Kniga ne naidena' });
  res.json(book);
});

app.post('/api/books', authMiddleware, adminOnly, (req, res) => {
  const { title, author, year, genre = 'roman' } = req.body || {};
  if (!title || !author || !year || Number(year) < 1000) {
    return res.status(400).json({ error: 'Validaciya ne proidena' });
  }
  const book = {
    id: nextBookId++,
    title,
    author,
    year: Number(year),
    genre,
    isbn: `978-5-477-${String(nextBookId).padStart(5, '0')}`,
    available: true,
    reviews: []
  };
  books.push(book);
  invalidateCache();
  res.status(201).json(book);
});

app.put('/api/books/:id', authMiddleware, (req, res) => {
  const idx = books.findIndex((b) => b.id === Number(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Kniga ne naidena' });
  books[idx] = { ...books[idx], ...(req.body || {}) };
  invalidateCache();
  res.json(books[idx]);
});

app.delete('/api/books/:id', authMiddleware, adminOnly, (req, res) => {
  const idx = books.findIndex((b) => b.id === Number(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Kniga ne naidena' });
  const removed = books.splice(idx, 1)[0];
  invalidateCache();
  res.json({ message: 'Kniga udalena', book: removed });
});

app.post('/api/books/:id/reviews', authMiddleware, (req, res) => {
  const book = books.find((b) => b.id === Number(req.params.id));
  if (!book) return res.status(404).json({ error: 'Kniga ne naidena' });
  const { text, rating = 5 } = req.body || {};
  if (!text) return res.status(400).json({ error: 'Tekst otzyva obyazatelen' });
  const review = { user: req.user.email, text, rating: Number(rating), date: new Date().toISOString() };
  book.reviews.push(review);
  invalidateCache();
  res.status(201).json(review);
});

app.get('/api-docs.json', (req, res) => {
  res.json({
    openapi: '3.0.0',
    info: { title: 'Lab 16 Library API', version: '1.0.0' },
    paths: {
      '/auth/register': { post: { summary: 'Register user' } },
      '/auth/login': { post: { summary: 'Login and get JWT' } },
      '/api/books': { get: { summary: 'List books' }, post: { summary: 'Create book (admin)' } },
      '/api/books/{id}': { get: { summary: 'Get book' }, put: { summary: 'Update book' }, delete: { summary: 'Delete book (admin)' } }
    }
  });
});

app.get('/api-docs', (req, res) => {
  res.send('<h1>Swagger API Docs - Lab 16</h1><p>OpenAPI JSON: <a href="/api-docs.json">/api-docs.json</a></p>');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Express Expert API (100 knig, JWT, Cache) zapushen na http://localhost:${PORT}`);
});
