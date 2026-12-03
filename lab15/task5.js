const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');

const app = new Koa();
const router = new Router();

const firstNames = ['Aleksandr', 'Anna', 'Egor', 'Mariya', 'Dmitrii', 'Elena', 'Ivan', 'Olga', 'Sergei', 'Darya'];
const lastNames = ['Ivanov', 'Petrov', 'Sidorov', 'Smirnov', 'Kuznecov', 'Popov', 'Volkov', 'Sokolov', 'Novikov', 'Morozov'];
const groups = ['477', '478', '479', '480'];

const students = Array.from({ length: 50 }, (_, idx) => {
  const fn = firstNames[idx % firstNames.length];
  const ln = lastNames[Math.floor(idx / 5) % lastNames.length];
  return {
    id: idx + 1,
    name: `${ln} ${fn}`,
    group: groups[idx % groups.length],
    course: (idx % 4) + 1
  };
});
let nextId = 51;

router.get('/students', (ctx) => {
  let result = [...students];
  const { search, group, sort, limit = 10, offset = 0 } = ctx.query;

  if (group) {
    result = result.filter((s) => s.group === group);
  }
  if (search) {
    const q = String(search).toLowerCase();
    result = result.filter((s) => s.name.toLowerCase().includes(q));
  }
  if (sort) {
    const desc = String(sort).startsWith('-');
    const field = desc ? String(sort).slice(1) : String(sort);
    result.sort((a, b) => {
      if (a[field] < b[field]) return desc ? 1 : -1;
      if (a[field] > b[field]) return desc ? -1 : 1;
      return 0;
    });
  }

  const total = result.length;
  const lim = Math.max(1, parseInt(limit, 10) || 10);
  const off = Math.max(0, parseInt(offset, 10) || 0);
  const items = result.slice(off, off + lim);

  ctx.body = { total, limit: lim, offset: off, items };
});

router.get('/students/:id', (ctx) => {
  const student = students.find((s) => s.id === Number(ctx.params.id));
  if (!student) {
    ctx.status = 404;
    ctx.body = { error: 'Student ne naiden' };
    return;
  }
  ctx.body = student;
});

router.post('/students', (ctx) => {
  const { name, group, course } = ctx.request.body || {};
  if (!name || !group || !course) {
    ctx.status = 400;
    ctx.body = { error: 'Neobhodimy polya name, group, course' };
    return;
  }
  const item = { id: nextId++, name, group: String(group), course: Number(course) };
  students.push(item);
  ctx.status = 201;
  ctx.body = item;
});

router.put('/students/:id', (ctx) => {
  const idx = students.findIndex((s) => s.id === Number(ctx.params.id));
  if (idx === -1) {
    ctx.status = 404;
    ctx.body = { error: 'Student ne naiden' };
    return;
  }
  const { name, group, course } = ctx.request.body || {};
  students[idx] = {
    ...students[idx],
    name: name || students[idx].name,
    group: group ? String(group) : students[idx].group,
    course: course !== undefined ? Number(course) : students[idx].course
  };
  ctx.body = students[idx];
});

router.delete('/students/:id', (ctx) => {
  const idx = students.findIndex((s) => s.id === Number(ctx.params.id));
  if (idx === -1) {
    ctx.status = 404;
    ctx.body = { error: 'Student ne naiden' };
    return;
  }
  const removed = students.splice(idx, 1)[0];
  ctx.body = { message: 'Student udalen', student: removed };
});

app.use(bodyParser());
app.use(router.routes());
app.use(router.allowedMethods());

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Koa Expert API (50 studentov) zapushen na http://localhost:${PORT}`);
});
