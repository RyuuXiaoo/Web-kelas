const crypto = require('crypto');
const db = require('../lib/db');
const U = process.env.ADMIN_USER || 'aksarunica', P = process.env.ADMIN_PASS || 'aksarunica';
const TOKEN = crypto.createHash('sha256').update(U + ':' + P + ':' + (process.env.ADMIN_SECRET || 'kelas')).digest('hex');
const txt = (s, n = 80) => String(s || '').trim().slice(0, n);
const num = (v, lo, hi, d) => { v = parseFloat(v); return isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v * 10) / 10)) : d; };
const pos = b => ({ x: num(b.x, 0, 100, 50), y: num(b.y, 0, 100, 50), z: num(b.z, 1, 3, 1) });
const handle = (v, hosts, label) => {
  v = String(v || '').trim(); if (!v) return '';
  const m = v.match(/^(?:https?:\/\/)?(?:[\w-]+\.)*([\w-]+\.[a-z]{2,})\/(.*)$/i);
  if (m) { if (!hosts.includes(m[1].toLowerCase())) throw new Error('Link ' + label + ' tidak valid'); v = m[2]; }
  v = v.split(/[/?#]/)[0].replace(/^@/, '');
  if (!/^[\w.]{1,40}$/.test(v)) throw new Error('Username ' + label + ' tidak valid');
  return v;
};
const sosmed = b => ({ ig: handle(b.ig, ['instagram.com', 'instagr.am'], 'Instagram'), tt: handle(b.tt, ['tiktok.com'], 'TikTok') });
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
        if (b.x !== undefined) Object.assign(s, pos(b));
        if (b.foto) Object.assign(s, await photo(b.id, b.foto));
        await it.updateOne({ _id: b.id }, { $set: s }, { upsert: true }); break;
      }
      case 'delPengurus': {
        if (!['ketua', 'bendahara', 'sekretaris'].includes(b.id)) throw new Error('Jabatan tidak valid');
        await it.updateOne({ _id: b.id }, { $set: { type: 'pengurus', nama: 'Belum diisi', foto: false, x: 50, y: 50, z: 1, v: Date.now() } }, { upsert: true });
        await ph.deleteOne({ _id: b.id });
        break;
      }
      case 'addAnggota': case 'addKenangan': {
        const id = crypto.randomUUID(), k = b.action === 'addAnggota';
        const s = { type: k ? 'anggota' : 'kenangan', createdAt: Date.now() };
        if (k) { s.nama = txt(b.nama); if (!s.nama) throw new Error('Nama wajib diisi'); Object.assign(s, sosmed(b), pos(b)); } else { s.judul = txt(b.judul, 60); s.caption = txt(b.caption, 300); }
        if (b.foto) Object.assign(s, await photo(id, b.foto)); else if (!k) throw new Error('Foto wajib dipilih');
        await it.insertOne({ _id: id, ...s }); break;
      }
      case 'editAnggota': {
        const s = { nama: txt(b.nama), ...sosmed(b), ...pos(b) };
        if (!s.nama) throw new Error('Nama wajib diisi');
        if (b.foto) Object.assign(s, await photo(String(b.id), b.foto));
        await it.updateOne({ _id: String(b.id), type: 'anggota' }, { $set: s }); break;
      }
      case 'editKenangan': {
        const s = { judul: txt(b.judul, 60), caption: txt(b.caption, 300), ...(b.x !== undefined ? pos(b) : {}) };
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
