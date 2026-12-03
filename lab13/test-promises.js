const path = require('path');
const FileManagerPromises = require('./fileOperationsPromises');

const fileManager = new FileManagerPromises(path.join(__dirname, 'test-data-promises'));

async function testFileOperations() {
  console.log('=== TESTIROVANIE PROMISOV ===\n');
  try {
    console.log('1. Sozdanie faila...');
    const filePath = await fileManager.createFile('test1.txt', 'Privet iz promisov!');
    console.log(`  Fail sozdan: ${filePath}`);

    console.log('\n2. Chtenie faila...');
    const content = await fileManager.readFile('test1.txt');
    console.log(`  Soderzhimoe: "${content}"`);

    console.log('\n3. Poluchenie statistiki...');
    const stats = await fileManager.getFileStats('test1.txt');
    console.log('  Statistika:');
    console.log(`     Razmer: ${stats.size} bait`);
    console.log(`     Sozdan: ${stats.created.toISOString()}`);
    console.log(`     Izmenen: ${stats.modified.toISOString()}`);

    console.log('\n4. Sozdanie neskolkih failov parallelno...');
    const files = [
      { filename: 'test2.txt', content: 'Vtoroi fail' },
      { filename: 'test3.txt', content: 'Tretii fail' },
      { filename: 'test4.txt', content: 'Chetvertyi fail' }
    ];
    const paths = await fileManager.createMultipleFiles(files);
    console.log(`  Sozdano failov: ${paths.length}`);
    paths.forEach((p) => console.log(`     - ${p}`));

    console.log('\n5. Spisok failov...');
    const fileList = await fileManager.listFiles();
    console.log(`  Naideno failov: ${fileList.length}`);
    fileList.forEach((f) => console.log(`     - ${f}`));

    console.log('\n6. Chtenie neskolkih failov parallelno...');
    const contents = await fileManager.readMultipleFiles(fileList);
    console.log('  Soderzhimoe failov:');
    Object.entries(contents).forEach(([filename, text]) => {
      console.log(`     - ${filename}: "${text}"`);
    });

    console.log('\n7. Ochistka...');
    for (const file of fileList) {
      await fileManager.deleteFile(file);
      console.log(`  ${file} udalen`);
    }

    console.log('\nVse operacii zaversheny!');
    console.log('Kod stal namnogo chishche i chitaemee!');
  } catch (error) {
    console.error('\nOshibka:', error.message);
  }
}

testFileOperations();
