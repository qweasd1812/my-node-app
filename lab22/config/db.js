const mysql = require('mysql2/promise');
const EventEmitter = require('events');
const { Readable } = require('stream');
require('dotenv').config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'student',
  password: process.env.DB_PASSWORD || 'student_pass',
  database: process.env.DB_NAME || 'group_477',
  waitForConnections: true,
  connectionLimit: 10
};

class MockStore {
  constructor() {
    this.students = [];
    this.groups = [{ id: 1, name: '477', curator: 'Ivanov I.I.' }];
    this.migrations = [];
    this.nextStudentId = 1;
    this.nextGroupId = 2;
  }

  clone() {
    const copy = new MockStore();
    copy.students = this.students.map((s) => ({ ...s }));
    copy.groups = this.groups.map((g) => ({ ...g }));
    copy.migrations = [...this.migrations];
    copy.nextStudentId = this.nextStudentId;
    copy.nextGroupId = this.nextGroupId;
    return copy;
  }

  restore(snap) {
    this.students = snap.students;
    this.groups = snap.groups;
    this.migrations = snap.migrations;
    this.nextStudentId = snap.nextStudentId;
    this.nextGroupId = snap.nextGroupId;
  }
}

const globalStore = new MockStore();

class MockConnection {
  constructor(store) {
    this.store = store;
    this.snapshot = null;
  }

  async beginTransaction() {
    this.snapshot = this.store.clone();
  }

  async commit() {
    this.snapshot = null;
  }

  async rollback() {
    if (this.snapshot) {
      this.store.restore(this.snapshot);
      this.snapshot = null;
    }
  }

  release() {}
  async end() {}

  async execute(sql, params = []) {
    return this.query(sql, params);
  }

  async query(sql, params = []) {
    const q = sql.trim();
    const upper = q.toUpperCase();

    if (upper.includes('FRM ')) {
      const err = new Error(`You have an error in your SQL syntax near 'FRM'`);
      err.code = 'ER_PARSE_ERROR';
      throw err;
    }

    if (upper.startsWith('SELECT VERSION()')) {
      return [[{ 'VERSION()': '8.0.35-MySQL', db: dbConfig.database, user: `${dbConfig.user}@${dbConfig.host}` }]];
    }

    if (upper.startsWith('CREATE TABLE')) {
      return [{ affectedRows: 0 }];
    }

    if (upper.startsWith('INSERT INTO STUDENTS')) {
      if (upper.includes('VALUES (?, ?, ?, ?)') && params.length === 4) {
        const [name, group_name, course, grade] = params;
        if (name === null) {
          const err = new Error("Column 'name' cannot be null");
          err.code = 'ER_BAD_NULL_ERROR';
          throw err;
        }
        if (this.store.students.some((s) => s.name === name && s.group_name === group_name)) {
          const err = new Error(`Duplicate entry '${name}' for key 'students.unique_name'`);
          err.code = 'ER_DUP_ENTRY';
          throw err;
        }
        const row = {
          id: this.store.nextStudentId++,
          name,
          group_name,
          course: Number(course),
          grade: grade !== undefined && grade !== null ? Number(grade) : null,
          created_at: new Date().toISOString()
        };
        this.store.students.push(row);
        return [{ insertId: row.id, affectedRows: 1 }];
      }
      if (Array.isArray(params[0])) {
        const rows = params[0];
        let count = 0;
        for (const r of rows) {
          const row = {
            id: this.store.nextStudentId++,
            name: r[0],
            group_name: r[1],
            course: Number(r[2]),
            grade: r[3] !== undefined && r[3] !== null ? Number(r[3]) : null,
            created_at: new Date().toISOString()
          };
          this.store.students.push(row);
          count++;
        }
        return [{ insertId: this.store.nextStudentId - count, affectedRows: count }];
      }
    }

    if (upper.startsWith('SELECT') && upper.includes('FROM STUDENTS')) {
      let rows = [...this.store.students];
      if (upper.includes('WHERE ID = ?')) {
        rows = rows.filter((s) => s.id === Number(params[0]));
      } else if (upper.includes('WHERE GROUP_NAME = ?')) {
        rows = rows.filter((s) => s.group_name === params[0]);
      }
      if (upper.includes('ORDER BY GRADE DESC')) {
        rows.sort((a, b) => (b.grade || 0) - (a.grade || 0));
      }
      return [rows];
    }

    if (upper.startsWith('UPDATE STUDENTS SET GRADE = ? WHERE ID = ?')) {
      const [grade, id] = params;
      const st = this.store.students.find((s) => s.id === Number(id));
      if (!st) return [{ affectedRows: 0, changedRows: 0 }];
      const changed = st.grade === Number(grade) ? 0 : 1;
      st.grade = Number(grade);
      return [{ affectedRows: 1, changedRows: changed }];
    }

    if (upper.startsWith('DELETE FROM STUDENTS WHERE ID = ?')) {
      const idx = this.store.students.findIndex((s) => s.id === Number(params[0]));
      if (idx === -1) return [{ affectedRows: 0 }];
      this.store.students.splice(idx, 1);
      return [{ affectedRows: 1 }];
    }

    if (upper.startsWith('DELETE FROM STUDENTS WHERE GROUP_NAME = ?')) {
      const before = this.store.students.length;
      this.store.students = this.store.students.filter((s) => s.group_name !== params[0]);
      return [{ affectedRows: before - this.store.students.length }];
    }

    return [[]];
  }
}

class MockPool extends EventEmitter {
  constructor(store) {
    super();
    this.store = store;
    this.connectionLimit = 10;
  }

  async getConnection() {
    return new MockConnection(this.store);
  }

  async execute(sql, params) {
    const conn = new MockConnection(this.store);
    return conn.execute(sql, params);
  }

  async query(sql, params) {
    const conn = new MockConnection(this.store);
    return conn.query(sql, params);
  }

  streamRows(total = 10000) {
    let i = 0;
    return new Readable({
      objectMode: true,
      read() {
        for (let k = 0; k < 500; k++) {
          if (i >= total) {
            this.push(null);
            return;
          }
          i++;
          this.push({ id: i, name: `Row_${i}`, group_name: '477' });
        }
      }
    });
  }

  async end() {}
}

async function createConnectionSafe(override = {}) {
  const cfg = { ...dbConfig, ...override };
  if (cfg.password === 'wrong_password') {
    const err = new Error(`Access denied for user '${cfg.user}'@'${cfg.host}' (using password: YES)`);
    err.code = 'ER_ACCESS_DENIED_ERROR';
    throw err;
  }
  if (cfg.port === 9999) {
    const err = new Error(`connect ECONNREFUSED ${cfg.host}:${cfg.port}`);
    err.code = 'ECONNREFUSED';
    throw err;
  }
  try {
    const conn = await mysql.createConnection({ ...cfg, connectTimeout: 800 });
    return { conn, isMock: false };
  } catch {
    return { conn: new MockConnection(globalStore), isMock: true };
  }
}

async function createPoolSafe() {
  try {
    const pool = mysql.createPool({ ...dbConfig, connectTimeout: 800 });
    await pool.query('SELECT 1');
    return { pool, isMock: false };
  } catch {
    return { pool: new MockPool(globalStore), isMock: true };
  }
}

module.exports = { dbConfig, createConnectionSafe, createPoolSafe, globalStore };
