import mongoose from 'mongoose';

const entrySchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, 'Judul wajib diisi'],
            trim: true,
            maxlength: [120, 'Judul maksimal 120 karakter']
        },
        category: {
            type: String,
            required: [true, 'Kategori wajib dipilih'],
            enum: {
                values: ['Movie', 'Game', 'Cafe'],
                message: 'Kategori harus Movie, Game, atau Cafe'
            }
        },
        status: {
            type: String,
            enum: {
                values: ['wishlist', 'done'],
                message: 'Status harus wishlist atau done'
            },
            default: 'wishlist'
        },
        rating: {
            type: Number,
            min: [1, 'Rating minimal 1'],
            max: [5, 'Rating maksimal 5'],
            default: null
        },
        review: {
            type: String,
            trim: true,
            default: '',
            maxlength: [1000, 'Review maksimal 1000 karakter']
        },
        imageUrl: {
            type: String,
            trim: true,
            default: '',
            maxlength: [500, 'URL gambar maksimal 500 karakter']
        },
        meta: {
            highlight: {
                type: String,
                trim: true,
                default: '',
                maxlength: [100, 'Info lokasi/platform maksimal 100 karakter']
            },
            tags: {
                type: [String],
                default: []
            }
        }
    },
    {
        timestamps: true
    }
);

const Entry = mongoose.model('Entry', entrySchema);

export default Entry;
