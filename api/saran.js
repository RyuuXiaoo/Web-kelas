const multer = require('multer');
const nodemailer = require('nodemailer');
const axios = require('axios');

// Vercel membatasi body request 4.5 MB, jadi batas file dibuat 4 MB
const MAX_FILE = 4 * 1024 * 1024;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE }
});

// Semua rahasia diambil dari Environment Variables Vercel (bukan ditulis di kode)
const CHIBI_MASCOT_URL = process.env.CHIBI_MASCOT_URL || 'https://files.catbox.moe/yj7q62.png';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'alfatharraby5@gmail.com';
const ALLOWED_SUBJECTS = ['Saran dan kritik', 'Request untuk masukan lagu/foto'];

function esc(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function fmtWib(d = new Date()) {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    }).format(d) + ' WIB';
  } catch (_) {
    return d.toISOString();
  }
}

function runSingleFile(req, res) {
  return new Promise((resolve, reject) => {
    upload.single('media')(req, res, err => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') return reject(new Error('Ukuran foto/media maksimal 4 MB'));
        return reject(new Error(err.message || 'Gagal membaca file media'));
      }
      resolve();
    });
  });
}

async function sendEmail({ subject, pesan, pengirim, file }) {
  const waktu = fmtWib(new Date());
  const textBody = [
    'Pesan Baru dari Kotak Saran Web Kelas',
    'Subjek: ' + subject,
    'Tujuan: ' + ADMIN_EMAIL,
    pengirim ? 'Pengirim: ' + pengirim : null,
    'Waktu: ' + waktu,
    '',
    'Isi Pesan:',
    pesan
  ].filter(Boolean).join('\n');

  const attachmentMeta = file ? {
    filename: file.originalname || 'lampiran',
    mimetype: file.mimetype || 'application/octet-stream',
    base64: file.buffer.toString('base64')
  } : null;

  const htmlBody = `
    <div style="font-family:'Trebuchet MS','Segoe UI',Arial,sans-serif;max-width:520px;margin:0 auto;background:#ffffff;border:3px solid #16102b;box-shadow:6px 6px 0 #16102b;border-radius:16px;overflow:hidden;">
      <div style="background:#c6ff3d;border-bottom:3px solid #16102b;padding:14px 18px;">
        <span style="display:inline-block;background:#ffd23f;border:2px solid #16102b;border-radius:999px;padding:2px 10px;font-size:11px;font-weight:800;">KOTAK SARAN</span>
        <div style="font-size:19px;font-weight:900;color:#16102b;margin-top:6px;">${esc(subject)}</div>
      </div>
      <div style="padding:18px;color:#16102b;font-size:14px;line-height:1.6;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin-bottom:12px;">
          <tr>
            <td valign="top" style="padding-right:10px;">
              <div style="background:#f3efff;border:2px solid #16102b;border-radius:10px;padding:10px 12px;font-size:13px;">
                <div><b>Email Admin Tujuan:</b> ${esc(ADMIN_EMAIL)}</div>
                ${pengirim ? `<div><b>Pengirim:</b> ${esc(pengirim)}</div>` : ''}
                <div><b>Waktu Kirim:</b> ${esc(waktu)}</div>
              </div>
            </td>
            <td valign="top" align="center" width="76">
              <img src="${esc(CHIBI_MASCOT_URL)}" alt="Mascot" width="68" height="68" style="display:block;width:68px;height:68px;object-fit:cover;border-radius:10px;border:2px solid #16102b;" />
            </td>
          </tr>
        </table>
        <div style="font-weight:700;margin-bottom:6px;">Isi Pesan:</div>
        <div style="white-space:pre-line;background:#fff;border:2px solid #16102b;border-radius:10px;padding:12px;">${esc(pesan)}</div>
        ${file ? `<div style="margin-top:12px;font-size:12px;color:#5f5877;">Lampiran media: <b>${esc(file.originalname || 'media')}</b> (${Math.max(1, Math.round(file.size / 1024))} KB)</div>` : ''}
      </div>
    </div>`;

  const webhookUrl = String(process.env.WEBHOOK_MAIL_URL || '').trim();
  const secret = String(process.env.WEBHOOK_MAIL_SECRET || '');
  const senderName = String(process.env.WEBHOOK_SENDER_NAME || 'Web Kelas');
  const smtpUser = process.env.EMAIL_USER || process.env.GMAIL_USER;
  const smtpPass = process.env.EMAIL_PASS || process.env.GMAIL_APP_PASSWORD;

  if (!webhookUrl && !(smtpUser && smtpPass)) {
    throw new Error('Email server belum diatur: isi WEBHOOK_MAIL_URL & WEBHOOK_MAIL_SECRET (atau EMAIL_USER & EMAIL_PASS) di Environment Variables Vercel');
  }

  // 1) Webhook Google Apps Script (sama seperti kotopup)
  if (webhookUrl) {
    const payload = {
      secret, token: secret, key: secret,
      to: ADMIN_EMAIL, email: ADMIN_EMAIL,
      subject: `[Kotak Saran] ${subject}`,
      html: htmlBody, text: textBody, senderName,
      chibiUrl: CHIBI_MASCOT_URL, chibi_url: CHIBI_MASCOT_URL, avatarUrl: CHIBI_MASCOT_URL,
      attachment: attachmentMeta
    };
    try {
      const resp = await axios.post(webhookUrl, payload, {
        timeout: 20000,
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
        headers: {
          'Content-Type': 'application/json',
          ...(secret ? { 'x-webhook-secret': secret, Authorization: `Bearer ${secret}` } : {})
        }
      });
      if (resp && resp.data && typeof resp.data === 'object' && resp.data.success === false) {
        throw new Error(resp.data.message || resp.data.error || 'Webhook mengembalikan success:false');
      }
      return;
    } catch (axErr) {
      // kalau SMTP tersedia, coba lewat SMTP sebagai cadangan
      if (!(smtpUser && smtpPass)) throw new Error(friendlyMailError(axErr));
      console.error('Webhook gagal, mencoba SMTP:', axErr?.message || axErr);
    }
  }

  // 2) Cadangan: SMTP Gmail (App Password)
  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com', port: 587, secure: false, requireTLS: true,
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
      auth: { user: smtpUser, pass: smtpPass }
    });
    await transporter.sendMail({
      from: `"${senderName}" <${smtpUser}>`,
      to: ADMIN_EMAIL,
      subject: `[Kotak Saran] ${subject}`,
      html: htmlBody,
      text: textBody,
      attachments: file ? [{ filename: file.originalname || 'lampiran', content: file.buffer, contentType: file.mimetype }] : []
    });
  } catch (smtpErr) {
    throw new Error(friendlyMailError(smtpErr));
  }
}

function friendlyMailError(err) {
  const code = err && err.code;
  const status = err && err.response && err.response.status;
  const text = (err && err.message) || '';
  if (status === 401 || status === 403 || /secret|unauthorized|forbidden/i.test(text)) {
    return 'Webhook ditolak: cek WEBHOOK_MAIL_SECRET atau izin deploy Apps Script (Who has access: Anyone)';
  }
  if (code === 'EAUTH' || /Invalid login|Username and Password|535/i.test(text)) {
    return 'Login Gmail ditolak: cek EMAIL_USER dan EMAIL_PASS (App Password)';
  }
  if (['ETIMEDOUT', 'ECONNABORTED', 'ESOCKET', 'ECONNECTION', 'ECONNREFUSED', 'ENOTFOUND'].includes(code)) {
    return 'Gagal terhubung ke server email/webhook, coba lagi sebentar lagi';
  }
  return 'Gagal mengirim email: ' + (status ? 'HTTP ' + status : (code || text || 'error tidak diketahui'));
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    await runSingleFile(req, res);
    const b = req.body || {};
    const subject = String(b.subject || '').trim();
    const pesan = String(b.pesan || '').trim();
    const pengirim = String(b.pengirim || '').trim().slice(0, 80);

    if (!ALLOWED_SUBJECTS.includes(subject)) {
      return res.status(400).json({ error: 'Pilih subjek yang valid (Saran dan kritik atau Request untuk masukan lagu/foto)' });
    }
    if (!pesan) {
      return res.status(400).json({ error: 'Isi pesan wajib diisi' });
    }

    await sendEmail({ subject, pesan, pengirim, file: req.file });
    return res.json({ ok: true, message: `Pesan terkirim ke Gmail admin (${ADMIN_EMAIL})` });
  } catch (e) {
    console.error('Error /api/saran:', e?.message || e);
    return res.status(400).json({ error: e?.message || 'Gagal mengirim pesan ke Gmail admin' });
  }
};

// Wajib: matikan body parser bawaan Vercel supaya multer bisa membaca multipart/form-data
module.exports.config = { api: { bodyParser: false } };
