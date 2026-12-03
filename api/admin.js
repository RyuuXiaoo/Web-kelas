const crypto = require('crypto');
const db = require('../lib/db');
const U = process.env.ADMIN_USER || 'aksarunica', P = process.env.ADMIN_PASS || 'aksarunuca';
const TOKEN = crypto.createHash('sha256').update(U + ':' + P + ':' + (process.env.ADMIN_SECRET || 'kelas')).digest('hex');
const txt = (s, n = 80) => String(s || '').trim().slice(0, n);
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const b = req.body || {};
  if (b.action === 'login') return b.user === U && b.pass === P ? res.json({ token: TOKEN }) : res.status(401).json({ error: 'Username atau password salah' });
  if (req.headers['x-token'] !== TOKEN) return res.status(401).json({ error: 'Sesi habis, silakan masuk lagi' });
  try {
    const d = await db(), it = d.collection('items'), ph = d.collection('photos');
    const photo = async (id, foto) => {
      if (!/^data:image\//.test(foto || '')) throw new Error('Format foto tidak valid');
      await ph.updateOne({ _id: id }, { $set: { data: foto.split(',')[1] } }, { upsert: true });
      return { foto: true, v: Date.now() };
    };
    switch (b.action) {
      case 'settings':
        await it.updateOne({ _id: 'settings' }, { $set: { type: 'settings', kelas: txt(b.kelas, 60) || 'Kelas Kita', sub: txt(b.sub, 80), intro: txt(b.intro, 300) } }, { upsert: true }); break;
      case 'pengurus': {
        if (!['ketua', 'bendahara', 'sekretaris'].includes(b.id)) throw new Error('Jabatan tidak valid');
        const s = { type: 'pengurus', nama: txt(b.nama) || 'Belum diisi' };
        if (b.foto) Object.assign(s, await photo(b.id, b.foto));
        await it.updateOne({ _id: b.id }, { $set: s }, { upsert: true }); break;
      }
      case 'addAnggota': case 'addKenangan': {
        const id = crypto.randomUUID(), k = b.action === 'addAnggota';
        const s = { type: k ? 'anggota' : 'kenangan', createdAt: Date.now() };
        if (k) { s.nama = txt(b.nama); if (!s.nama) throw new Error('Nama wajib diisi'); } else { s.judul = txt(b.judul, 60); s.caption = txt(b.caption, 300); }
        if (b.foto) Object.assign(s, await photo(id, b.foto)); else if (!k) throw new Error('Foto wajib dipilih');
        await it.insertOne({ _id: id, ...s }); break;
      }
      case 'editAnggota': {
        const s = { nama: txt(b.nama) };
        if (!s.nama) throw new Error('Nama wajib diisi');
        if (b.foto) Object.assign(s, await photo(String(b.id), b.foto));
        await it.updateOne({ _id: String(b.id), type: 'anggota' }, { $set: s }); break;
      }
      case 'editKenangan': {
        const s = { judul: txt(b.judul, 60), caption: txt(b.caption, 300) };
        if (b.foto) Object.assign(s, await photo(String(b.id), b.foto));
        await it.updateOne({ _id: String(b.id), type: 'kenangan' }, { $set: s }); break;
      }
      case 'del':
        await it.deleteOne({ _id: String(b.id), type: { $in: ['anggota', 'kenangan'] } });
        await ph.deleteOne({ _id: String(b.id) }); break;
      default: return res.status(400).json({ error: 'Aksi tidak dikenal' });
    }
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
};
