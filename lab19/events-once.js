const EventEmitter = require('events');

const emitter = new EventEmitter();
let onCalls = 0;
let onceCalls = 0;

console.log('=== Sravnenie on i once ===');
emitter.on('tick', (n) => {
  onCalls++;
  console.log(`[tick #${n}] on-slushatel`);
});

emitter.once('tick', (n) => {
  onceCalls++;
  console.log(`[tick #${n}] once-slushatel`);
});

emitter.emit('tick', 1);
emitter.emit('tick', 2);
emitter.emit('tick', 3);

console.log(`\non-slushatel vyzvan: ${onCalls} raza`);
console.log(`once-slushatel vyzvan: ${onceCalls} raz`);

console.log('\n=== Upravlenie podpiskami ===');
const fn1 = () => console.log('1. Pervyi slushatel (gruppa 477)');
const fn2 = () => console.log('2. Vtoroi slushatel');
const fn3 = () => console.log('3. Tretii slushatel');

emitter.on('order', fn1);
emitter.on('order', fn2);
emitter.on('order', fn3);
console.log(`Slushatelei do udaleniya: ${emitter.listenerCount('order')}`);
console.log(`Massiv slushatelei (dlina): ${emitter.listeners('order').length}`);

console.log('\n=== Poryadok vyzova ===');
emitter.emit('order');

emitter.removeListener('order', fn2);
console.log(`\nSlushatelei posle udaleniya odnogo: ${emitter.listenerCount('order')}`);

emitter.removeAllListeners('order');
console.log(`Slushatelei posle removeAllListeners: ${emitter.listenerCount('order')}`);
