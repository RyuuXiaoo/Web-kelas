const db = require('../lib/db');
module.exports = async (req, res) => {
  try {
    const d = await db();
    const items = await d.collection('items').find({}).toArray();
    const m = i => ({ id: i._id, nama: i.nama, judul: i.judul || '', caption: i.caption || '', foto: !!i.foto, v: i.v || 0, ig: i.ig || '', tt: i.tt || '', x: i.x ?? 50, y: i.y ?? 50, z: i.z || 1 });
    const st = items.find(i => i._id === 'settings') || {};
    const allPengurus = ['ketua', 'bendahara', 'sekretaris'].map(k => m({ ...(items.find(x => x._id === k) || { nama: '' }), _id: k }));
    const activePengurus = allPengurus.filter(p => (p.nama && p.nama.trim() && p.nama.trim().toLowerCase() !== 'belum diisi') || p.foto);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      settings: { kelas: st.kelas || 'Kelas Kita', sub: st.sub || 'Angkatan 2024', intro: st.intro || 'Satu kelas, banyak cerita. Kenali teman-temanmu dan lihat kembali momen yang pernah kita lewati bersama.' },
      pengurus: activePengurus,
      adminPengurus: ['ketua', 'bendahara', 'sekretaris'].map(k => m({ ...(items.find(x => x._id === k) || { nama: 'Belum diisi' }), _id: k })),
      anggota: items.filter(i => i.type === 'anggota').map(m).sort((a, b) => a.nama.localeCompare(b.nama, 'id')),
      kenangan: items.filter(i => i.type === 'kenangan').sort((a, b) => b.createdAt - a.createdAt).map(m)
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
};
