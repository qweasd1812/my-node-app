const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'bench-data');
if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true });
}

const count = 40;

function runSync() {
  const start = performance.now();
  for (let i = 0; i < count; i++) {
    const fp = path.join(dir, `sync_${i}.txt`);
    fs.writeFileSync(fp, `Data ${i}`, 'utf8');
    fs.readFileSync(fp, 'utf8');
    fs.unlinkSync(fp);
  }
  return performance.now() - start;
}

function runCallbacks() {
  return new Promise((resolve) => {
    const start = performance.now();
    let done = 0;
    for (let i = 0; i < count; i++) {
      const fp = path.join(dir, `cb_${i}.txt`);
      fs.writeFile(fp, `Data ${i}`, 'utf8', () => {
        fs.readFile(fp, 'utf8', () => {
          fs.unlink(fp, () => {
            done++;
            if (done === count) {
              resolve(performance.now() - start);
            }
          });
        });
      });
    }
  });
}

async function runPromises() {
  const start = performance.now();
  const tasks = [];
  for (let i = 0; i < count; i++) {
    const fp = path.join(dir, `pr_${i}.txt`);
    tasks.push(
      fs.promises
        .writeFile(fp, `Data ${i}`, 'utf8')
        .then(() => fs.promises.readFile(fp, 'utf8'))
        .then(() => fs.promises.unlink(fp))
    );
  }
  await Promise.all(tasks);
  return performance.now() - start;
}

async function main() {
  console.log(`=== SRAVNENIE PROIZVODITELNOSTI (${count} operacii) ===`);
  const tSync = runSync();
  const tCb = await runCallbacks();
  const tPr = await runPromises();
  console.log(`1. Sinhronno (fs.*Sync):  ${tSync.toFixed(2)} ms`);
  console.log(`2. Kolbeki (fs.*):       ${tCb.toFixed(2)} ms`);
  console.log(`3. Promisy (fs.promises): ${tPr.toFixed(2)} ms`);
}

main();
