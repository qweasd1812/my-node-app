const { MongoClient, ObjectId } = require('mongodb');
require('dotenv').config();

class InMemoryCollection {
  constructor() {
    this.docs = [];
  }

  _match(doc, filter = {}) {
    for (const [k, v] of Object.entries(filter)) {
      if (k === 'deleted_at' && v === null) {
        if (doc.deleted_at !== null && doc.deleted_at !== undefined) return false;
        continue;
      }
      if (String(doc[k]) !== String(v)) return false;
    }
    return true;
  }

  async createIndex() {
    return 'ok';
  }

  async insertOne(doc) {
    const item = { _id: doc._id || new ObjectId(), ...doc };
    this.docs.push(item);
    return { insertedId: item._id };
  }

  find(filter = {}) {
    const matched = this.docs.filter((d) => this._match(d, filter));
    return {
      toArray: async () => matched
    };
  }

  async findOne(filter = {}) {
    return this.docs.find((d) => this._match(d, filter)) || null;
  }

  async updateOne(filter, update) {
    const doc = this.docs.find((d) => this._match(d, filter));
    if (!doc) return { matchedCount: 0, modifiedCount: 0 };
    if (update.$set) Object.assign(doc, update.$set);
    return { matchedCount: 1, modifiedCount: 1 };
  }

  async deleteOne(filter) {
    const idx = this.docs.findIndex((d) => this._match(d, filter));
    if (idx === -1) return { deletedCount: 0 };
    this.docs.splice(idx, 1);
    return { deletedCount: 1 };
  }
}

class InMemoryDb {
  constructor() {
    this.cols = new Map();
  }

  collection(name) {
    if (!this.cols.has(name)) this.cols.set(name, new InMemoryCollection());
    return this.cols.get(name);
  }
}

async function connectDb() {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/group_477';
  const dbName = process.env.DB_NAME || 'group_477';
  try {
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 800 });
    await client.connect();
    return { db: client.db(dbName), client, isMock: false };
  } catch {
    return { db: new InMemoryDb(), client: null, isMock: true };
  }
}

module.exports = { connectDb, ObjectId };
