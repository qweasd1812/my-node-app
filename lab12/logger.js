const fs = require('fs');
const path = require('path');

function setupLogger(app, logFile = path.join(__dirname, 'logs.txt')) {
  const writeLog = (eventName, data) => {
    const line = `[${new Date().toISOString()}] ${eventName}: ${JSON.stringify(data)}\n`;
    fs.appendFile(logFile, line, 'utf8', (err) => {
      if (err) {
        console.error(`Oshibka zapisi loga: ${err.message}`);
      }
    });
  };

  app.on('server:started', (port) => writeLog('server:started', { port }));
  app.on('server:stopped', () => writeLog('server:stopped', { status: 'stopped' }));
  app.on('request:received', (reqInfo) => writeLog('request:received', reqInfo));
}

module.exports = { setupLogger };
