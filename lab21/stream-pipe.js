const fs = require('fs');
const path = require('path');
const { Transform, pipeline } = require('stream');

const inputPath = path.join(__dirname, 'input.txt');
const outPipe = path.join(__dirname, 'output-pipe.txt');
const outPipeline = path.join(__dirname, 'output-pipeline.txt');
const outChain = path.join(__dirname, 'output-chain.txt');
const missingPath = path.join(__dirname, 'missing.txt');

fs.writeFileSync(inputPath, 'Gruppa 477 - Potoki v Node.js\n'.repeat(20), 'utf8');

function runPipeSuccess() {
  return new Promise((resolve) => {
    console.log('=== Demonstraciya pipe() ===');
    console.log('Chtenie: input.txt');
    console.log('Zapis: output-pipe.txt');
    const src = fs.createReadStream(inputPath);
    const dst = fs.createWriteStream(outPipe);
    src.pipe(dst);
    dst.on('finish', () => {
      console.log(`[OK] Kopirovanie zaversheno (${fs.statSync(outPipe).size} bait)\n`);
      resolve();
    });
  });
}

function runPipeError() {
  return new Promise((resolve) => {
    console.log('=== Demonstraciya pipe() s oshibkoi ===');
    console.log('Chtenie: missing.txt');
    const src = fs.createReadStream(missingPath);
    const dst = fs.createWriteStream(path.join(__dirname, 'output-err-pipe.txt'));
    src.pipe(dst);
    src.on('error', (err) => {
      console.log(`[ERR] Oshibka: ${err.code}: ${err.message}`);
      console.log(`[WARN] pipe() ne zakryl celevoi potok! dst.destroyed=${dst.destroyed}\n`);
      dst.destroy();
      fs.unlinkSync(path.join(__dirname, 'output-err-pipe.txt'));
      resolve();
    });
  });
}

function runPipelineSuccess() {
  return new Promise((resolve) => {
    console.log('=== Demonstraciya pipeline() ===');
    console.log('Chtenie: input.txt');
    console.log('Zapis: output-pipeline.txt');
    pipeline(
      fs.createReadStream(inputPath),
      fs.createWriteStream(outPipeline),
      (err) => {
        if (err) {
          console.error('[ERR]', err.message);
        } else {
          console.log('[OK] Kopirovanie zaversheno\n');
        }
        resolve();
      }
    );
  });
}

function runPipelineError() {
  return new Promise((resolve) => {
    console.log('=== Demonstraciya pipeline() s oshibkoi ===');
    console.log('Chtenie: missing.txt');
    const dst = fs.createWriteStream(path.join(__dirname, 'output-err-pipeline.txt'));
    pipeline(
      fs.createReadStream(missingPath),
      dst,
      (err) => {
        if (err) {
          console.log(`[ERR] Oshibka: ${err.code}`);
          console.log(`[OK] Vse potoki avtomaticheski zakryty: dst.destroyed=${dst.destroyed}\n`);
        }
        if (fs.existsSync(path.join(__dirname, 'output-err-pipeline.txt'))) {
          fs.unlinkSync(path.join(__dirname, 'output-err-pipeline.txt'));
        }
        resolve();
      }
    );
  });
}

function runChain() {
  return new Promise((resolve) => {
    console.log('=== Cepochka potokov ===');
    console.log('input.txt -> uppercase -> reverse -> output-chain.txt');
    const upper = new Transform({
      transform(chunk, enc, cb) {
        cb(null, chunk.toString('utf8').toUpperCase());
      }
    });
    const reverse = new Transform({
      transform(chunk, enc, cb) {
        cb(null, chunk.toString('utf8').split('').reverse().join(''));
      }
    });
    pipeline(
      fs.createReadStream(inputPath),
      upper,
      reverse,
      fs.createWriteStream(outChain),
      () => {
        console.log('[OK] Obrabotka zavershena');
        resolve();
      }
    );
  });
}

async function main() {
  await runPipeSuccess();
  await runPipeError();
  await runPipelineSuccess();
  await runPipelineError();
  await runChain();
}

main();
