const os = require('os');
const fs = require('fs');
const path = require('path');

const logPath = path.join(__dirname, 'monitor.log');
const demoCycles = process.argv.includes('--demo') ? 3 : Infinity;
let warningsCount = 0;

function sampleCpu() {
  return os.cpus().map((c) => {
    const t = c.times;
    const total = t.user + t.nice + t.sys + t.idle + t.irq;
    const busy = total - t.idle;
    return { busy, total };
  });
}

function calcCpuUsage(prev, curr) {
  let busyDiff = 0;
  let totalDiff = 0;
  for (let i = 0; i < prev.length; i++) {
    busyDiff += curr[i].busy - prev[i].busy;
    totalDiff += curr[i].total - prev[i].total;
  }
  return totalDiff > 0 ? (busyDiff / totalDiff) * 100 : 0;
}

function writeAnomaly(msg) {
  const stamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
  const line = `[${stamp}] [477] Preduprezhdenie: ${msg}\n`;
  fs.appendFileSync(logPath, line, 'utf8');
  warningsCount++;
}

const initialSnapshot = {
  timestamp: new Date().toISOString(),
  group: '477',
  platform: os.platform(),
  cpus: os.cpus().length,
  totalMemGB: Number((os.totalmem() / (1024 ** 3)).toFixed(2))
};

console.log('Pervichnyi slepok sistemy:', JSON.stringify(initialSnapshot));
console.log('Monitoring (gruppa 477). Ctrl+C dlya vyhoda.\n');

let prevCpu = sampleCpu();
let cycle = 0;

const timer = setInterval(() => {
  const currCpu = sampleCpu();
  const cpuPct = calcCpuUsage(prevCpu, currCpu);
  prevCpu = currCpu;

  const freeGb = os.freemem() / (1024 ** 3);
  const totalGb = os.totalmem() / (1024 ** 3);
  const usedPct = ((totalGb - freeGb) / totalGb) * 100;
  const freePct = 100 - usedPct;

  let status = 'NORMA';
  if (cpuPct > 80) {
    status = 'KRITICHNO';
    writeAnomaly(`Vysokaya zagruzka CPU: ${cpuPct.toFixed(1)}%`);
  } else if (cpuPct > 50) {
    status = 'PREDUZHDENIE';
    writeAnomaly(`Povyshennaya zagruzka CPU: ${cpuPct.toFixed(1)}%`);
  }
  if (freePct < 10) {
    writeAnomaly(`Malo svobodnoi pamyati: ${freePct.toFixed(1)}%`);
  }

  console.log(`CPU: ${cpuPct.toFixed(1)}% | RAM: ${usedPct.toFixed(1)}% (${freeGb.toFixed(2)} GB svobodno) | ${status}`);
  cycle++;
  if (cycle >= demoCycles) {
    clearInterval(timer);
    if (warningsCount === 0) {
      writeAnomaly('Testovaya zapis monitoringa');
    }
    console.log(`\nMonitoring ostanovlen. Preduprezhdenii: ${warningsCount}`);
  }
}, 600);

process.on('SIGINT', () => {
  clearInterval(timer);
  console.log(`\nMonitoring ostanovlen. Preduprezhdenii: ${warningsCount}`);
  process.exit(0);
});
