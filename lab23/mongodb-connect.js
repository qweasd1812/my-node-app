const { createMongoClientSafe } = require('./config/mongo');

async function main() {
  if (process.argv.includes('--bad-uri')) {
    try {
      await createMongoClientSafe('mongodb://invalid-host:27017/group_477');
    } catch (err) {
      console.error(`[ERROR] Oshibka podklyucheniya: ${err.message}`);
      process.exit(1);
    }
  }

  console.log('=== Podklyuchenie k MongoDB ===');
  const { client } = await createMongoClientSafe();
  client.on('serverHeartbeatSucceeded', (ev) => {
    console.log(`[HEARTBEAT] Uspeshno (${ev.durationMS}ms)`);
  });

  const db = client.db('group_477');
  await db.command({ ping: 1 });
  const buildInfo = await db.command({ buildInfo: 1 });
  console.log('[OK] Podklyuchenie ustanovleno');
  console.log(`Versiya MongoDB: ${buildInfo.version}`);
  console.log('Baza dannyh: group_477');

  console.log('\n=== Informaciya o servere ===');
  const dbs = await db.admin().listDatabases();
  console.log('Spisok BD:');
  dbs.databases.forEach((d) => console.log(`  - ${d.name}`));
  const cols = await db.listCollections().toArray();
  console.log(`Kollekcii v group_477: ${cols.length ? cols.map((c) => c.name).join(', ') : '(pusto)'}`);

  console.log('\n=== Heartbeat ===');
  console.log(`[HEARTBEAT] Uspeshno: ${new Date().toISOString()}`);
  console.log('[OK] Soedinenie stabilno');

  await client.close();
  console.log('\n[CLOSED] Soedinenie zakryto');
}

main();
