const fs = require('fs').promises;
const path = require('path');

const MAX_SIZE = 10 * 1024 * 1024;

async function scanDir(dirPath, stats) {
  const entries = await fs.readdir(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      stats.folders++;
      await scanDir(fullPath, stats);
    } else if (entry.isFile()) {
      const info = await fs.stat(fullPath);
      if (info.size > MAX_SIZE) {
        continue;
      }
      stats.files.push({
        name: entry.name,
        path: fullPath,
        size: info.size,
        ext: path.extname(entry.name) || '(no ext)'
      });
      stats.totalSize += info.size;
    }
  }
}

function formatSize(bytes) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  if (bytes >= 1024) {
    return `${(bytes / 1024).toFixed(2)} KB`;
  }
  return `${bytes} B`;
}

async function main() {
  const variant = 3;
  const targetDir = process.argv[2] ? path.resolve(process.argv[2]) : __dirname;
  const stats = { folders: 0, files: [], totalSize: 0 };

  try {
    await scanDir(targetDir, stats);

    const byExt = {};
    for (const f of stats.files) {
      if (!byExt[f.ext]) {
        byExt[f.ext] = { count: 0, size: 0 };
      }
      byExt[f.ext].count++;
      byExt[f.ext].size += f.size;
    }

    const sortedDesc = [...stats.files].sort((a, b) => b.size - a.size);
    const sortedAsc = [...stats.files].sort((a, b) => a.size - b.size);

    console.log(`Analiz direktorii: ${targetDir}`);
    console.log(`Obshchee kolichestvo papok: ${stats.folders}`);
    console.log(`Obshchee kolichestvo failov: ${stats.files.length}`);
    console.log(`Obshchii razmer: ${formatSize(stats.totalSize)} (${stats.totalSize} bait)\n`);

    console.log('Rasshireniya failov:');
    Object.entries(byExt).forEach(([ext, data]) => {
      console.log(`  ${ext}: ${data.count} failov (${formatSize(data.size)})`);
    });

    console.log('\nTop-5 samyh bolshih failov:');
    sortedDesc.slice(0, 5).forEach((f, idx) => {
      console.log(`  ${idx + 1}. ${f.name} (${formatSize(f.size)}) - ${path.relative(targetDir, f.path)}`);
    });

    console.log('\nTop-5 samyh malenkih failov:');
    sortedAsc.slice(0, 5).forEach((f, idx) => {
      console.log(`  ${idx + 1}. ${f.name} (${formatSize(f.size)}) - ${path.relative(targetDir, f.path)}`);
    });

    const reportPath = path.join(__dirname, `report_${variant}.json`);
    const reportData = {
      directory: targetDir,
      foldersCount: stats.folders,
      filesCount: stats.files.length,
      totalSizeBytes: stats.totalSize,
      extensions: byExt,
      topLargest: sortedDesc.slice(0, 5),
      topSmallest: sortedAsc.slice(0, 5)
    };
    await fs.writeFile(reportPath, JSON.stringify(reportData, null, 2), 'utf8');
    console.log(`\nOtchet sohranen: report_${variant}.json`);
  } catch (err) {
    console.error('Oshibka:', err.message);
  }
}

main();
