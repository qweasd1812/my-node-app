const { buildProject } = require('../services/cliService');

module.exports = function registerBuild(program) {
  program
    .command('build')
    .description('sborka proekta')
    .option('-c, --config <path>', 'put k config.json', 'config.json')
    .option('--dry-run', 'rezhim proverki')
    .action((opts) => {
      const res = buildProject({ configPath: opts.config, dryRun: opts.dryRun });
      console.log(`[OK] Sborka zavershena za ${res.duration}`);
      console.log(`Rezultat: ${res.output}`);
    });
};
