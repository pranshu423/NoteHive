import express from 'express';
import { createGroup, getGroups, joinGroup } from '../controllers/groupController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.post('/', protect, createGroup);
router.get('/', protect, getGroups);
router.post('/:id/join', protect, joinGroup);

export default router;
