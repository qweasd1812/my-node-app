const { Readable } = require('stream');

const chunks = [
  'Gruppa: 477',
  'Student: Vdovichenko Egor Dmitrievich',
  'Laboratornaya rabota: N21',
  'Tema: Potoki v Node.js'
];

let idx = 0;
const readable = new Readable({
  read() {
    if (idx < chunks.length) {
      this.push(chunks[idx++]);
    } else {
      this.push(null);
    }
  }
});

let count = 0;
let totalBytes = 0;

console.log('=== Demonstraciya Readable-potoka ===\n');

readable.on('data', (chunk) => {
  count++;
  totalBytes += chunk.length;
  console.log(`[CHUNK ${count}] ${chunk.toString('utf8')}`);
});

readable.on('end', () => {
  console.log('\n[END] Potok zavershen');
  console.log(`Vsego polucheno chankov: ${count}`);
  console.log(`Obshchii razmer dannyh: ${totalBytes} bait`);
});

readable.on('error', (err) => {
  console.error('Oshibka potoka:', err.message);
});
