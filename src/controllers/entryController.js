import mongoose from 'mongoose';
import Entry from '../models/Entry.js';
import { findBestCoverImage } from './lookupController.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeTags = (rawTags) => {
    const list = Array.isArray(rawTags)
        ? rawTags
        : typeof rawTags === 'string'
            ? rawTags.split(',')
            : [];

    return [...new Set(list.map((tag) => String(tag).trim()).filter(Boolean))];
};

const normalizeImageUrl = (rawUrl) => {
    if (typeof rawUrl !== 'string') return '';
    const trimmed = rawUrl.trim();
    if (!trimmed) return '';
    if (!/^(https?:\/\/|\/images\/)/i.test(trimmed)) {
        const err = new Error('URL gambar harus diawali http://, https://, atau /images/');
        err.statusCode = 400;
        throw err;
    }
    return trimmed;
};

const normalizePayload = (body) => {
    const status = body.status === 'done' ? 'done' : 'wishlist';
    const rawRating = body.rating;
    let rating = null;

    if (rawRating !== undefined && rawRating !== null && rawRating !== '') {
        const parsed = Number(rawRating);
        if (!Number.isFinite(parsed) || parsed < 1 || parsed > 5) {
            const err = new Error('Rating harus berupa angka antara 1 sampai 5');
            err.statusCode = 400;
            throw err;
        }
        rating = Math.round(parsed);
    }

    // Jika status masih wishlist, rating tetap diperbolehkan null kecuali user sengaja isi
    return {
        title: typeof body.title === 'string' ? body.title.trim() : body.title,
        category: body.category,
        status,
        rating,
        review: typeof body.review === 'string' ? body.review.trim() : '',
        imageUrl: normalizeImageUrl(body.imageUrl),
        meta: {
            highlight: typeof body.meta?.highlight === 'string'
                ? body.meta.highlight.trim()
                : typeof body.highlight === 'string'
                    ? body.highlight.trim()
                    : '',
            tags: normalizeTags(body.meta?.tags ?? body.tags)
        }
    };
};

const handleControllerError = (res, error) => {
    if (error.statusCode) {
        return res.status(error.statusCode).json({ message: error.message });
    }
    if (error instanceof mongoose.Error.ValidationError) {
        const messages = Object.values(error.errors).map((e) => e.message);
        return res.status(400).json({ message: messages.join(', ') });
    }
    if (error instanceof mongoose.Error.CastError) {
        return res.status(400).json({ message: 'Format ID tidak valid' });
    }
    console.error('Server error:', error);
    return res.status(500).json({ message: 'Internal Server Error' });
};

/**
 * GET /api/entries - Ambil daftar data dengan filter opsional + ringkasan statistik global.
 */
export const getEntries = async (req, res) => {
    try {
        const { category, status, search } = req.query;
        const filter = {};

        if (category && ['Movie', 'Game', 'Cafe'].includes(category)) {
            filter.category = category;
        }
        if (status && ['wishlist', 'done'].includes(status)) {
            filter.status = status;
        }
        if (search && search.trim()) {
            const regex = new RegExp(escapeRegex(search.trim()), 'i');
            filter.$or = [
                { title: regex },
                { review: regex },
                { 'meta.highlight': regex },
                { 'meta.tags': regex }
            ];
        }

        const [entries, allEntries] = await Promise.all([
            Entry.find(filter).sort({ updatedAt: -1 }),
            Entry.find({}, 'status rating')
        ]);

        const ratedEntries = allEntries.filter((item) => typeof item.rating === 'number');
        const avgRating = ratedEntries.length > 0
            ? Number((ratedEntries.reduce((sum, item) => sum + item.rating, 0) / ratedEntries.length).toFixed(1))
            : 0;

        const stats = {
            total: allEntries.length,
            wishlist: allEntries.filter((item) => item.status === 'wishlist').length,
            done: allEntries.filter((item) => item.status === 'done').length,
            avgRating
        };

        return res.status(200).json({ data: entries, stats });
    } catch (error) {
        return handleControllerError(res, error);
    }
};

/**
 * GET /api/entries/:id - Ambil satu data berdasarkan ID.
 */
export const getEntryById = async (req, res) => {
    try {
        const entry = await Entry.findById(req.params.id);
        if (!entry) {
            return res.status(404).json({ message: 'Data tidak ditemukan' });
        }
        return res.status(200).json({ data: entry });
    } catch (error) {
        return handleControllerError(res, error);
    }
};

/**
 * POST /api/entries - Tambah data wishlist/review baru.
 */
export const createEntry = async (req, res) => {
    try {
        const payload = normalizePayload(req.body);
        if (!payload.imageUrl && !req.body.skipAutoImage && ['Movie', 'Game', 'Cafe'].includes(payload.category)) {
            payload.imageUrl = await findBestCoverImage(payload.category, payload.title);
        }
        const created = await Entry.create(payload);
        return res.status(201).json({
            message: 'Data berhasil ditambahkan',
            data: created
        });
    } catch (error) {
        return handleControllerError(res, error);
    }
};

/**
 * PUT /api/entries/:id - Perbarui seluruh/sebagian data item.
 */
export const updateEntry = async (req, res) => {
    try {
        const payload = normalizePayload(req.body);
        if (!payload.imageUrl && !req.body.skipAutoImage && ['Movie', 'Game', 'Cafe'].includes(payload.category)) {
            payload.imageUrl = await findBestCoverImage(payload.category, payload.title);
        }
        const updated = await Entry.findByIdAndUpdate(
            req.params.id,
            payload,
            { new: true, runValidators: true }
        );

        if (!updated) {
            return res.status(404).json({ message: 'Data tidak ditemukan' });
        }

        return res.status(200).json({
            message: 'Data berhasil diperbarui',
            data: updated
        });
    } catch (error) {
        return handleControllerError(res, error);
    }
};

/**
 * DELETE /api/entries/:id - Hapus data berdasarkan ID.
 */
export const deleteEntry = async (req, res) => {
    try {
        const deleted = await Entry.findByIdAndDelete(req.params.id);
        if (!deleted) {
            return res.status(404).json({ message: 'Data tidak ditemukan' });
        }
        return res.status(200).json({
            message: 'Data berhasil dihapus',
            deletedId: deleted._id
        });
    } catch (error) {
        return handleControllerError(res, error);
    }
};
