const EventEmitter = require('events');

class PluginManager extends EventEmitter {
  constructor() {
    super();
    this.plugins = new Map();
    this.on('newListener', (eventName) => {
      if (eventName !== 'newListener' && eventName !== 'removeListener') {
        console.log(`[newListener] Dobavlen slushatel "${eventName}"`);
      }
    });
    this.on('removeListener', (eventName) => {
      console.log(`[removeListener] Udalen slushatel "${eventName}"`);
    });
  }

  register(name, eventName, handler) {
    this.plugins.set(name, { eventName, handler });
    this.on(eventName, handler);
    this.emit('plugin:registered', name);
  }

  unregister(name) {
    const p = this.plugins.get(name);
    if (!p) return;
    this.removeListener(p.eventName, p.handler);
    this.plugins.delete(name);
    this.emit('plugin:removed', name);
  }
}

console.log('=== Sistema plaginov ===');
const pm = new PluginManager();
pm.on('plugin:registered', (name) => console.log(`[PLUGIN] Zaregistrirovan: ${name}`));
pm.on('plugin:removed', (name) => console.log(`[PLUGIN] Udalen: ${name}`));

pm.register('LoggerPlugin', 'log', (msg) => console.log(`[LOG] ${msg}`));
pm.register('AlertPlugin', 'alert', (msg) => console.log(`[ALERT] ${msg}`));
pm.unregister('LoggerPlugin');

console.log('\n=== Demonstraciya utechki ===');
const leakEmitter = new EventEmitter();
leakEmitter.setMaxListeners(2000);
for (let i = 0; i < 10; i++) {
  leakEmitter.on('data', () => {});
}
console.log(`Slushatelei do: ${leakEmitter.listenerCount('data')}`);
for (let i = 0; i < 1000; i++) {
  leakEmitter.on('data', () => {});
}
console.log(`Slushatelei posle dobavleniya 1000: ${leakEmitter.listenerCount('data')}`);
leakEmitter.removeAllListeners('data');
console.log(`Slushatelei posle removeAllListeners: ${leakEmitter.listenerCount('data')}`);

console.log('\n=== Asinhronnye slushateli ===');
const asyncEmitter = new EventEmitter();
asyncEmitter.on('asyncTask', async () => {
  setImmediate(async () => {
    await new Promise((r) => setTimeout(r, 100));
    console.log('[477] async-slushatel zavershen cherez 100ms');
  });
});

asyncEmitter.emit('asyncTask');
console.log('[477] emit vyzvan (ne zhdet async-slushatel)');
