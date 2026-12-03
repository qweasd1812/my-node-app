const http = require('http');
const EventEmitter = require('events');
const { setupLogger } = require('./logger');

function calculatePi(digits) {
  let pi = 0;
  let divisor = 1;
  for (let i = 0; i < 10000000; i++) {
    if (i % 2 === 0) {
      pi += 4 / divisor;
    } else {
      pi -= 4 / divisor;
    }
    divisor += 2;
  }
  const str = pi.toString();
  const dot = str.indexOf('.');
  return dot !== -1 ? str.substring(0, dot + 1 + digits) : str;
}

class OrderHandler extends EventEmitter {
  processOrder(orderId) {
    this.emit('order:start', orderId);
    setTimeout(() => {
      this.emit('order:processing', { orderId, message: 'Idet obrabotka...' });
      setTimeout(() => {
        const sum = Math.floor(Math.random() * 901) + 100;
        const piValue = calculatePi(7);
        this.emit('order:complete', { orderId, sum, piValue });
      }, 2000);
    }, 2000);
  }
}

class AppServer extends EventEmitter {
  constructor() {
    super();
    this.server = null;
    this.orderHandler = new OrderHandler();
    this.orderHandler.on('order:start', (orderId) => {
      console.log(`[order:start] Zakaz #${orderId} nachat`);
    });
    this.orderHandler.on('order:processing', ({ orderId, message }) => {
      console.log(`[order:processing] Zakaz #${orderId}: ${message}`);
    });
    this.orderHandler.on('order:complete', ({ orderId, sum, piValue }) => {
      console.log(`[order:complete] Zakaz #${orderId} zavershen na summu ${sum} rub. PI = ${piValue}`);
    });
  }

  start(port) {
    this.server = http.createServer((req, res) => {
      this.emit('request:received', { method: req.method, url: req.url });
      if (req.method === 'GET' && req.url.startsWith('/order/')) {
        const orderId = req.url.replace('/order/', '').trim() || '1';
        this.orderHandler.processOrder(orderId);
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(`Obrabotka zakaza #${orderId} zapushena`);
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Hello from Event-Driven Server!');
    });

    this.server.listen(port, () => {
      this.emit('server:started', port);
    });
  }

  stop() {
    if (this.server) {
      this.server.close(() => {
        this.emit('server:stopped');
      });
    }
  }
}

const app = new AppServer();
setupLogger(app);

app.on('server:started', (port) => {
  console.log(`Server zapushen na portu ${port}`);
});

app.on('request:received', (reqInfo) => {
  console.log(`Poluchen zapros: ${reqInfo.method} ${reqInfo.url}`);
});

app.on('server:stopped', () => {
  console.log('Server ostanovlen');
});

const PORT = process.env.PORT || 3000;
app.start(PORT);

setTimeout(() => {
  app.stop();
}, 10000);
