const EventEmitter = require('events');

class DatabaseConnection extends EventEmitter {
  constructor(group = '477') {
    super();
    this.group = group;
    this.connected = false;
  }

  connect() {
    this.emit('connecting');
    this.connected = true;
    this.emit('connect');
  }

  query(sql) {
    if (!this.connected) {
      this.emit('error', new Error('Net podklyucheniya k BD'));
      return;
    }
    const result = sql.startsWith('SELECT') ? '50 zapisei' : '1 zapis dobavlena';
    this.emit('query', { sql, result });
  }

  close() {
    this.emit('closing');
    this.connected = false;
    this.emit('close');
  }

  triggerError(msg) {
    this.emit('error', new Error(msg));
  }
}

const db = new DatabaseConnection('477');

console.log(`=== DatabaseConnection (gruppa ${db.group}) ===`);
db.on('connecting', () => console.log('[EVENT] Podklyuchenie k BD...'));
db.on('connect', () => console.log('[EVENT] Soedinenie ustanovleno'));
db.on('query', ({ sql, result }) => {
  console.log(`[EVENT] Vypolnenie zaprosa: ${sql}`);
  console.log(`[EVENT] Rezultat: ${result}`);
});
db.on('closing', () => console.log('[EVENT] Zakrytie soedineniya'));
db.on('close', () => console.log('[EVENT] Soedinenie zakryto'));

db.connect();
db.query('SELECT * FROM students');
db.query('INSERT INTO students VALUES (1)');
db.close();

console.log('\n=== Demonstraciya oshibki ===');
if (!process.argv.includes('--crash')) {
  db.on('error', (err) => {
    console.log(`[EVENT] Oshibka: ${err.message}`);
  });
  db.triggerError('Connection timeout');
  console.log('(bez slushatelya error process upal by s isklyucheniem)');
} else {
  db.triggerError('Unhandled connection timeout');
}
