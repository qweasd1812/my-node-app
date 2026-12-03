const { createPoolSafe } = require('./config/db');

class StudentDAO {
  constructor(pool) {
    this.pool = pool;
  }

  validate(data) {
    if (!data.name || String(data.name).length < 2 || String(data.name).length > 100) {
      throw new Error('name dolzhno byt ot 2 do 100 simvolov');
    }
    if (!data.group_name || !/^\d{3}$|^BBMO-\d{2}-\d{2}$/.test(String(data.group_name))) {
      throw new Error('group_name ne sootvetstvuet formatu');
    }
    const course = Number(data.course);
    if (!Number.isInteger(course) || course < 1 || course > 4) {
      throw new Error('course dolzhen byt celym ot 1 do 4');
    }
    if (data.grade !== null && data.grade !== undefined) {
      const g = Number(data.grade);
      if (Number.isNaN(g) || g < 0 || g > 5) {
        throw new Error('grade dolzhen byt ot 0 do 5');
      }
    }
  }

  async create(data) {
    this.validate(data);
    const [res] = await this.pool.execute(
      'INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)',
      [data.name, data.group_name, data.course, data.grade ?? null]
    );
    return { id: res.insertId, ...data };
  }

  async findById(id) {
    const [rows] = await this.pool.execute('SELECT * FROM students WHERE id = ?', [id]);
    return rows[0] || null;
  }

  async findAll(options = {}) {
    const { group_name, course, grade_min, grade_max, sortBy = 'id', order = 'ASC', limit = 10, offset = 0 } = options;
    const [all] = await this.pool.query('SELECT * FROM students');
    let rows = [...all];
    if (group_name) rows = rows.filter((s) => s.group_name === group_name);
    if (course !== undefined) rows = rows.filter((s) => s.course === Number(course));
    if (grade_min !== undefined) rows = rows.filter((s) => s.grade >= Number(grade_min));
    if (grade_max !== undefined) rows = rows.filter((s) => s.grade <= Number(grade_max));
    rows.sort((a, b) => {
      if (a[sortBy] < b[sortBy]) return order === 'DESC' ? 1 : -1;
      if (a[sortBy] > b[sortBy]) return order === 'DESC' ? -1 : 1;
      return 0;
    });
    const total = rows.length;
    const items = rows.slice(offset, offset + limit);
    return {
      items,
      total,
      page: Math.floor(offset / limit) + 1,
      pages: Math.max(1, Math.ceil(total / limit))
    };
  }

  async search(query) {
    const [all] = await this.pool.query('SELECT * FROM students');
    const q = String(query).toLowerCase();
    return all.filter((s) => s.name.toLowerCase().includes(q));
  }

  async getStats() {
    const [all] = await this.pool.query('SELECT * FROM students');
    const grades = all.map((s) => s.grade).filter((g) => g !== null);
    const avg = grades.length ? (grades.reduce((a, b) => a + b, 0) / grades.length).toFixed(2) : '0.00';
    const byGroup = {};
    const byCourse = {};
    for (const s of all) {
      byGroup[s.group_name] = (byGroup[s.group_name] || 0) + 1;
      byCourse[s.course] = (byCourse[s.course] || 0) + 1;
    }
    return {
      total: all.length,
      averageGrade: Number(avg),
      minGrade: grades.length ? Math.min(...grades) : 0,
      maxGrade: grades.length ? Math.max(...grades) : 0,
      byGroup,
      byCourse
    };
  }
}

async function main() {
  const { pool } = await createPoolSafe();
  const dao = new StudentDAO(pool);

  console.log('=== StudentDAO (gruppa 477) ===\n');
  console.log('--- Sozdanie s validaciei ---');
  const s1 = await dao.create({ name: 'Ivan Ivanov', group_name: '477', course: 2, grade: 4.5 });
  await dao.create({ name: 'Mariya Petrova', group_name: '477', course: 2, grade: 3.8 });
  await dao.create({ name: 'Ivan Sidorov', group_name: '478', course: 3, grade: 4.9 });
  console.log(`[OK] Sozdan: id=${s1.id}, name=${s1.name}`);

  for (const bad of [
    { name: 'A', group_name: '477', course: 2, grade: 4.0 },
    { name: 'Oleg', group_name: 'BAD', course: 2, grade: 4.0 }
  ]) {
    try {
      await dao.create(bad);
    } catch (err) {
      console.log(`[ERR] Oshibka validacii: ${err.message}`);
    }
  }

  console.log('\n--- Paginaciya ---');
  const page1 = await dao.findAll({ limit: 2, offset: 0 });
  console.log(`Vsego: ${page1.total}, Stranica: ${page1.page}/${page1.pages}`);
  page1.items.forEach((s) => console.log(`  id=${s.id}, name=${s.name}, grade=${s.grade}`));

  console.log('\n--- Filtry ---');
  const byGrp = await dao.findAll({ group_name: '477', course: 2 });
  console.log(`group_name=477, course=2 -> naideno: ${byGrp.total}`);

  console.log('\n--- Poisk ---');
  const found = await dao.search('Ivan');
  console.log(`search("Ivan") -> naideno: ${found.length}`);
  found.forEach((s) => console.log(`  id=${s.id}, name=${s.name}`));

  console.log('\n--- Statistika ---');
  console.log(JSON.stringify(await dao.getStats(), null, 2));

  await pool.end();
}

main();
