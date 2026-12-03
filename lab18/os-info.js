const os = require('os');

const platform = os.platform();
const uptimeSec = Math.floor(os.uptime());
const hours = Math.floor(uptimeSec / 3600);
const mins = Math.floor((uptimeSec % 3600) / 60);
const secs = uptimeSec % 60;

let osLabel = 'Neizvestnaya platforma';
if (platform === 'win32') osLabel = 'Vy rabotaete v Windows';
else if (platform === 'linux') osLabel = 'Vy rabotaete v Linux';
else if (platform === 'darwin') osLabel = 'Vy rabotaete v macOS';

console.log('=== Informaciya o sisteme (gruppa 477) ===');
console.log(`Platforma:      ${platform}`);
console.log(`Tip OS:         ${os.type()}`);
console.log(`Arhitektura:    ${os.arch()}`);
console.log(`Versiya OS:     ${os.release()}`);
console.log(`Imya hosta:     ${os.hostname()}`);
console.log(`Vremya raboty:  ${hours} ch ${mins} min ${secs} sek`);
console.log('');
console.log(osLabel);
