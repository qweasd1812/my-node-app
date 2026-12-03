const { Readable, Transform, Writable, pipeline } = require('stream');

class UpperCaseTransform extends Transform {
  _transform(chunk, enc, cb) {
    cb(null, `[477] ${chunk.toString('utf8').toUpperCase()}`);
  }
}

class JsonParserTransform extends Transform {
  constructor() {
    super({ objectMode: true });
  }
  _transform(chunk, enc, cb) {
    try {
      const obj = JSON.parse(chunk.toString('utf8'));
      cb(null, obj);
    } catch (e) {
      cb(e);
    }
  }
}

class FilterTransform extends Transform {
  constructor(groupName) {
    super({ objectMode: true });
    this.groupName = groupName;
  }
  _transform(obj, enc, cb) {
    if (obj.group === this.groupName) {
      this.push(obj);
    }
    cb();
  }
}

async function main() {
  console.log('=== Demonstraciya UpperCaseTransform ===');
  const upper = new UpperCaseTransform();
  upper.on('data', (d) => console.log('Vyhod:', d.toString('utf8')));
  upper.write('gruppa 477');
  upper.write('student vdovichenko');
  upper.end();
  await new Promise((r) => upper.on('end', r));

  console.log('\n=== Demonstraciya Object Mode & FilterTransform ===');
  const rawJsonLines = [
    JSON.stringify({ id: 1, name: 'Egor', group: '477' }),
    JSON.stringify({ id: 2, name: 'Mariya', group: '478' }),
    JSON.stringify({ id: 3, name: 'Petr', group: '477' })
  ];
  const src = Readable.from(rawJsonLines);
  const filtered = [];
  const sink = new Writable({
    objectMode: true,
    write(obj, enc, cb) {
      filtered.push(obj);
      console.log('[OBJECT]', JSON.stringify(obj));
      cb();
    }
  });

  await new Promise((resolve, reject) => {
    pipeline(src, new JsonParserTransform(), new FilterTransform('477'), sink, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });

  console.log('\n=== Demonstraciya async iterator ===');
  const asyncSrc = Readable.from(['Dannye 1', 'Dannye 2', 'Dannye 3']);
  let n = 0;
  for await (const chunk of asyncSrc) {
    n++;
    console.log(`[ASYNC] Poluchen chank ${n}: "${chunk}"`);
  }
  console.log('[ASYNC] Potok zavershen');
}

main();
