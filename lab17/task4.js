const { Command } = require('commander');
const chalk = require('chalk');
const ora = require('ora');
const cliProgress = require('cli-progress');

const program = new Command();

if (!process.stdout.isTTY) {
  chalk.level = 0;
}

program
  .command('process')
  .description('obrabotka failov s cvetom, spinnerom i progress-barom')
  .option('--files <files...>', 'spisok failov')
  .option('--silent', 'rezhim Silence is Golden')
  .option('--demo-ui', 'demonstraciya spinnera i progress-bara')
  .action(async (opts) => {
    const files = opts.files || ['a.txt', 'b.txt', 'c.txt'];
    const existing = [];
    const missing = [];

    for (const f of files) {
      if (f.includes('missing')) {
        missing.push(f);
      } else {
        existing.push(f);
      }
    }

    if (opts.demoUi) {
      const spinner = ora({ text: 'Obrabotka failov...', stream: process.stderr }).start();
      await new Promise((r) => setTimeout(r, 300));
      spinner.succeed(chalk.green(`Faily naideny (${existing.length} sht.)`));

      const bar = new cliProgress.SingleBar({
        format: '[{bar}] {percentage}% | {value}/{total} | ETA: {eta}s',
        stream: process.stderr
      }, cliProgress.Presets.shades_classic);
      bar.start(existing.length, 0);
      for (let i = 1; i <= existing.length; i++) {
        await new Promise((r) => setTimeout(r, 100));
        bar.update(i);
      }
      bar.stop();
    }

    if (!opts.silent) {
      for (const f of existing) {
        process.stderr.write(chalk.green(`[OK] Fail ${f} obrabotan\n`));
      }
    }

    for (const f of missing) {
      process.stderr.write(chalk.red(`[ERR] Fail ${f} ne naiden\n`));
    }
    if (missing.length > 0) {
      process.stderr.write(chalk.yellow(`[WARN] Propushcheno ${missing.length} fail(ov)\n`));
    }

    if (!opts.silent || missing.length === 0) {
      if (!opts.silent) {
        process.stdout.write(JSON.stringify({ processed: existing, skipped: missing }, null, 2) + '\n');
      }
    }

    if (missing.length > 0) {
      process.exit(1);
    }
  });

program.parse(process.argv);
