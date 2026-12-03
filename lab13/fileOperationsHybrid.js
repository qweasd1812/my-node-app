const fs = require('fs');
const path = require('path');

class FileManagerHybrid {
  constructor(baseDir = './data-hybrid') {
    this.baseDir = baseDir;
    if (!fs.existsSync(baseDir)) {
      fs.mkdirSync(baseDir, { recursive: true });
      console.log(`Sozdana direktoriya: ${baseDir}`);
    }
  }

  _wrap(promise, callback) {
    if (typeof callback === 'function') {
      promise
        .then((res) => callback(null, res))
        .catch((err) => callback(err, null));
      return undefined;
    }
    return promise;
  }

  createFile(filename, content, callback) {
    if (!filename || typeof filename !== 'string') {
      return this._wrap(Promise.reject(new Error('Nekorrektnoe imya faila')), callback);
    }
    const filePath = path.join(this.baseDir, filename);
    const p = fs.promises.writeFile(filePath, content, 'utf8').then(() => filePath);
    return this._wrap(p, callback);
  }

  readFile(filename, callback) {
    const filePath = path.join(this.baseDir, filename);
    const p = fs.promises.readFile(filePath, 'utf8');
    return this._wrap(p, callback);
  }

  deleteFile(filename, callback) {
    const filePath = path.join(this.baseDir, filename);
    const p = fs.promises.unlink(filePath);
    return this._wrap(p, callback);
  }
}

module.exports = FileManagerHybrid;
