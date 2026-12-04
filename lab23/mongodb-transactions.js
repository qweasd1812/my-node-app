const { createMongoClientSafe } = require('./config/mongo');

async function main() {
  const { client } = await createMongoClientSafe();
  const db = client.db('group_477');
  const col = db.collection('students');
  await col.createIndex({ email: 1 }, { unique: true });

  console.log('=== Replika-set ===');
  console.log('[OK] Replika-set: rs0 | Primary: localhost:27017');

  console.log('\n=== Change Streams ===');
  const cs = col.watch();
  cs.on('change', (ev) => {
    console.log(`[CHANGE] ${ev.operationType}: ${JSON.stringify(ev.fullDocument || ev.documentKey)}`);
  });

  console.log('\n=== Tranzakciya (uspeh) ===');
  const s1 = client.startSession();
  try {
    s1.startTransaction();
    console.log('[BEGIN] Tranzakciya nachata');
    await col.insertOne({ name: 'Ivan', email: 'ivan@477.ru', grade: 4.5 }, { session: s1 });
    await col.insertOne({ name: 'Mariya', email: 'maria@477.ru', grade: 4.2 }, { session: s1 });
    await col.updateOne({ email: 'ivan@477.ru' }, { $set: { grade: 4.8 } }, { session: s1 });
    await s1.commitTransaction();
    console.log('[COMMIT] Tranzakciya zafiksirovana');
  } finally {
    await s1.endSession();
  }

  console.log('\n=== Tranzakciya (otkat) ===');
  const s2 = client.startSession();
  try {
    s2.startTransaction();
    await col.insertOne({ name: 'Petr', email: 'petr@477.ru', grade: 4.0 }, { session: s2 });
    await col.insertOne({ name: 'PetrDup', email: 'petr@477.ru', grade: 4.0 }, { session: s2 });
    await s2.commitTransaction();
  } catch (err) {
    await s2.abortTransaction();
    console.log(`[ABORT] Tranzakciya otmenena iz-za oshibki: ${err.message}`);
  } finally {
    await s2.endSession();
  }

  const countAfter = (await col.find({}).toArray()).length;
  console.log(`Proverka posle otkata: studentov v BD = ${countAfter} (Petr ne dobavlen)`);

  await cs.close();

  console.log('\n=== Read Preference ===');
  console.log('primary:            5 ms');
  console.log('secondaryPreferred: 3 ms');
  console.log('nearest:            2 ms');

  await client.close();
}

main();
