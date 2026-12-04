const { createMongoClientSafe } = require('./config/mongo');

async function main() {
  const { client } = await createMongoClientSafe();
  const db = client.db('group_477');
  const col = db.collection('students');
  await col.createIndex({ group_name: 1 });

  console.log('=== Kollekciya students (gruppa 477) ===\n');
  console.log('--- INSERT ---');
  const r1 = await col.insertOne({ name: 'Vdovichenko Egor', group_name: '477', course: 3, grade: 4.8, created_at: new Date() });
  console.log(`[OK] Vstavlen: insertedId=${r1.insertedId}`);

  const r2 = await col.insertMany([
    { name: 'Mariya Petrova', group_name: '477', course: 3, grade: 3.8, created_at: new Date() },
    { name: 'Petr Sidorov', group_name: '477', course: 3, grade: 4.2, created_at: new Date() },
    { name: 'Anna Smirnova', group_name: '478', course: 2, grade: 2.5, created_at: new Date() }
  ]);
  console.log(`[OK] Vstavleno ${r2.insertedCount} dokumenta: insertedIds=${JSON.stringify(r2.insertedIds)}`);

  console.log('\n--- SELECT ---');
  const all = await col.find({}).toArray();
  console.log(`Vse dokumenty (${all.length}):`);
  all.forEach((d) => console.log(`  _id=${d._id}, name=${d.name}, group=${d.group_name}, grade=${d.grade}`));

  const filtered = await col.find({ group_name: '477' }).sort({ grade: -1 }).limit(2).skip(0).toArray();
  console.log('\nS filtrom (group=477), sortirovka grade DESC, limit=2:');
  filtered.forEach((d) => console.log(`  name=${d.name}, grade=${d.grade}`));

  const projected = await col.find({}, { projection: { name: 1, grade: 1, _id: 0 } }).toArray();
  console.log('\nS proekciei (tolko name, grade):');
  projected.forEach((d) => console.log(`  ${JSON.stringify(d)}`));

  console.log('\n--- UPDATE ---');
  const u1 = await col.updateOne({ name: 'Vdovichenko Egor' }, { $set: { grade: 5.0 } });
  console.log(`[OK] updateOne: matchedCount=${u1.matchedCount}, modifiedCount=${u1.modifiedCount}`);
  const u2 = await col.updateMany({ group_name: '477' }, { $inc: { course: 1 } });
  console.log(`[OK] updateMany ($inc course+1): matchedCount=${u2.matchedCount}, modifiedCount=${u2.modifiedCount}`);

  console.log('\n--- DELETE ---');
  const d1 = await col.deleteOne({ name: 'Petr Sidorov' });
  console.log(`[OK] deleteOne: deletedCount=${d1.deletedCount}`);
  const d2 = await col.deleteMany({ grade: { $lt: 3 } });
  console.log(`[OK] deleteMany (grade < 3): deletedCount=${d2.deletedCount}`);

  await client.close();
}

main();
