const UserService = require('../services/userService');

module.exports = {
  async list(ctx) {
    const res = await UserService.listUsers(ctx.db, ctx.validatedQuery || ctx.query);
    ctx.body = res;
  },

  async getById(ctx) {
    const user = await UserService.getUser(ctx.db, ctx.params.id);
    ctx.body = { data: user };
  },

  async create(ctx) {
    const created = await UserService.createUser(ctx.db, ctx.request.body, ctx.wsNotify);
    ctx.status = 201;
    ctx.body = { data: created };
  },

  async update(ctx) {
    const updated = await UserService.updateUser(ctx.db, ctx.params.id, ctx.request.body);
    ctx.body = { data: updated };
  },

  async remove(ctx) {
    ctx.body = await UserService.deleteUser(ctx.db, ctx.params.id);
  },

  async stats(ctx) {
    ctx.body = await UserService.getStats(ctx.db);
  },

  async search(ctx) {
    const q = ctx.query.q || '';
    const res = await UserService.listUsers(ctx.db, { search: q, limit: 50 });
    ctx.body = { found: res.data.length, data: res.data };
  },

  async exportCsv(ctx) {
    const res = await UserService.listUsers(ctx.db, { limit: 100 });
    const rows = ['id,name,email,group_name,course,age']
      .concat(res.data.map((u) => `${u._id},"${u.name}","${u.email}","${u.group_name}",${u.course || ''},${u.age || ''}`));
    ctx.set('Content-Type', 'text/csv; charset=utf-8');
    ctx.body = rows.join('\n');
  },

  async adminList(ctx) {
    const res = await UserService.listUsers(ctx.db, { limit: 100 });
    ctx.body = res;
  }
};
