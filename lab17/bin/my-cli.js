#!/usr/bin/env node
const { Command } = require('commander');
const { formatError } = require('../utils/logger');
const registerInit = require('../commands/init');
const registerBuild = require('../commands/build');
const registerTest = require('../commands/test');
const registerDeploy = require('../commands/deploy');

process.on('uncaughtException', (err) => {
  console.error(formatError(err));
  if (err.hint) {
    console.error(`  Podskazka: ${err.hint}`);
  }
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  const err = reason instanceof Error ? reason : new Error(String(reason));
  console.error(formatError(err));
  process.exit(1);
});

const program = new Command();
program.name('my-cli').description('Modularnoe CLI-prilozhenie (Lab 17)').version('1.0.0');

registerInit(program);
registerBuild(program);
registerTest(program);
registerDeploy(program);

program.parse(process.argv);
