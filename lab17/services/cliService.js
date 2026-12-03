const fs = require('fs');
const path = require('path');

function initProject({ name, type = 'cli' }) {
  if (!name) {
    throw new Error('Ne ukazano imya proekta');
  }
  return { name, type, steps: ['Proekt sozdan', 'Zavisimosti ustanovleny', 'Git inicializirovan'] };
}

function buildProject({ configPath = 'config.json', dryRun = false } = {}) {
  const full = path.resolve(process.cwd(), configPath);
  if (!fs.existsSync(full) && !dryRun && configPath !== 'default') {
    const err = new Error(`ENOENT: no such file or directory, open '${configPath}'`);
    err.hint = 'Ukazhite put cherez --config';
    throw err;
  }
  return { output: 'dist/my-app.js', duration: '0.4s', dryRun };
}

function runUnitTests() {
  return { passed: 15, total: 15, coverage: '87%' };
}

function deployProject({ env = 'production', force = false } = {}) {
  if (env === 'production' && !force) {
    throw new Error('Dlya deploy v production trebuetsya podtverzhdenie --force');
  }
  return { env, url: 'https://my-app.example.com' };
}

module.exports = { initProject, buildProject, runUnitTests, deployProject };
