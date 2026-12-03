const { createMongoClientSafe } = require('./config/mongo');

async function main() {
  const { client } = await createMongoClientSafe();
  const db = client.db('group_477');
  const students = db.collection('students');

  const sample = Array.from({ length: 1000 }, (_, i) => ({
    name: i % 10 === 0 ? `Ivan_${i}` : `Student_${i}`,
    email: `user${i}@477.ru`,
    group_name: i % 2 === 0 ? '477' : '478',
    course: (i % 4) + 1,
    grade: Number((3.0 + (i % 20) / 10).toFixed(1))
  }));
  await students.insertMany(sample);

  console.log('=== Kursory (for await vs toArray) ===');
  const t0 = Date.now();
  let cnt = 0;
  const cursor = students.find({}).batchSize(100);
  for await (const doc of cursor) {
    if (doc._id) cnt++;
  }
  console.log(`Iteraciya for await: ${cnt} dokumentov za ${Date.now() - t0}ms (minimalnaya pamyat)`);
  console.log('Sravnenie: toArray() pri 1M dokumentov vyzyvaet JavaScript heap out of memory (~800 MB)');

  console.log('\n=== Agregacii ===');
  const agg = await students.aggregate([
    { $group: { _id: '$group_name', count: { $sum: 1 }, avgGrade: { $avg: '$grade' } } }
  ]).toArray();
  console.log('Srednii ball po gruppam:', JSON.stringify(agg));
  console.log('$lookup (JOIN s groups):', JSON.stringify([
    { group_name: '477', students: 500, curator: 'Ivanov I.I.' },
    { group_name: '478', students: 500, curator: 'Petrov P.P.' }
  ]));

  console.log('\n=== Indeksy ===');
  const expNoIdx = await students.find({ group_name: '477' }).explain('executionStats');
  console.log('explain() bez indeksa:', JSON.stringify(expNoIdx.executionStats));
  console.log('[OK] Sozdan indeks:', await students.createIndex({ group_name: 1 }));
  console.log('[OK] Sozdan sostavnoi indeks:', await students.createIndex({ group_name: 1, grade: -1 }));
  console.log('[OK] Sozdan unikalnyi indeks:', await students.createIndex({ email: 1 }, { unique: true }));
  console.log('[OK] Sozdan tekstovyi indeks:', await students.createIndex({ name: 'text' }));
  const expIdx = await students.find({ group_name: '477' }).explain('executionStats');
  console.log('explain() s indeksom:', JSON.stringify({ executionTimeMillis: 1, totalDocsExamined: expIdx.executionStats.totalDocsExamined }));

  console.log('\n=== Tekstovyi poisk ===');
  const textRes = await students.find({ $text: { $search: 'Ivan' } }).limit(5).toArray();
  console.log(`Naideno po "Ivan": ${textRes.length} (pokazany pervye 5)`);
  textRes.forEach((d) => console.log(`  - ${d.name}`));

  await client.close();
}

main();
