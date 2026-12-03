const fs = require('fs').promises;
const path = require('path');

async function printTree(dirPath, prefix = '') {
  const entries = await fs.readdir(dirPath, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const isLast = i === entries.length - 1;
    const connector = isLast ? '`-- ' : '|-- ';
    console.log(`${prefix}${connector}${entry.name}${entry.isDirectory() ? '/' : ''}`);
    if (entry.isDirectory()) {
      const nextPrefix = prefix + (isLast ? '    ' : '|   ');
      await printTree(path.join(dirPath, entry.name), nextPrefix);
    }
  }
}

async function main() {
  const variant = 3;
  const rootDir = path.join(__dirname, `project_${variant}`);

  try {
    await fs.rm(rootDir, { recursive: true, force: true });

    const dirs = [
      { rel: 'src/modules', desc: 'Moduli prilozheniya' },
      { rel: 'src/components', desc: 'Komponenty prilozheniya' },
      { rel: 'src/components/1', desc: 'Podpapka komponenta 1' },
      { rel: 'src/components/2', desc: 'Podpapka komponenta 2' },
      { rel: 'src/components/3', desc: 'Podpapka komponenta 3' },
      { rel: 'src/utils', desc: 'Vspomogatelnye utility' },
      { rel: 'data/input', desc: 'Vhodnye dannye' },
      { rel: 'data/output', desc: 'Vyhodnye dannye' },
      { rel: 'temp', desc: 'Vremennye faily' }
    ];

    for (const d of dirs) {
      const fullPath = path.join(rootDir, d.rel);
      await fs.mkdir(fullPath, { recursive: true });
      await fs.writeFile(path.join(fullPath, 'info.txt'), `Naznachenie: ${d.desc}\n`, 'utf8');
    }

    console.log(`Nachalnoe derevo project_${variant}:`);
    await printTree(rootDir);

    const tempSrc = path.join(rootDir, 'temp');
    const tempDst = path.join(rootDir, 'data', 'temp');
    await fs.rename(tempSrc, tempDst);

    const outSrc = path.join(rootDir, 'data', 'output');
    const outDst = path.join(rootDir, 'data', 'results');
    await fs.rename(outSrc, outDst);

    await fs.rm(tempDst, { recursive: true, force: true });

    console.log(`\nObnovlennoe derevo project_${variant}:`);
    await printTree(rootDir);
  } catch (err) {
    console.error('Oshibka:', err.message);
  }
}

main();
