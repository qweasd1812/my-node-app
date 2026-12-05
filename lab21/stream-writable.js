const { Writable } = require('stream');

let writtenCount = 0;

const writable = new Writable({
  highWaterMark: 16,
  write(chunk, encoding, callback) {
    setTimeout(() => {
      writtenCount++;
      console.log(`[WRITE] ${chunk.toString('utf8').trim()}`);
      callback();
    }, 30);
  }
});

writable.on('drain', () => {
  console.log('[DRAIN] Bufer osvobozhden, prodolzhaem zapis');
});

writable.on('finish', () => {
  console.log('\n[FINISH] Vse dannye zapisany');
  console.log(`Vsego zapisano: ${writtenCount} chankov`);
});

writable.on('error', (err) => {
  console.error('Oshibka zapisi:', err.message);
});

const items = [
  'Gruppa: 477',
  'Student: Vdovichenko Egor Dmitrievich',
  'Laboratornaya rabota: N21',
  'Tema: Backpressure v Node.js'
];

console.log('=== Demonstraciya Writable-potoka ===\n');

let i = 0;
function writeNext() {
  let ok = true;
  while (i < items.length && ok) {
    const data = items[i++];
    ok = writable.write(data);
    console.log(`write() vernul: ${ok}${ok ? '' : ' <- bufer perepolnen!'}`);
  }
  if (i < items.length) {
    writable.once('drain', writeNext);
  } else {
    writable.end();
  }
}

writeNext();
