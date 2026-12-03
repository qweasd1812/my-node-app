const { Command } = require('commander');

const program = new Command();

program
  .name('my-cli')
  .description('CLI-prilozhenie dlya laboratornoi raboty N17')
  .version('1.0.0')
  .option('-v, --verbose', 'podrobnyi vyvod');

program
  .command('generate')
  .description('sgenerirovat otchet')
  .option('-t, --type <type>', 'tip otcheta (html, pdf, json, csv)', 'html')
  .option('-o, --output <path>', 'put dlya sohraneniya', './output.html')
  .option('-f, --force', 'perezapisat sushchestvuyushchii fail')
  .option('--dry-run', 'pokazat chto budet sdelano bez vypolneniya')
  .action((opts) => {
    const allowed = ['html', 'pdf', 'json', 'csv'];
    if (!allowed.includes(opts.type)) {
      console.error(`Oshibka: nedopustimyi tip otcheta "${opts.type}".`);
      console.error(`Dopustimye znacheniya: ${allowed.join(', ')}`);
      process.exit(1);
    }
    const globalOpts = program.opts();
    if (opts.dryRun) {
      console.log(`[DRY-RUN] Budet sgenerirovan otchet tipa: ${opts.type}`);
      console.log(`[DRY-RUN] Fail budet sohranen v: ${opts.output}`);
      console.log('[DRY-RUN] Deistviya ne vypolneny (rezhim proverki)');
      return;
    }
    if (globalOpts.verbose) {
      console.log('[VERBOSE] Zapusk generacii otcheta...');
      console.log(`[VERBOSE] Tip otcheta: ${opts.type}`);
      console.log(`[VERBOSE] Put sohraneniya: ${opts.output}`);
    }
    console.log(`Otchet uspeshno sgenerirovan: ${opts.output}`);
  });

program
  .command('convert')
  .description('konvertirovat fail')
  .option('-i, --input <file>', 'vhodnoi fail', 'input.txt')
  .option('-t, --to <format>', 'celevoi format', 'json')
  .action((opts) => {
    console.log(`Konvertaciya ${opts.input} -> ${opts.to} zavershena`);
  });

program.parse(process.argv);
