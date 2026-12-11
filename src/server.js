import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB } from './config/db.js';
import entryRoutes from './routes/entryRoutes.js';
import lookupRoutes from './routes/lookupRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware bawaan untuk parsing JSON & menyajikan frontend vanilla
app.use(express.json());
app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});
app.use(express.static(path.join(__dirname, '../public')));

// Routes REST API
app.use('/api/entries', entryRoutes);
app.use('/api/lookup', lookupRoutes);

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'MyVault API berjalan normal' });
});

app.use('/api', (req, res) => {
    res.status(404).json({ message: 'Endpoint API tidak ditemukan' });
});

// Jalankan server setelah koneksi MongoDB siap
const startServer = async () => {
    try {
        await connectDB();
        app.listen(PORT, () => {
            console.log(`Server berjalan di http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Gagal menjalankan server:', error.message);
        process.exit(1);
    }
};

startServer();
