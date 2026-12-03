const EventEmitter = require('events');

const emitter = new EventEmitter();

emitter.on('greet', (name) => {
  console.log(`[greet] Privet, ${name}!`);
});

emitter.on('info', (group) => {
  console.log(`[info] Gruppa: ${group}`);
});

emitter.on('bye', () => {
  console.log('[bye] Do svidaniya!');
});

console.log('=== Demonstraciya EventEmitter ===\n');
const hasGreet = emitter.emit('greet', 'Egor');
emitter.emit('info', '477');
emitter.emit('bye');
const hasUnknown = emitter.emit('unknown');

console.log('');
console.log(`Sobytie "unknown" bez slushatelei: ${hasUnknown}`);
console.log(`Sobytie "greet" so slushatelyami: ${hasGreet}`);
