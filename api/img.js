const db = require('../lib/db');
module.exports = async (req, res) => {
  try {
    const p = await (await db()).collection('photos').findOne({ _id: String(req.query.id) });
    if (!p) return res.status(404).end();
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(Buffer.from(p.data, 'base64'));
  } catch (e) { res.status(500).end(); }
};
