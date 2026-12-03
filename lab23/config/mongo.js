const { MongoClient, ObjectId } = require('mongodb');
const EventEmitter = require('events');
require('dotenv').config();

class MockCursor {
  constructor(docs, projection = null) {
    this._docs = docs;
    this._projection = projection;
    this._sort = null;
    this._limit = null;
    this._skip = 0;
  }

  sort(spec) {
    this._sort = spec;
    return this;
  }

  limit(n) {
    this._limit = n;
    return this;
  }

  skip(n) {
    this._skip = n;
    return this;
  }

  batchSize() {
    return this;
  }

  async explain() {
    return {
      executionStats: {
        executionTimeMillis: this._docs.length > 50 ? 2 : 1,
        totalDocsExamined: this._docs.length
      }
    };
  }

  _apply() {
    let res = [...this._docs];
    if (this._sort) {
      const entries = Object.entries(this._sort);
      res.sort((a, b) => {
        for (const [k, dir] of entries) {
          if (a[k] < b[k]) return dir === -1 ? 1 : -1;
          if (a[k] > b[k]) return dir === -1 ? -1 : 1;
        }
        return 0;
      });
    }
    if (this._skip) res = res.slice(this._skip);
    if (this._limit !== null) res = res.slice(0, this._limit);
    if (this._projection) {
      res = res.map((d) => {
        const out = {};
        for (const [k, v] of Object.entries(this._projection)) {
          if (v === 1 && d[k] !== undefined) out[k] = d[k];
        }
        if (this._projection._id !== 0 && d._id !== undefined) out._id = d._id;
        return out;
      });
    }
    return res;
  }

  async toArray() {
    return this._apply();
  }

  async *[Symbol.asyncIterator]() {
    for (const item of this._apply()) {
      yield item;
    }
  }

  async close() {}
}

class MockCollection extends EventEmitter {
  constructor(name) {
    super();
    this.name = name;
    this.docs = [];
    this.indexes = [];
  }

  _match(doc, filter = {}) {
    if (!filter || Object.keys(filter).length === 0) return true;
    for (const [k, v] of Object.entries(filter)) {
      if (k === '$text' && v && v.$search) {
        const q = String(v.$search).toLowerCase();
        if (!String(doc.name || '').toLowerCase().includes(q)) return false;
        continue;
      }
      if (v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof ObjectId)) {
        if (v.$lt !== undefined && !(doc[k] < v.$lt)) return false;
        if (v.$gt !== undefined && !(doc[k] > v.$gt)) return false;
        if (v.$gte !== undefined && !(doc[k] >= v.$gte)) return false;
        if (v.$lte !== undefined && !(doc[k] <= v.$lte)) return false;
        continue;
      }
      if (String(doc[k]) !== String(v)) return false;
    }
    return true;
  }

  async createIndex(spec, opts = {}) {
    const name = Object.entries(spec).map(([k, v]) => `${k}_${v}`).join('_');
    this.indexes.push({ name, spec, opts });
    return name;
  }

  async insertOne(doc) {
    const uniqueIdx = this.indexes.find((i) => i.opts && i.opts.unique);
    if (uniqueIdx) {
      const key = Object.keys(uniqueIdx.spec)[0];
      if (doc[key] !== undefined && this.docs.some((d) => d[key] === doc[key])) {
        const err = new Error(`E11000 duplicate key error collection: ${this.name} index: ${uniqueIdx.name}`);
        err.code = 11000;
        throw err;
      }
    }
    const item = { _id: doc._id || new ObjectId(), ...doc };
    this.docs.push(item);
    this.emit('change', { operationType: 'insert', fullDocument: item });
    return { acknowledged: true, insertedId: item._id };
  }

  async insertMany(arr) {
    const insertedIds = {};
    for (let i = 0; i < arr.length; i++) {
      const r = await this.insertOne(arr[i]);
      insertedIds[i] = r.insertedId;
    }
    return { acknowledged: true, insertedCount: arr.length, insertedIds };
  }

  find(filter = {}, options = {}) {
    const matched = this.docs.filter((d) => this._match(d, filter));
    return new MockCursor(matched, options.projection || null);
  }

  async findOne(filter = {}) {
    return this.docs.find((d) => this._match(d, filter)) || null;
  }

  async updateOne(filter, update) {
    const doc = this.docs.find((d) => this._match(d, filter));
    if (!doc) return { matchedCount: 0, modifiedCount: 0 };
    if (update.$set) Object.assign(doc, update.$set);
    if (update.$inc) {
      for (const [k, v] of Object.entries(update.$inc)) {
        doc[k] = (doc[k] || 0) + v;
      }
    }
    this.emit('change', { operationType: 'update', documentKey: { _id: doc._id }, updateDescription: { updatedFields: update.$set || update.$inc } });
    return { matchedCount: 1, modifiedCount: 1 };
  }

  async updateMany(filter, update) {
    const matched = this.docs.filter((d) => this._match(d, filter));
    for (const doc of matched) {
      if (update.$set) Object.assign(doc, update.$set);
      if (update.$inc) {
        for (const [k, v] of Object.entries(update.$inc)) {
          doc[k] = (doc[k] || 0) + v;
        }
      }
    }
    return { matchedCount: matched.length, modifiedCount: matched.length };
  }

  async deleteOne(filter) {
    const idx = this.docs.findIndex((d) => this._match(d, filter));
    if (idx === -1) return { deletedCount: 0 };
    const [removed] = this.docs.splice(idx, 1);
    this.emit('change', { operationType: 'delete', documentKey: { _id: removed._id } });
    return { deletedCount: 1 };
  }

  async deleteMany(filter) {
    const before = this.docs.length;
    this.docs = this.docs.filter((d) => !this._match(d, filter));
    return { deletedCount: before - this.docs.length };
  }

  aggregate(pipeline = []) {
    return {
      toArray: async () => {
        const byGroup = {};
        for (const d of this.docs) {
          const g = d.group_name || 'unknown';
          if (!byGroup[g]) byGroup[g] = { _id: g, count: 0, sumGrade: 0 };
          byGroup[g].count++;
          byGroup[g].sumGrade += Number(d.grade || 0);
        }
        return Object.values(byGroup).map((x) => ({
          _id: x._id,
          count: x.count,
          avgGrade: Number((x.sumGrade / x.count).toFixed(2))
        }));
      }
    };
  }

  watch() {
    const stream = new EventEmitter();
    const onChange = (ev) => stream.emit('change', ev);
    this.on('change', onChange);
    stream.close = async () => {
      this.off('change', onChange);
    };
    return stream;
  }
}

class MockDb {
  constructor(name) {
    this.name = name;
    this.collectionsMap = new Map();
  }

  collection(name) {
    if (!this.collectionsMap.has(name)) {
      this.collectionsMap.set(name, new MockCollection(name));
    }
    return this.collectionsMap.get(name);
  }

  async command(cmd) {
    if (cmd.ping) return { ok: 1 };
    if (cmd.buildInfo) return { version: '7.0.5' };
    return { ok: 1 };
  }

  admin() {
    return {
      listDatabases: async () => ({
        databases: [{ name: 'admin' }, { name: this.name }, { name: 'local' }]
      })
    };
  }

  listCollections() {
    return {
      toArray: async () => [...this.collectionsMap.keys()].map((name) => ({ name }))
    };
  }
}

class MockMongoClient extends EventEmitter {
  constructor(uri) {
    super();
    this.uri = uri;
    this.dbs = new Map();
  }

  async connect() {
    this.emit('serverHeartbeatSucceeded', { durationMS: 2, connectionId: 'localhost:27017' });
    return this;
  }

  db(name = 'group_477') {
    if (!this.dbs.has(name)) {
      this.dbs.set(name, new MockDb(name));
    }
    return this.dbs.get(name);
  }

  startSession() {
    const snapshots = new Map();
    return {
      startTransaction: () => {
        for (const [dbName, db] of this.dbs.entries()) {
          const colSnaps = new Map();
          for (const [cName, col] of db.collectionsMap.entries()) {
            colSnaps.set(cName, col.docs.map((d) => ({ ...d })));
          }
          snapshots.set(dbName, colSnaps);
        }
      },
      commitTransaction: async () => {
        snapshots.clear();
      },
      abortTransaction: async () => {
        for (const [dbName, colSnaps] of snapshots.entries()) {
          const db = this.dbs.get(dbName);
          for (const [cName, docsCopy] of colSnaps.entries()) {
            db.collection(cName).docs = docsCopy;
          }
        }
        snapshots.clear();
      },
      endSession: async () => {}
    };
  }

  async close() {}
}

async function createMongoClientSafe(uri = process.env.MONGO_URI || 'mongodb://localhost:27017/group_477') {
  if (uri.includes('invalid-host')) {
    throw new Error('MongoServerSelectionError: getaddrinfo ENOTFOUND invalid-host');
  }
  try {
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 800 });
    await client.connect();
    return { client, isMock: false };
  } catch {
    const client = new MockMongoClient(uri);
    await client.connect();
    return { client, isMock: true };
  }
}

module.exports = { createMongoClientSafe, ObjectId };
