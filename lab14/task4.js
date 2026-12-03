const fs = require('fs');
const fsp = require('fs').promises;
const path = require('path');

async function generateDataFile(filePath, variant, totalLines) {
  const stream = fs.createWriteStream(filePath, { encoding: 'utf8' });
  for (let i = 1; i <= totalLines; i++) {
    const num = Math.floor(Math.random() * 1000) + 1;
    const line = `${i}, ${num}, Variant ${variant}\n`;
    if (!stream.write(line)) {
      await new Promise((resolve) => stream.once('drain', resolve));
    }
  }
  await new Promise((resolve) => stream.end(resolve));
}

async function main() {
  const variant = 3;
  const totalLines = 100000;
  const dataPath = path.join(__dirname, `data_${variant}.txt`);
  const outPath = path.join(__dirname, `processed_${variant}.txt`);
  const startTime = Date.now();

  try {
    let exists = true;
    try {
      await fsp.access(dataPath);
    } catch {
      exists = false;
    }

    if (!exists) {
      console.log(`Generaciya faila data_${variant}.txt (${totalLines} strok)...`);
      await generateDataFile(dataPath, variant, totalLines);
    }

    const stat = await fsp.stat(dataPath);
    console.log(`Obrabotka faila: data_${variant}.txt`);
    console.log(`Razmer faila: ${(stat.size / (1024 * 1024)).toFixed(2)} MB\n`);

    let sum = 0;
    let count = 0;
    let max = -Infinity;
    let min = Infinity;
    let even = 0;
    let odd = 0;
    let leftover = '';
    let lastPercent = 0;

    const readStream = fs.createReadStream(dataPath, {
      encoding: 'utf8',
      highWaterMark: 64 * 1024
    });

    for await (const chunk of readStream) {
      const text = leftover + chunk;
      const lines = text.split('\n');
      leftover = lines.pop();

      for (const line of lines) {
        if (!line.trim()) {
          continue;
        }
        const parts = line.split(',');
        const val = parseInt(parts[1], 10);
        if (!Number.isNaN(val)) {
          sum += val;
          count++;
          if (val > max) max = val;
          if (val < min) min = val;
          if (val % 2 === 0) even++;
          else odd++;

          const pct = Math.floor((count / totalLines) * 10) * 10;
          if (pct >= lastPercent + 10 && pct <= 100) {
            lastPercent = pct;
            console.log(`Progress: ${pct}% (${count} strok obrabotano)`);
          }
        }
      }
    }

    if (leftover.trim()) {
      const parts = leftover.split(',');
      const val = parseInt(parts[1], 10);
      if (!Number.isNaN(val)) {
        sum += val;
        count++;
        if (val > max) max = val;
        if (val < min) min = val;
        if (val % 2 === 0) even++;
        else odd++;
      }
    }

    const avg = count > 0 ? (sum / count).toFixed(2) : '0.00';
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);

    const reportLines = [
      `Obrabotka faila data_${variant}.txt zavershena`,
      `Vsego strok: ${count}`,
      `Summa chisel: ${sum}`,
      `Srednee znachenie: ${avg}`,
      `Maksimalnoe chislo: ${max}`,
      `Minimalnoe chislo: ${min}`,
      `Chetnyh chisel: ${even}`,
      `Nechetnyh chisel: ${odd}`,
      `Vremya vypolneniya: ${elapsed} sek`
    ];

    await fsp.writeFile(outPath, reportLines.join('\n') + '\n', 'utf8');

    console.log('\nObrabotka zavershena!');
    console.log('Rezultaty:');
    reportLines.slice(1, -1).forEach((l) => console.log(`  - ${l}`));
    console.log(`\nRezultaty sohraneny v: processed_${variant}.txt`);
    console.log(`Vremya vypolneniya: ${elapsed} sek`);
  } catch (err) {
    console.error('Oshibka:', err.message);
  }
}

main();
