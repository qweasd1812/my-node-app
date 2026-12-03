const path = require('path');
const FileManagerHybrid = require('./fileOperationsHybrid');

const fm = new FileManagerHybrid(path.join(__dirname, 'test-data-hybrid'));

async function run() {
  console.log('=== TESTIROVANIE GIBRIDNOGO MODULYA ===\n');

  const p = await fm.createFile('hybrid1.txt', 'Gibridnyi rezhim (Promise)');
  console.log(`1. Promise createFile: ${p}`);
  const text = await fm.readFile('hybrid1.txt');
  console.log(`2. Promise readFile: "${text}"`);
  await fm.deleteFile('hybrid1.txt');
  console.log('3. Promise deleteFile: udalen');

  await new Promise((resolve) => {
    fm.createFile('hybrid2.txt', 'Gibridnyi rezhim (Callback)', (err, fp) => {
      if (err) {
        console.error('Oshibka:', err.message);
        return resolve();
      }
      console.log(`4. Callback createFile: ${fp}`);
      fm.readFile('hybrid2.txt', (rErr, content) => {
        if (rErr) {
          console.error('Oshibka:', rErr.message);
          return resolve();
        }
        console.log(`5. Callback readFile: "${content}"`);
        fm.deleteFile('hybrid2.txt', () => {
          console.log('6. Callback deleteFile: udalen');
          resolve();
        });
      });
    });
  });

  try {
    await fm.readFile('nonexistent.txt');
  } catch (err) {
    console.log(`7. Obrabotka oshibki (poimana): ${err.code || err.message}`);
  }
}

run();
