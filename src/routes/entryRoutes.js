import { Router } from 'express';
import {
    getEntries,
    getEntryById,
    createEntry,
    updateEntry,
    deleteEntry
} from '../controllers/entryController.js';

const router = Router();

router.get('/', getEntries);
router.get('/:id', getEntryById);
router.post('/', createEntry);
router.put('/:id', updateEntry);
router.delete('/:id', deleteEntry);

export default router;
