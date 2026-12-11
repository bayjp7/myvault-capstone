import { Router } from 'express';
import { lookupMedia } from '../controllers/lookupController.js';

const router = Router();

router.get('/', lookupMedia);

export default router;
