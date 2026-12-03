const fs = require('fs').promises;
const path = require('path');

async function main() {
  const variant = 3;
  const fileName = `student_${variant}.txt`;
  const filePath = path.join(__dirname, fileName);
  const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

  const lines = [
    'Student: Vdovichenko Egor Dmitrievich',
    'Gruppa: 477',
    `Variant: ${variant}`,
    `Data: ${now}`,
    '',
    'Lyubimye knigi:',
    '1. "Voina i mir" - L. Tolstoi',
    '2. "Prestuplenie i nakazanie" - F. Dostoevskii',
    '3. "Master i Margarita" - M. Bulgakov',
    '4. "1984" - Dzh. Oruell',
    '5. "Garri Potter" - Dzh. Rouling'
  ];

  try {
    await fs.writeFile(filePath, lines.join('\n') + '\n', 'utf8');
    const contentBefore = await fs.readFile(filePath, 'utf8');
    const count = contentBefore.split('\n').filter((l) => l.trim().length > 0).length;
    await fs.appendFile(filePath, `\nKolichestvo zapisei: ${count}\n`, 'utf8');

    const finalContent = await fs.readFile(filePath, 'utf8');
    console.log(`Sozdan fail: ${fileName}`);
    console.log('Soderzhimoe faila:');
    console.log('---------------------------------');
    console.log(finalContent.trimEnd());
    console.log('---------------------------------');
  } catch (err) {
    console.error('Oshibka:', err.message);
  }
}

main();
