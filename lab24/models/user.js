const { ObjectId } = require('../db');

class User {
  static async findAll(db, options = {}) {
    const { group_name, course, age_min, age_max, sort, search, page = 1, limit = 10 } = options;
    let list = await db.collection('users').find({ deleted_at: null }).toArray();

    if (group_name) list = list.filter((u) => u.group_name === group_name);
    if (course !== undefined) list = list.filter((u) => u.course === Number(course));
    if (age_min !== undefined) list = list.filter((u) => u.age >= Number(age_min));
    if (age_max !== undefined) list = list.filter((u) => u.age <= Number(age_max));
    if (search) {
      const q = String(search).toLowerCase();
      list = list.filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
    }

    if (sort) {
      const desc = String(sort).startsWith('-');
      const field = desc ? String(sort).slice(1) : String(sort);
      list.sort((a, b) => {
        if (a[field] < b[field]) return desc ? 1 : -1;
        if (a[field] > b[field]) return desc ? -1 : 1;
        return 0;
      });
    }

    const total = list.length;
    const lim = Math.min(100, Math.max(1, Number(limit) || 10));
    const pg = Math.max(1, Number(page) || 1);
    const items = list.slice((pg - 1) * lim, pg * lim).map(({ passwordHash, ...rest }) => rest);

    return {
      data: items,
      pagination: { total, page: pg, limit: lim, pages: Math.max(1, Math.ceil(total / lim)) }
    };
  }

  static async findById(db, id) {
    let oid;
    try {
      oid = new ObjectId(id);
    } catch {
      return null;
    }
    const user = await db.collection('users').findOne({ _id: oid, deleted_at: null });
    if (!user) return null;
    const { passwordHash, ...safe } = user;
    return safe;
  }

  static async findByEmail(db, email) {
    return db.collection('users').findOne({ email, deleted_at: null });
  }

  static async create(db, data) {
    const doc = {
      ...data,
      role: data.role || 'user',
      deleted_at: null,
      created_at: new Date().toISOString()
    };
    const res = await db.collection('users').insertOne(doc);
    const { passwordHash, ...safe } = doc;
    return { _id: res.insertedId, ...safe };
  }

  static async update(db, id, data) {
    let oid;
    try {
      oid = new ObjectId(id);
    } catch {
      return null;
    }
    const res = await db.collection('users').updateOne({ _id: oid, deleted_at: null }, { $set: data });
    if (res.matchedCount === 0) return null;
    return this.findById(db, id);
  }

  static async softDelete(db, id) {
    let oid;
    try {
      oid = new ObjectId(id);
    } catch {
      return false;
    }
    const res = await db.collection('users').updateOne({ _id: oid, deleted_at: null }, { $set: { deleted_at: new Date().toISOString() } });
    return res.matchedCount > 0;
  }
}

module.exports = User;
