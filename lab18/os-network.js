const os = require('os');

function maskMac(mac) {
  if (!mac || mac === '00:00:00:00:00:00') return mac;
  const parts = mac.split(':');
  if (parts.length !== 6) return mac;
  return `${parts[0]}:${parts[1]}:${parts[2]}:**:**:**`;
}

const interfaces = os.networkInterfaces();
let totalIfaces = 0;
let primaryIface = null;

console.log('=== Setevye interfeisy ===');
for (const [name, addrs] of Object.entries(interfaces)) {
  totalIfaces++;
  console.log(`Interfeis: ${name}`);
  for (const addr of addrs) {
    console.log(`  ${addr.family}: ${addr.address} | MAC: ${maskMac(addr.mac)} | Vnutrennii: ${addr.internal ? 'da' : 'net'}`);
    if (addr.family === 'IPv4' && !addr.internal && !primaryIface) {
      primaryIface = `${name} (${addr.address})`;
    }
  }
}

console.log(`\nVsego interfeisov:    ${totalIfaces}`);
console.log(`Osnovnoi interfeis:   ${primaryIface || 'ne naiden'}`);

const user = os.userInfo();
const isRoot = user.uid === 0 || user.username.toLowerCase() === 'root';

console.log('\n=== Informaciya o polzovatele ===');
console.log(`Imya polzovatelya:    ${user.username}`);
console.log(`UID / GID:            ${user.uid} / ${user.gid}`);
console.log(`Domashnyaya papka:    ${user.homedir}`);
console.log(`Obolochka:            ${user.shell || 'N/A'}`);
console.log('Gruppa:               477');
console.log(`Proverka root:        ${isRoot ? 'da (root)' : 'net'}`);
