import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import Entry from './models/Entry.js';

const sampleEntries = [
    {
        title: 'Dune: Part Two',
        category: 'Movie',
        status: 'done',
        rating: 5,
        review: 'Sinematografi dan scoring suaranya luar biasa, wajib tonton ulang di layar besar.',
        imageUrl: 'https://m.media-amazon.com/images/M/MV5BNTc0YmQxMjEtODI5MC00NjFiLTlkMWUtOGQ5NjFmYWUyZGJhXkEyXkFqcGc@._V1_.jpg',
        meta: {
            highlight: 'Bioskop / HBO Max',
            tags: ['Sci-Fi', 'Adventure', 'Epic']
        }
    },
    {
        title: 'Severance',
        category: 'Movie',
        status: 'wishlist',
        rating: null,
        review: 'Masuk daftar tonton weekend ini setelah beres tugas.',
        imageUrl: 'https://m.media-amazon.com/images/M/MV5BZDI5YzJhODQtMzQyNy00YWNmLWIxMjUtNDBjNjA5YWRjMzExXkEyXkFqcGc@._V1_.jpg',
        meta: {
            highlight: 'Apple TV+',
            tags: ['Mystery', 'Thriller', 'Series']
        }
    },
    {
        title: 'Hollow Knight',
        category: 'Game',
        status: 'done',
        rating: 5,
        review: 'Boss fight menantang tapi eksplorasi map-nya bikin lupa waktu.',
        imageUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/367520/fba7289f4c7e90ae9c0caa87e4225f3f9111d7dd/capsule_231x87.jpg?t=1776125684',
        meta: {
            highlight: 'PC (Steam)',
            tags: ['Metroidvania', 'Indie', '2D']
        }
    },
    {
        title: 'ELDEN RING',
        category: 'Game',
        status: 'wishlist',
        rating: null,
        review: 'Tertarik eksplorasi open-world dan boss design-nya.',
        imageUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/capsule_231x87.jpg?t=1790290043',
        meta: {
            highlight: 'PC (Steam)',
            tags: ['Action RPG', 'Open World', 'Soulslike']
        }
    },
    {
        title: 'Kopi Nalar',
        category: 'Cafe',
        status: 'done',
        rating: 4,
        review: 'Nyaman buat nugas sore, colokan aman di hampir semua meja indoor.',
        imageUrl: '/images/cafes/cafe-1.jpg',
        meta: {
            highlight: 'Margonda, Depok',
            tags: ['WiFi Kencang', 'Banyak Colokan', 'Indoor AC']
        }
    },
    {
        title: 'Kala Senja Coffee & Space',
        category: 'Cafe',
        status: 'wishlist',
        rating: null,
        review: 'Rekomendasi teman sekelas, katanya ruang meeting-nya enak buat kerja kelompok.',
        imageUrl: '/images/cafes/cafe-3.jpg',
        meta: {
            highlight: 'Kemang, Jakarta Selatan',
            tags: ['Quiet Space', 'Outdoor', '25k-50k']
        }
    }
];

const runSeed = async () => {
    try {
        await connectDB();
        const force = process.argv.includes('--force');
        const existingCount = await Entry.countDocuments();

        if (existingCount > 0 && !force) {
            console.log(`Database sudah memiliki ${existingCount} data. Gunakan "npm run seed -- --force" jika ingin reset data contoh.`);
            return;
        }

        if (force) {
            await Entry.deleteMany({});
        }

        await Entry.insertMany(sampleEntries);
        console.log(`Berhasil menambahkan ${sampleEntries.length} data contoh (Movie, Game, Cafe).`);
    } catch (error) {
        console.error('Seed gagal:', error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

runSeed();
