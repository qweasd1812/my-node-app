const EventEmitter = require('events');
const http = require('http');
const os = require('os');

class EventBus extends EventEmitter {
  constructor(group = '477') {
    super();
    this.group = group;
    this.prioritized = new Map();
    this.anyListeners = [];
    this.metrics = { events: {}, errors: {}, total: 0, lastCalled: {} };
  }

  on(event, listener, priority = 0) {
    if (!this.prioritized.has(event)) {
      this.prioritized.set(event, []);
    }
    this.prioritized.get(event).push({ listener, priority, once: false });
    this.prioritized.get(event).sort((a, b) => b.priority - a.priority);
    return this;
  }

  once(event, listener, priority = 0) {
    if (!this.prioritized.has(event)) {
      this.prioritized.set(event, []);
    }
    this.prioritized.get(event).push({ listener, priority, once: true });
    this.prioritized.get(event).sort((a, b) => b.priority - a.priority);
    return this;
  }

  off(event, listener) {
    const list = this.prioritized.get(event);
    if (!list) return this;
    this.prioritized.set(event, list.filter((item) => item.listener !== listener));
    return this;
  }

  onAny(listener) {
    this.anyListeners.push(listener);
    return this;
  }

  emit(event, ...args) {
    this.metrics.total++;
    this.metrics.events[event] = (this.metrics.events[event] || 0) + 1;
    this.metrics.lastCalled[event] = new Date().toISOString();

    for (const anyFn of this.anyListeners) {
      try {
        anyFn(event, args);
      } catch (err) {
        console.error(`[ERROR] [${this.group}] Wildcard oshibka: ${err.message}`);
      }
    }

    const list = this.prioritized.get(event);
    if (!list || list.length === 0) {
      return false;
    }

    const remaining = [];
    for (const item of [...list]) {
      try {
        item.listener(...args);
      } catch (err) {
        this.metrics.errors[event] = (this.metrics.errors[event] || 0) + 1;
        console.error(`[ERROR] [${this.group}] Oshibka v slushatele "${event}": ${err.message}`);
      }
      if (!item.once) {
        remaining.push(item);
      }
    }
    this.prioritized.set(event, remaining);
    return true;
  }

  getMetrics() {
    const listeners = {};
    for (const [ev, list] of this.prioritized.entries()) {
      listeners[ev] = list.length;
    }
    return {
      group: this.group,
      events: this.metrics.events,
      errors: this.metrics.errors,
      total: this.metrics.total,
      listeners,
      system: {
        platform: os.platform(),
        freeMemMB: Math.round(os.freemem() / (1024 * 1024))
      }
    };
  }
}

const bus = new EventBus('477');

console.log('=== EventBus (gruppa 477) ===\n');
console.log('--- Prioritety ---');
bus.on('task', () => console.log('[priority 0]  Nizkii prioritet'), 0);
bus.on('task', () => console.log('[priority 10] Vysokii prioritet'), 10);
bus.on('task', () => console.log('[priority 5]  Srednii prioritet'), 5);
bus.emit('task');

console.log('\n--- Wildcard ---');
bus.onAny((ev, args) => console.log(`[onAny] Sobytie "${ev}" s argumentami: ${JSON.stringify(args)}`));
bus.emit('greet', 'Egor');
bus.emit('info', '477');

console.log('\n--- Once-kesh ---');
let onceCount = 0;
bus.once('tick', () => {
  onceCount++;
});
bus.on('tick', (n) => console.log(`[tick] Vyzov ${n}`));
bus.emit('tick', 1);
bus.emit('tick', 2);
bus.emit('tick', 3);
console.log(`once-slushatel vyzvan: ${onceCount} raz`);

console.log('\n--- Obrabotka oshibok ---');
bus.on('test', () => {
  throw new Error('Testovoe isklyuchenie');
});
bus.emit('test');

console.log('\n--- Metriki ---');
console.log(JSON.stringify(bus.getMetrics(), null, 2));

const PORT = process.env.PORT || 3000;
const server = http.createServer((req, res) => {
  bus.emit('request', { method: req.method, url: req.url });
  if (req.url === '/metrics') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(bus.getMetrics(), null, 2));
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('EventBus HTTP Server (gruppa 477)');
});

server.listen(PORT, () => {
  console.log(`\nHTTP server EventBus zapushen na http://localhost:${PORT}/metrics`);
});
