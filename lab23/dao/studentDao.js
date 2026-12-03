const { ObjectId } = require('../config/mongo');

class StudentDAO {
  constructor(db, client) {
    this.col = db.collection('students');
    this.client = client;
  }

  async initIndexes() {
    await this.col.createIndex({ group_name: 1 });
    await this.col.createIndex({ name: 'text' });
    console.log('[INFO] Indeksy sozdany: group_name_1, name_text');
  }

  async create(data) {
    if (!data || !data.name || !data.group_name) {
      const err = new Error('Obyazatelnye polya: name, group_name');
      err.status = 400;
      throw err;
    }
    const doc = {
      name: data.name,
      group_name: data.group_name,
      course: Number(data.course || 1),
      grade: Number(data.grade || 4.0),
      created_at: new Date()
    };
    const res = await this.col.insertOne(doc);
    return { _id: res.insertedId, ...doc };
  }

  async findById(id) {
    return this.col.findOne({ _id: new ObjectId(id) });
  }

  async findAll({ limit = 10, offset = 0 } = {}) {
    const all = await this.col.find({}).toArray();
    return {
      data: all.slice(offset, offset + limit),
      pagination: { total: all.length, limit, offset }
    };
  }

  async search(q) {
    const found = await this.col.find({ $text: { $search: q } }).toArray();
    return { found: found.length, data: found };
  }

  async getStats() {
    const all = await this.col.find({}).toArray();
    const byGroup = {};
    let sum = 0;
    for (const s of all) {
      byGroup[s.group_name] = (byGroup[s.group_name] || 0) + 1;
      sum += Number(s.grade || 0);
    }
    return {
      total: all.length,
      averageGrade: all.length ? Number((sum / all.length).toFixed(2)) : 0,
      byGroup
    };
  }

  async batchCreate(items) {
    const session = this.client.startSession();
    try {
      session.startTransaction();
      console.log(`[${new Date().toISOString().substring(0, 19)}] [477] BEGIN TRANSACTION`);
      const res = await this.col.insertMany(items, { session });
      await session.commitTransaction();
      console.log(`[${new Date().toISOString().substring(0, 19)}] [477] COMMIT`);
      return { inserted: res.insertedCount, transaction: 'committed' };
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      await session.endSession();
    }
  }
}

module.exports = StudentDAO;
