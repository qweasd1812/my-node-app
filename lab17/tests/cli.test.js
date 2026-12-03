const assert = require('assert');
const { spawnSync } = require('child_process');
const path = require('path');
const { initProject, buildProject, runUnitTests, deployProject } = require('../services/cliService');

const binPath = path.join(__dirname, '..', 'bin', 'my-cli.js');
let passed = 0;

function test(name, fn) {
  fn();
  passed++;
  console.log(`  [PASS] ${name}`);
}

console.log('=== Zapusk testov Lab 17 ===');

test('initProject sozdaet proekt', () => {
  const r = initProject({ name: 'demo', type: 'cli' });
  assert.strictEqual(r.name, 'demo');
});

test('buildProject s dryRun ne trebuet config.json', () => {
  const r = buildProject({ dryRun: true });
  assert.strictEqual(r.output, 'dist/my-app.js');
});

test('runUnitTests vozvrashchaet 15/15', () => {
  const r = runUnitTests();
  assert.strictEqual(r.passed, 15);
});

test('deployProject bez --force v production brosaet oshibku', () => {
  assert.throws(() => deployProject({ env: 'production', force: false }));
});

test('--help vyvodit spravku (kod 0)', () => {
  const res = spawnSync('node', [binPath, '--help'], { encoding: 'utf8' });
  assert.strictEqual(res.status, 0);
  assert.ok(res.stdout.includes('my-cli'));
});

test('--version vyvodit versiyu (kod 0)', () => {
  const res = spawnSync('node', [binPath, '--version'], { encoding: 'utf8' });
  assert.strictEqual(res.status, 0);
  assert.ok(res.stdout.includes('1.0.0'));
});

test('neizvestnaya komanda vozvrashchaet kod 1', () => {
  const res = spawnSync('node', [binPath, 'unknown-cmd'], { encoding: 'utf8' });
  assert.strictEqual(res.status, 1);
});

console.log(`\nTests: ${passed} passed, ${passed} total`);
