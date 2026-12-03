const os = require('os');

const cpus = os.cpus();
const avgSpeed = cpus.length
  ? Math.round(cpus.reduce((acc, c) => acc + c.speed, 0) / cpus.length)
  : 0;

console.log('=== Informaciya o processore ===');
console.log(`Kolichestvo logicheskih yader: ${cpus.length}`);
console.log(`Model processora:             ${cpus[0] ? cpus[0].model.trim() : 'N/A'}`);
console.log(`Srednyaya chastota:           ${avgSpeed} MHz`);

const totalGb = os.totalmem() / (1024 ** 3);
const freeGb = os.freemem() / (1024 ** 3);
const usedGb = totalGb - freeGb;
const usedPct = (usedGb / totalGb) * 100;
const freePct = 100 - usedPct;

console.log('\n=== Informaciya o pamyati ===');
console.log(`Obshchii obem:   ${totalGb.toFixed(2)} GB`);
console.log(`Svobodno:        ${freeGb.toFixed(2)} GB (${freePct.toFixed(1)}%)`);
console.log(`Ispolzovano:     ${usedGb.toFixed(2)} GB (${usedPct.toFixed(1)}%)`);

const load = os.loadavg();
console.log('\n=== Srednyaya zagruzka (Load Avg) ===');
if (os.platform() === 'win32') {
  console.log(`1/5/15 min: [${load.join(', ')}] (na Windows ne podderzhivaetsya)`);
} else {
  console.log(`1/5/15 min: ${load.map((v) => v.toFixed(2)).join(', ')}`);
}

console.log('\nGruppa: 477');
if (freePct < 20 || process.argv.includes('--low-mem-test')) {
  console.log('PREDUZHDENIE: Svobodnoi pamyati menshe 20%!');
} else {
  console.log('Pamyat v norme');
}
