const { Command } = require('commander');
const inquirer = require('inquirer');
const fs = require('fs');

const program = new Command();

async function readStdinIfPiped() {
  if (process.stdin.isTTY) {
    return '';
  }
  return new Promise((resolve) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => {
      data += chunk;
    });
    process.stdin.on('end', () => resolve(data.trim()));
  });
}

program
  .command('init')
  .description('inicializaciya proekta')
  .option('--name <name>', 'nazvanie proekta')
  .option('--type <type>', 'tip proekta')
  .option('--typescript', 'dobavit TypeScript')
  .option('--prettier', 'dobavit Prettier')
  .option('--git', 'ispolzovat Git')
  .option('--no-interactive', 'otklyuchit interaktivnyi rezhim')
  .action(async (opts) => {
    const stdinData = await readStdinIfPiped();
    const projectName = opts.name || stdinData || '';
    const isInteractive = opts.interactive !== false && process.stdin.isTTY;

    if (!isInteractive) {
      if (!projectName && !opts.type) {
        console.error('Oshibka: v neinteraktivnom rezhime neobhodimo ukazat --name i --type');
        process.exit(1);
      }
      if (!opts.type) {
        console.error('Oshibka: nedostatochno dannyh. Ukazhite --type');
        process.exit(1);
      }
      const extras = [];
      if (opts.typescript) extras.push('TypeScript');
      if (opts.prettier) extras.push('Prettier');
      console.log(`Proekt "${projectName}" uspeshno inicializirovan!`);
      console.log(`  Tip: ${opts.type}`);
      console.log(`  Opcii: ${extras.join(', ') || 'net'}`);
      console.log(`  Git: ${opts.git ? 'da' : 'net'}`);
      return;
    }

    if (projectName && opts.type) {
      const extras = [];
      if (opts.typescript) extras.push('TypeScript');
      if (opts.prettier) extras.push('Prettier');
      console.log(`Proekt "${projectName}" uspeshno inicializirovan!`);
      console.log(`  Tip: ${opts.type}`);
      console.log(`  Opcii: ${extras.join(', ') || 'net'}`);
      console.log(`  Git: ${opts.git ? 'da' : 'net'}`);
      return;
    }

    const answers = await inquirer.prompt([
      { type: 'input', name: 'name', message: 'Vvedite nazvanie proekta:', default: 'my-project' },
      { type: 'list', name: 'type', message: 'Vyberite tip proekta:', choices: ['Web-prilozhenie', 'CLI-utilita', 'Biblioteka', 'Mikroservis'] },
      { type: 'checkbox', name: 'extras', message: 'Vyberite dopolnitelnye opcii:', choices: ['TypeScript', 'ESLint', 'Prettier', 'Jest'] },
      { type: 'confirm', name: 'git', message: 'Ispolzovat Git?', default: true },
      { type: 'password', name: 'token', message: 'Vvedite token dostupa:', mask: '*' }
    ]);

    console.log(`\nProekt "${answers.name}" uspeshno inicializirovan!`);
    console.log(`  Tip: ${answers.type}`);
    console.log(`  Opcii: ${answers.extras.join(', ') || 'net'}`);
    console.log(`  Git: ${answers.git ? 'da' : 'net'}`);
  });

program.parse(process.argv);
