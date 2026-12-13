# RitmeKos — catatan deployment Railway

## Arsitektur

Satu service Node.js menjalankan Express, menyajikan hasil build React/Vite dari `dist`, dan menyediakan API pada origin yang sama. Database berada pada service MySQL Railway yang sudah dibuat.

## Pengaturan service aplikasi

- Root directory: `/` (root repository)
- Builder: Railpack (default)
- Build command: `npm run build`
- Start command: `npm start`
- Healthcheck path: `/api/health`

`npm install` pada root menjalankan `postinstall` untuk memasang dependency backend di folder `server/`.

## Variables pada service aplikasi

Buat variable berikut pada tab Variables service aplikasi. Nilai database harus berupa reference variables ke service MySQL bernama `MySQL`:

```text
NODE_ENV=production
DB_HOST=${{MySQL.MYSQLHOST}}
DB_PORT=${{MySQL.MYSQLPORT}}
DB_NAME=${{MySQL.MYSQLDATABASE}}
DB_USER=${{MySQL.MYSQLUSER}}
DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}
SESSION_SECRET=<buat nilai acak panjang sendiri>
```

Jangan menambahkan `VITE_API_BASE_URL`; frontend dan API menggunakan origin yang sama. `PORT` disediakan otomatis oleh Railway. `DB_SSL` tidak perlu ditambahkan untuk koneksi private Railway.

Untuk membuat SESSION_SECRET di PowerShell:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Salin hasilnya langsung ke variable `SESSION_SECRET` pada Railway dan jangan bagikan nilainya.

## Catatan

- File `.env` tidak boleh di-commit ke GitHub.
- Database `railway` sudah diimpor secara terpisah; file SQL tidak perlu dijalankan ulang saat deploy aplikasi.
- Pastikan service MySQL dan service aplikasi berada dalam project dan environment Railway yang sama agar reference variables dan private networking dapat digunakan.
