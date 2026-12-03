const path = require('path');
const FileManager = require('./fileOperations');

const fileManager = new FileManager(path.join(__dirname, 'test-data'));

console.log('=== TESTIROVANIE KOLBEKOV ===\n');
console.log('1. Sozdanie faila...');
fileManager.createFile('test1.txt', 'Privet, mir!', (err, filePath) => {
  if (err) {
    console.error('  Oshibka sozdaniya:', err.message);
    return;
  }
  console.log(`  Fail sozdan: ${filePath}`);

  console.log('\n2. Chtenie faila...');
  fileManager.readFile('test1.txt', (readErr, content) => {
    if (readErr) {
      console.error('  Oshibka chteniya:', readErr.message);
      return;
    }
    console.log(`  Soderzhimoe: "${content}"`);

    console.log('\n3. Poluchenie statistiki...');
    fileManager.getFileStats('test1.txt', (statErr, stats) => {
      if (statErr) {
        console.error('  Oshibka statistiki:', statErr.message);
        return;
      }
      console.log('  Statistika:');
      console.log(`     Razmer: ${stats.size} bait`);
      console.log(`     Sozdan: ${stats.created.toISOString()}`);
      console.log(`     Izmenen: ${stats.modified.toISOString()}`);

      console.log('\n4. Sozdanie vtorogo faila...');
      fileManager.createFile('test2.txt', 'Vtoroi fail dlya demonstracii', (err2, filePath2) => {
        if (err2) {
          console.error('  Oshibka sozdaniya vtorogo faila:', err2.message);
          return;
        }
        console.log(`  Vtoroi fail sozdan: ${filePath2}`);

        console.log('\n5. Spisok failov...');
        fileManager.listFiles((listErr, files) => {
          if (listErr) {
            console.error('  Oshibka polucheniya spiska:', listErr.message);
            return;
          }
          console.log('  Faily v direktorii:');
          files.forEach((file) => console.log(`     - ${file}`));

          console.log('\n6. Ochistka...');
          fileManager.deleteFile('test1.txt', (delErr1) => {
            if (delErr1) {
              console.error('  Oshibka udaleniya test1.txt:', delErr1.message);
              return;
            }
            console.log('  test1.txt udalen');

            fileManager.deleteFile('test2.txt', (delErr2) => {
              if (delErr2) {
                console.error('  Oshibka udaleniya test2.txt:', delErr2.message);
                return;
              }
              console.log('  test2.txt udalen');
              console.log('\nVse operacii zaversheny!');
              console.log('Obratite vnimanie na glubinu vlozhennosti kolbekov!');
            });
          });
        });
      });
    });
  });
});
