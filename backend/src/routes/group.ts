import express from 'express';
import { createGroup, getGroups, joinGroup, deleteGroup } from '../controllers/groupController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.post('/', protect, createGroup);
router.get('/', protect, getGroups);
router.post('/:id/join', protect, joinGroup);
router.delete('/:id', protect, deleteGroup);

export default router;
