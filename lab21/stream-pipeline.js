const fs = require('fs');
const path = require('path');
const { Readable, Transform, Writable, pipeline } = require('stream');

const TOTAL = 10000;
const csvPath = path.join(__dirname, 'students.csv');
const errLogPath = path.join(__dirname, 'errors.log');

class StudentGenerator extends Readable {
  constructor(total) {
    super({ objectMode: true, highWaterMark: 100 });
    this.total = total;
    this.current = 0;
  }
  _read() {
    for (let i = 0; i < 100; i++) {
      if (this.current >= this.total) {
        this.push(null);
        return;
      }
      this.current++;
      const bad = this.current % 777 === 0;
      const grade = bad ? -1 : Number((2.5 + ((this.current * 17) % 25) / 10).toFixed(1));
      this.push({
        id: this.current,
        name: bad ? '' : `Student_${this.current}`,
        group: '477',
        course: (this.current % 4) + 1,
        grade
      });
    }
  }
}

async function runPipeline(timeoutMs = 10000) {
  fs.writeFileSync(errLogPath, '', 'utf8');
  const stats = { generated: 0, valid: 0, filtered: 0, errors: 0, backpressure: 0 };
  const start = Date.now();
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);

  const validate = new Transform({
    objectMode: true,
    highWaterMark: 64,
    transform(obj, enc, cb) {
      stats.generated++;
      if (!obj.name || obj.grade < 0 || obj.grade > 5) {
        stats.errors++;
        fs.appendFileSync(errLogPath, `[${new Date().toISOString()}] [477] Oshibka validacii: id=${obj.id}\n`);
        cb();
        return;
      }
      stats.valid++;
      cb(null, obj);
    }
  });

  const enrich = new Transform({
    objectMode: true,
    highWaterMark: 64,
    transform(obj, enc, cb) {
      obj.averageGrade = Number(((obj.grade + 4.0) / 2).toFixed(2));
      cb(null, obj);
    }
  });

  const filter = new Transform({
    objectMode: true,
    highWaterMark: 64,
    transform(obj, enc, cb) {
      if (obj.grade > 3) {
        stats.filtered++;
        this.push(obj);
      }
      cb();
    }
  });

  const formatCsv = new Transform({
    objectMode: true,
    highWaterMark: 64,
    transform(obj, enc, cb) {
      cb(null, `${obj.id},${obj.name},${obj.group},${obj.course},${obj.grade},${obj.averageGrade}\n`);
    }
  });

  const outStream = fs.createWriteStream(csvPath, { highWaterMark: 1024 });
  outStream.write('id,name,group,course,grade,averageGrade\n');

  const monitor = new Writable({
    highWaterMark: 1024,
    write(chunk, enc, cb) {
      if (!outStream.write(chunk)) {
        stats.backpressure++;
        outStream.once('drain', cb);
      } else {
        cb();
      }
    },
    final(cb) {
      outStream.end(cb);
    }
  });

  try {
    await new Promise((resolve, reject) => {
      pipeline(
        new StudentGenerator(TOTAL),
        validate,
        enrich,
        filter,
        formatCsv,
        monitor,
        { signal: ac.signal },
        (err) => (err ? reject(err) : resolve())
      );
    });
    clearTimeout(timer);
    const sec = ((Date.now() - start) / 1000).toFixed(2);
    console.log('=== Konveier obrabotki dannyh (gruppa 477) ===');
    console.log('[PROGRESS] 100% | 10000/10000');
    console.log('=== Rezultaty ===');
    console.log(`Vsego sgenerirovano: ${stats.generated}`);
    console.log(`Proshlo validaciyu:  ${stats.valid}`);
    console.log(`Otfiltrovano (>3):   ${stats.filtered}`);
    console.log(`Oshibok validacii:   ${stats.errors}`);
    console.log(`Backpressure sobytii:${stats.backpressure}`);
    console.log(`Vremya vypolneniya:  ${sec} sek`);
    console.log(`Fail: students.csv (${(fs.statSync(csvPath).size / 1024).toFixed(1)} KB)`);
  } catch (err) {
    clearTimeout(timer);
    console.log('[TIMEOUT] Obrabotka otmenena po taimautu! Vse potoki zakryty.');
  }
}

async function runAsyncCompare() {
  const start = Date.now();
  let count = 0;
  for await (const obj of new StudentGenerator(TOTAL)) {
    if (obj.name && obj.grade > 3) count++;
  }
  const sec = ((Date.now() - start) / 1000).toFixed(3);
  console.log(`\n=== Sravnenie s async iterator ===`);
  console.log(`[ASYNC] Obrabotano: ${count} zapisei za ${sec} sek`);
}

async function main() {
  if (process.argv.includes('--timeout-test')) {
    await runPipeline(1);
    return;
  }
  await runPipeline(10000);
  await runAsyncCompare();
}

main();
