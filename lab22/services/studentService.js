const { validateStudent } = require('../models/studentModel');

class StudentService {
  constructor(pool, metrics) {
    this.pool = pool;
    this.metrics = metrics;
  }

  async execSql(sql, params = []) {
    const start = performance.now();
    try {
      const res = await this.pool.execute(sql, params);
      const ms = (performance.now() - start).toFixed(2);
      this.metrics.queries++;
      this.metrics.totalMs += Number(ms);
      console.log(`[${new Date().toISOString().substring(0, 19)}] [477] ${sql.split('\n')[0]} (${ms}ms)`);
      return res;
    } catch (err) {
      this.metrics.errors++;
      throw err;
    }
  }

  async list(limit = 10, offset = 0) {
    const [rows] = await this.execSql('SELECT * FROM students');
    const total = rows.length;
    return {
      data: rows.slice(offset, offset + limit),
      pagination: { total, limit, offset, pages: Math.max(1, Math.ceil(total / limit)) }
    };
  }

  async batchCreate(items) {
    const conn = await this.pool.getConnection();
    try {
      await conn.beginTransaction();
      console.log(`[${new Date().toISOString().substring(0, 19)}] [477] BEGIN TRANSACTION`);
      for (const item of items) {
        validateStudent(item);
        await conn.execute(
          'INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)',
          [item.name, item.group_name, item.course || 1, item.grade ?? null]
        );
        this.metrics.queries++;
      }
      await conn.commit();
      console.log(`[${new Date().toISOString().substring(0, 19)}] [477] COMMIT`);
      return { created: items.length, transaction: 'committed' };
    } catch (err) {
      await conn.rollback();
      this.metrics.errors++;
      console.log(`[${new Date().toISOString().substring(0, 19)}] [477] ROLLBACK (${err.message})`);
      throw err;
    } finally {
      conn.release();
    }
  }

  async stats() {
    const [rows] = await this.execSql('SELECT * FROM students');
    const byGroup = {};
    let sum = 0;
    let cnt = 0;
    for (const s of rows) {
      byGroup[s.group_name] = (byGroup[s.group_name] || 0) + 1;
      if (s.grade !== null && s.grade !== undefined) {
        sum += Number(s.grade);
        cnt++;
      }
    }
    return { total: rows.length, averageGrade: cnt ? Number((sum / cnt).toFixed(2)) : 0, byGroup };
  }
}

module.exports = StudentService;
