const fs = require('fs');
const path = require('path');
const { createPoolSafe, globalStore } = require('./config/db');

async function migrate(direction = 'up') {
  const { pool } = await createPoolSafe();
  const migDir = path.join(__dirname, 'migrations');
  const files = fs.readdirSync(migDir).filter((f) => f.endsWith('.sql')).sort();

  if (direction === 'up') {
    for (const f of files) {
      const sql = fs.readFileSync(path.join(migDir, f), 'utf8');
      await pool.query(sql);
      if (!globalStore.migrations.includes(f)) {
        globalStore.migrations.push(f);
      }
      console.log(`[MIGRATE UP] Primenena migraciya: ${f}`);
    }
    console.log(`[INFO] Migracii primeneny: ${files.length}`);
  } else {
    for (const f of [...files].reverse()) {
      globalStore.migrations = globalStore.migrations.filter((m) => m !== f);
      console.log(`[MIGRATE DOWN] Otkachena migraciya: ${f}`);
    }
  }
  await pool.end();
}

if (require.main === module) {
  migrate(process.argv[2] || 'up');
}

module.exports = { migrate };
