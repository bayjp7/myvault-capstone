import mongoose from 'mongoose';

/**
 * Menghubungkan aplikasi Express ke database MongoDB menggunakan Mongoose.
 */
export const connectDB = async () => {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/myvault_db';
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB terhubung: ${conn.connection.host}/${conn.connection.name}`);
};
