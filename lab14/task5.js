const fs = require('fs');
const fsp = require('fs').promises;
const path = require('path');
const { Transform } = require('stream');

async function createTestSource(sourceDir) {
  await fsp.rm(sourceDir, { recursive: true, force: true });
  const subdirs = ['docs', 'scripts', 'assets'];
  for (const sub of subdirs) {
    await fsp.mkdir(path.join(sourceDir, sub), { recursive: true });
  }

  const manifest = [];
  const exts = ['.txt', '.js', '.json', '.jpg', '.png'];

  for (let i = 1; i <= 20; i++) {
    const ext = exts[(i - 1) % exts.length];
    const sub = subdirs[(i - 1) % subdirs.length];
    const relPath = path.join(sub, `file_${i}${ext}`);
    const fullPath = path.join(sourceDir, relPath);

    let content;
    if (ext === '.txt' || ext === '.js' || ext === '.json') {
      content = ext === '.json'
        ? JSON.stringify({ id: i,   info: 'test   data   with   spaces' })
        : `Line   ${i}   with    extra    spaces\n`.repeat(20);
      await fsp.writeFile(fullPath, content, 'utf8');
    } else {
      content = Buffer.alloc(1024 * i, i);
      await fsp.writeFile(fullPath, content);
    }

    const st = await fsp.stat(fullPath);
    manifest.push({ path: relPath, size: st.size, ext });
  }

  await fsp.writeFile(path.join(sourceDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
}

function copyStreamCompressed(src, dst) {
  return new Promise((resolve, reject) => {
    const compressSpaces = new Transform({
      transform(chunk, encoding, callback) {
        const cleaned = chunk.toString('utf8').replace(/ {2,}/g, ' ');
        callback(null, cleaned);
      }
    });
    fs.createReadStream(src, { highWaterMark: 512 * 1024 })
      .pipe(compressSpaces)
      .pipe(fs.createWriteStream(dst))
      .on('finish', resolve)
      .on('error', reject);
  });
}

async function collectFiles(dir, baseDir, map = new Map()) {
  const entries = await fsp.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await collectFiles(full, baseDir, map);
    } else if (entry.isFile()) {
      const st = await fsp.stat(full);
      const rel = path.relative(baseDir, full);
      map.set(rel, { size: st.size, mtime: st.mtimeMs });
    }
  }
  return map;
}

async function main() {
  const variant = 3;
  const sourceDir = path.join(__dirname, `source_${variant}`);
  const backupDir = path.join(__dirname, `backup_${variant}`);
  const syncReportPath = path.join(__dirname, `sync_report_${variant}.txt`);
  const startTime = Date.now();

  try {
    await createTestSource(sourceDir);
    await fsp.rm(backupDir, { recursive: true, force: true });
    await fsp.mkdir(backupDir, { recursive: true });

    const srcMap = await collectFiles(sourceDir, sourceDir);
    let streamCount = 0;
    let regularCount = 0;
    let totalSize = 0;
    let done = 0;
    const totalFiles = srcMap.size;

    console.log(`Ishodnaya direktoriya: source_${variant}`);
    console.log(`Direktoriya naznacheniya: backup_${variant}`);
    console.log(`Obnaruzheno failov: ${totalFiles}\n`);

    for (const [rel, meta] of srcMap.entries()) {
      const srcFile = path.join(sourceDir, rel);
      const dstFile = path.join(backupDir, rel);
      await fsp.mkdir(path.dirname(dstFile), { recursive: true });

      const ext = path.extname(rel).toLowerCase();
      if (ext === '.txt' || ext === '.js' || ext === '.json') {
        await copyStreamCompressed(srcFile, dstFile);
        streamCount++;
      } else {
        await fsp.copyFile(srcFile, dstFile);
        regularCount++;
      }
      totalSize += meta.size;
      done++;
    }

    console.log(`Progress kopirovaniya: ${done}/${totalFiles} failov`);
    console.log('Kopirovanie zaversheno!');
    console.log('Statistika:');
    console.log(`  - Skopirovano failov: ${done}`);
    console.log(`  - Potokovoe kopirovanie (so szhatiem probelov): ${streamCount} failov`);
    console.log(`  - Obychnoe kopirovanie: ${regularCount} failov`);
    console.log(`  - Obshchii razmer: ${(totalSize / 1024).toFixed(2)} KB`);
    console.log(`  - Vremya vypolneniya: ${((Date.now() - startTime) / 1000).toFixed(2)} sek\n`);

    const bakMap = await collectFiles(backupDir, backupDir);
    let matched = 0;
    let changed = 0;
    let added = 0;
    let removed = 0;

    for (const [rel, meta] of srcMap.entries()) {
      if (!bakMap.has(rel)) {
        removed++;
      } else if (bakMap.get(rel).size !== meta.size) {
        changed++;
      } else {
        matched++;
      }
    }
    for (const rel of bakMap.keys()) {
      if (!srcMap.has(rel)) {
        added++;
      }
    }

    const syncLines = [
      `Otchet sinhronizacii source_${variant} -> backup_${variant}`,
      `Sovpadayut: ${matched}`,
      `Izmeneny (iz-za szhatiya probelov / size): ${changed}`,
      `Dobavleny: ${added}`,
      `Udaleny: ${removed}`
    ];

    await fsp.writeFile(syncReportPath, syncLines.join('\n') + '\n', 'utf8');
    console.log('Sravnenie direktorii:');
    syncLines.slice(1).forEach((l) => console.log(`  - ${l}`));
    console.log(`\nOtchet sohranen: sync_report_${variant}.txt`);
  } catch (err) {
    console.error('Oshibka:', err.message);
  }
}

main();
