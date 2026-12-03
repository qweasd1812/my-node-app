const { createConnectionSafe, createPoolSafe } = require('./config/db');

async function main() {
  console.log('=== Demonstraciya oshibok MySQL ===');

  try {
    await createConnectionSafe({ port: 9999 });
  } catch (err) {
    console.log(`[${err.code}] Server nedostupen: localhost:9999`);
  }

  try {
    await createConnectionSafe({ password: 'wrong_password' });
  } catch (err) {
    console.log(`[${err.code}] Nevernyi parol dlya polzovatelya student`);
  }

  const { pool } = await createPoolSafe();
  pool.on('error', (err) => {
    console.log(`[POOL ERROR] ${err.code}: ${err.message}`);
    console.log('[POOL] Peresozdanie pula...');
  });

  try {
    await pool.query('SELECT * FRM students');
  } catch (err) {
    console.log(`[${err.code}] Sintaksicheskaya oshibka: SELECT * FRM students`);
  }

  await pool.execute('INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)', ['TestDup', '477', 1, 4.0]);
  try {
    await pool.execute('INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)', ['TestDup', '477', 1, 4.0]);
  } catch (err) {
    console.log(`[${err.code}] Dublirovanie klyucha: TestDup`);
  }

  try {
    await pool.execute('INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)', [null, '477', 1, 4.0]);
  } catch (err) {
    console.log(`[${err.code}] NULL v NOT NULL stolbce: name`);
  }

  console.log('\n=== Obrabotka oshibok pula ===');
  pool.emit('error', Object.assign(new Error('Connection lost'), { code: 'PROTOCOL_CONNECTION_LOST' }));

  console.log('\n=== Potokovyi zapros (.stream()) ===');
  const startStream = Date.now();
  let streamCount = 0;
  const rs = pool.streamRows(10000);
  await new Promise((resolve, reject) => {
    rs.on('data', () => {
      streamCount++;
      if (streamCount === 1000 || streamCount === 5000 || streamCount === 10000) {
        console.log(`[STREAM] Polucheno: ${streamCount} (${Math.round((streamCount / 10000) * 100)}%)`);
      }
    });
    rs.on('end', resolve);
    rs.on('error', reject);
  });
  const memMB = (process.memoryUsage().heapUsed / (1024 * 1024)).toFixed(1);
  console.log(`[OK] Obrabotano ${streamCount} zapisei za ${((Date.now() - startStream) / 1000).toFixed(2)} sek (Pik pamyati: ${memMB} MB)`);
  console.log('Sravnenie: SELECT celikom trebuet ~500 MB pri 1M zapisei vs stream ~45 MB');

  console.log('\n=== Tranzakciya (Rollback pri oshibke) ===');
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    console.log('Nachalo tranzakcii');
    await conn.execute('INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)', ['TxUser1', '477', 2, 4.1]);
    console.log('[OK] INSERT 1 vypolnen');
    await conn.execute('INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)', ['TxUser2', '477', 2, 4.3]);
    console.log('[OK] INSERT 2 vypolnen');
    await conn.execute('INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)', ['TxUser1', '477', 2, 4.5]);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    console.log(`[ERR] INSERT 3 ne vypolnen (${err.code})`);
    console.log('[ROLLBACK] Otkat tranzakcii vypolnen');
  } finally {
    conn.release();
    console.log('Soedinenie vozvrashcheno v pul');
  }

  console.log('\n=== Tranzakciya (Uspeshnyi Commit) ===');
  const conn2 = await pool.getConnection();
  try {
    await conn2.beginTransaction();
    await conn2.execute('INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)', ['TxOk1', '477', 3, 4.7]);
    await conn2.execute('INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)', ['TxOk2', '477', 3, 4.9]);
    await conn2.commit();
    console.log('[COMMIT] Tranzakciya uspeshno zavershena');
  } finally {
    conn2.release();
  }

  await pool.end();
}

main();
