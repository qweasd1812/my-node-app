const { createPoolSafe } = require('./config/db');

async function main() {
  const { pool } = await createPoolSafe();

  console.log('=== Sozdanie tablicy ===');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS students (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(100) NOT NULL,
      group_name VARCHAR(20) NOT NULL,
      course INT NOT NULL,
      grade DECIMAL(3,2),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  console.log('[OK] Tablica students sozdana');

  console.log('\n=== INSERT ===');
  const [res1] = await pool.execute(
    'INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)',
    ['Vdovichenko Egor', '477', 3, 4.5]
  );
  console.log(`[OK] Vstavlen student: id=${res1.insertId}, affectedRows=${res1.affectedRows}`);

  const [res2] = await pool.query(
    'INSERT INTO students (name, group_name, course, grade) VALUES ?',
    [[
      ['Mariya Ivanova', '477', 3, 3.8],
      ['Petr Petrov', '477', 3, 4.2],
      ['Anna Smirnova', '478', 2, 4.9]
    ]]
  );
  console.log(`[OK] Vstavleno studentov: affectedRows=${res2.affectedRows}`);

  console.log('\n=== SELECT ===');
  const [allRows] = await pool.query('SELECT * FROM students');
  console.log('Vse studenty:');
  allRows.forEach((s) => console.log(`  id=${s.id}, name=${s.name}, group=${s.group_name}, grade=${s.grade}`));

  const [filtered] = await pool.execute(
    'SELECT * FROM students WHERE group_name = ? ORDER BY grade DESC LIMIT 10 OFFSET 0',
    ['477']
  );
  console.log('\nStudenty gruppy 477 (sortirovka po grade DESC):');
  filtered.forEach((s) => console.log(`  id=${s.id}, name=${s.name}, grade=${s.grade}`));

  console.log('\n=== UPDATE ===');
  const [upd1] = await pool.execute('UPDATE students SET grade = ? WHERE id = ?', [4.8, res1.insertId]);
  console.log(`[OK] Obnovlen student id=${res1.insertId}: affectedRows=${upd1.affectedRows}, changedRows=${upd1.changedRows}`);
  const [upd2] = await pool.execute('UPDATE students SET grade = ? WHERE id = ?', [4.8, res1.insertId]);
  console.log(`[OK] Povtornoe obnovlenie tem zhe znacheniem: affectedRows=${upd2.affectedRows}, changedRows=${upd2.changedRows}`);

  console.log('\n=== DELETE ===');
  const [del1] = await pool.execute('DELETE FROM students WHERE id = ?', [res1.insertId]);
  console.log(`[OK] Udalen student id=${res1.insertId}: affectedRows=${del1.affectedRows}`);

  console.log('\n=== Zashita ot SQL-inekcii ===');
  const malicious = "'; DROP TABLE students; --";
  await pool.execute('SELECT * FROM students WHERE group_name = ?', [malicious]);
  console.log(`Popytka inekcii: "${malicious}"`);
  console.log('[OK] Parametrizovannyi zapros bezopasen (pleisholder ?)');
  console.log('[WARN] Konkatenaciya strok privela by k udaleniyu tablicy');

  await pool.end();
}

main();
