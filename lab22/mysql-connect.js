const { dbConfig, createConnectionSafe, createPoolSafe } = require('./config/db');

async function main() {
  if (process.argv.includes('--bad-password')) {
    try {
      await createConnectionSafe({ password: 'wrong_password' });
    } catch (err) {
      console.error(`[${err.code}] Oshibka podklyucheniya: ${err.message}`);
      process.exit(1);
    }
  }

  console.log('=== Odinochnoe soedinenie ===');
  const { conn } = await createConnectionSafe();
  const [rows] = await conn.query('SELECT VERSION()');
  console.log('[OK] Podklyuchenie ustanovleno');
  console.log(`Versiya MySQL: ${rows[0]['VERSION()']}`);
  console.log(`Tekushchaya BD: ${dbConfig.database}`);
  console.log(`Polzovatel: ${dbConfig.user}@${dbConfig.host}`);
  await conn.end();
  console.log('[CLOSED] Soedinenie zakryto');

  console.log('\n=== Pul soedinenii ===');
  const { pool } = await createPoolSafe();
  const [poolRows] = await pool.query('SELECT VERSION()');
  console.log(`[OK] Pul sozdan (limit: ${dbConfig.connectionLimit})`);
  console.log(`Versiya MySQL: ${poolRows[0]['VERSION()']}`);
  console.log(`Tekushchaya BD: ${dbConfig.database}`);
  console.log(`Soedinenii v pule: ${dbConfig.connectionLimit}`);
  console.log('[OK] Pul gotov k rabote');
  await pool.end();
}

main();
