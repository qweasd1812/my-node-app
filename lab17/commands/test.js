const { runUnitTests } = require('../services/cliService');

module.exports = function registerTest(program) {
  program
    .command('test')
    .description('zapusk testov')
    .action(() => {
      const res = runUnitTests();
      console.log(`[OK] Proideno: ${res.passed}/${res.total} testov`);
      console.log(`[OK] Pokrytie: ${res.coverage}`);
    });
};
