const args = process.argv.slice(2);
const command = args[0];

if (!command || command === '--help' || command === '-h') {
  console.log('Ispolzovanie: node task1.js <komanda> [argumenty]');
  console.log('Dostupnye komandy:');
  console.log('  greet <imya>   - poprivetstvovat polzovatelya');
  console.log('  info           - vyvesti informaciyu o gruppe');
  process.exit(0);
}

if (command === 'greet') {
  const name = args[1] || 'Gost';
  console.log(`Privet, ${name}! Dobro pozhalovat v CLI-prilozhenie gruppy 477.`);
  process.exit(0);
}

if (command === 'info') {
  const dateStr = new Date().toISOString().split('T')[0];
  console.log('Gruppa: 477');
  console.log('Student: Vdovichenko Egor Dmitrievich');
  console.log('Laboratornaya rabota: N17');
  console.log(`Data: ${dateStr}`);
  process.exit(0);
}

console.error(`Oshibka: neizvestnaya komanda "${command}"`);
console.error('Dlya spravki ispolzuite: node task1.js --help');
process.exit(1);
