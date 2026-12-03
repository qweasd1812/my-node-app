const { deployProject } = require('../services/cliService');

module.exports = function registerDeploy(program) {
  program
    .command('deploy')
    .description('razvertyvanie proekta')
    .option('-e, --env <env>', 'okruzhenie', 'production')
    .option('-f, --force', 'podtverdit razvertyvanie')
    .action((opts) => {
      const res = deployProject(opts);
      console.log(`[OK] Razvernuto uspeshno v ${res.env}`);
      console.log(`URL: ${res.url}`);
    });
};
