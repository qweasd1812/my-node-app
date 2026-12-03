const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');

const app = new Koa();
const router = new Router();

let students = [
  { id: 1, name: 'Vdovichenko Egor', group: '477', course: 3 },
  { id: 2, name: 'Petrov Petr', group: '477', course: 3 },
  { id: 3, name: 'Smirnova Anna', group: '478', course: 2 }
];
let nextId = 4;

router.get('/students', (ctx) => {
  const { group } = ctx.query;
  if (group) {
    ctx.body = students.filter((s) => s.group === group);
    return;
  }
  ctx.body = students;
});

router.get('/students/:id', (ctx) => {
  const id = Number(ctx.params.id);
  const student = students.find((s) => s.id === id);
  if (!student) {
    ctx.status = 404;
    ctx.body = { error: 'Student ne naiden' };
    return;
  }
  ctx.body = student;
});

router.post('/students', (ctx) => {
  const { name, group, course } = ctx.request.body || {};
  if (!name || !group || course === undefined) {
    ctx.status = 400;
    ctx.body = { error: 'Obyazatelnye polya: name, group, course' };
    return;
  }
  const groupNum = parseInt(String(group).replace(/\D/g, ''), 10) || 0;
  const student = {
    id: nextId++,
    name,
    group: String(group),
    course: Number(course),
    groupCodeSum: groupNum % 10
  };
  students.push(student);
  ctx.status = 201;
  ctx.body = student;
});

router.put('/students/:id', (ctx) => {
  const id = Number(ctx.params.id);
  const idx = students.findIndex((s) => s.id === id);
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
  const id = Number(ctx.params.id);
  const idx = students.findIndex((s) => s.id === id);
  if (idx === -1) {
    ctx.status = 404;
    ctx.body = { error: 'Student ne naiden' };
    return;
  }
  const deleted = students.splice(idx, 1)[0];
  ctx.body = { message: 'Student udalen', student: deleted };
});

app.use(bodyParser());
app.use(router.routes());
app.use(router.allowedMethods());

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Koa Students API zapushen na http://localhost:${PORT}`);
});
