const bcrypt = require('bcryptjs');
const User = require('../models/user');

class UserService {
  static async listUsers(db, query) {
    return User.findAll(db, query);
  }

  static async getUser(db, id) {
    const user = await User.findById(db, id);
    if (!user) {
      const err = new Error('User not found');
      err.status = 404;
      throw err;
    }
    return user;
  }

  static async createUser(db, data, notify = () => {}) {
    console.log(`[SERVICE] Sozdanie polzovatelya: ${data.email}`);
    const existing = await User.findByEmail(db, data.email);
    if (existing) {
      console.log('[SERVICE] Email uzhe sushchestvuet');
      const err = new Error('Email already exists');
      err.status = 409;
      throw err;
    }
    const payload = { ...data };
    if (payload.password) {
      payload.passwordHash = await bcrypt.hash(payload.password, 10);
      delete payload.password;
    }
    const created = await User.create(db, payload);
    console.log(`[SERVICE] Email otpravlen: ${created.email}`);
    notify({ event: 'user:created', user: created });
    return created;
  }

  static async updateUser(db, id, data) {
    const updated = await User.update(db, id, data);
    if (!updated) {
      const err = new Error('User not found');
      err.status = 404;
      throw err;
    }
    return updated;
  }

  static async deleteUser(db, id) {
    const ok = await User.softDelete(db, id);
    if (!ok) {
      const err = new Error('User not found');
      err.status = 404;
      throw err;
    }
    return { deleted: true, id };
  }

  static async getStats(db) {
    const all = await db.collection('users').find({ deleted_at: null }).toArray();
    const byGroup = {};
    const byCourse = {};
    let ageSum = 0;
    let ageCount = 0;
    for (const u of all) {
      byGroup[u.group_name] = (byGroup[u.group_name] || 0) + 1;
      if (u.course) byCourse[u.course] = (byCourse[u.course] || 0) + 1;
      if (u.age) {
        ageSum += Number(u.age);
        ageCount++;
      }
    }
    return {
      total: all.length,
      averageAge: ageCount ? Number((ageSum / ageCount).toFixed(1)) : 0,
      byGroup,
      byCourse
    };
  }
}

module.exports = UserService;
