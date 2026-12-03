CARA DEPLOY (VERCEL + MONGODB)
1. Buat database gratis di mongodb.com/atlas -> Create cluster (M0 Free).
   - Database Access: buat user + password.
   - Network Access: Add IP Address -> 0.0.0.0/0 (Allow from anywhere).
   - Connect -> Drivers -> salin connection string (mongodb+srv://...).
2. Upload folder ini ke GitHub, lalu di vercel.com: Add New > Project > pilih repo.
   (Atau jalankan "vercel" dari terminal di folder ini.)
3. Sebelum Deploy, isi Environment Variables:
   MONGODB_URI = connection string dari langkah 1 (ganti <password>)
   Opsional: ADMIN_USER, ADMIN_PASS (default: akasrunica), ADMIN_SECRET (teks acak bebas)
4. Deploy. Admin ada di /admin
STRUKTUR: / (beranda) | /anggota | /kenangan | /admin | /api (backend)
