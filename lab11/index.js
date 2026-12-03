const http = require('http');

function calculatePi(decimalPlaces) {
  let pi = 0;
  let divisor = 1;
  for (let i = 0; i < 5000000; i++) {
    if (i % 2 === 0) {
      pi += 4 / divisor;
    } else {
      pi -= 4 / divisor;
    }
    divisor += 2;
  }
  const strPi = pi.toString();
  const dotIndex = strPi.indexOf('.');
  if (dotIndex !== -1 && decimalPlaces > 0) {
    return strPi.substring(0, dotIndex + 1 + decimalPlaces);
  }
  if (decimalPlaces === 0 && dotIndex !== -1) {
    return strPi.substring(0, dotIndex);
  }
  return strPi;
}

const fio = 'Vdovichenko Egor Dmitrievich';
const group = '477';
const journalNumber = 3;
const piValue = calculatePi(journalNumber);

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.write(`${fio}\n`);
  res.write(`Gruppa: ${group}\n`);
  res.write(`Chislo PI (${journalNumber} znaka): ${piValue}\n`);
  res.end();
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server zapushen na http://localhost:${PORT}`);
  console.log(`${fio}`);
  console.log(`Gruppa: ${group}`);
  console.log(`Chislo PI: ${piValue}`);
});
