const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');

const app = new Koa();
const router = new Router();

let users = [
  { id: 1, name: 'Vdovichenko Egor', group: '477' },
  { id: 2, name: 'Ivanov Ivan', group: '477' }
];
let nextId = 3;

router.get('/api/users', (ctx) => {
  ctx.body = users;
});

router.post('/api/users', (ctx) => {
  const { name, group } = ctx.request.body || {};
  if (!name || !group) {
    ctx.status = 400;
    ctx.body = { error: 'Polya name i group obyazatelny' };
    return;
  }
  const newUser = { id: nextId++, name, group };
  users.push(newUser);
  ctx.status = 201;
  ctx.body = newUser;
});

router.put('/api/users/:id', (ctx) => {
  const id = Number(ctx.params.id);
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) {
    ctx.status = 404;
    ctx.body = { error: 'Polzovatel ne naiden' };
    return;
  }
  const { name, group } = ctx.request.body || {};
  if (!name && !group) {
    ctx.status = 400;
    ctx.body = { error: 'Net dannyh dlya obnovleniya' };
    return;
  }
  users[idx] = {
    ...users[idx],
    name: name || users[idx].name,
    group: group || users[idx].group
  };
  ctx.body = users[idx];
});

router.delete('/api/users/:id', (ctx) => {
  const id = Number(ctx.params.id);
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) {
    ctx.status = 404;
    ctx.body = { error: 'Polzovatel ne naiden' };
    return;
  }
  const removed = users.splice(idx, 1)[0];
  ctx.body = { message: 'Polzovatel udalen', user: removed };
});

app.use(bodyParser());
app.use(router.routes());
app.use(router.allowedMethods());

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Koa REST API (users) zapushen na http://localhost:${PORT}`);
});
