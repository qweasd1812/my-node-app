const { initProject } = require('../services/cliService');

module.exports = function registerInit(program) {
  program
    .command('init')
    .description('inicializaciya proekta')
    .option('--name <name>', 'nazvanie proekta', 'my-app')
    .option('--type <type>', 'tip proekta', 'cli')
    .action((opts) => {
      const res = initProject(opts);
      console.log(`[OK] Proekt "${res.name}" (${res.type}) sozdan`);
      res.steps.forEach((s) => console.log(`[OK] ${s}`));
      console.log('Proekt gotov k rabote!');
    });
};
