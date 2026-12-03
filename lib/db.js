const { MongoClient } = require('mongodb');
let p;
module.exports = async () => {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI belum diisi di Vercel (Settings > Environment Variables)');
  if (!p) p = new MongoClient(process.env.MONGODB_URI).connect().catch(e => { p = null; throw e; });
  return (await p).db(process.env.MONGODB_DB || 'kelas');
};
