import dotenv from 'dotenv';

// Membaca konfigurasi sebelum mengimpor koneksi database.
dotenv.config();

const [{ default: app }, { default: db }] = await Promise.all([
  import('./app.js'),
  import('./config/database.js')
]);

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  try {
    // Memastikan koneksi MySQL berhasil.
    const [rows] = await db.execute(
      'SELECT DATABASE() AS databaseName'
    );

    console.log('MySQL berhasil terhubung.');
    console.log('Database:', rows[0].databaseName);

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Express server berjalan di port ${PORT}.`);
      console.log(`API: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error('Gagal menjalankan server.');
    console.error('Detail:', error.message);

    process.exit(1);
  }
}

startServer();