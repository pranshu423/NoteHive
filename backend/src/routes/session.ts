import express from 'express';
import multer from 'multer';
import { createPlannerSession, getSessionsByGroup, deleteSessionsByGroup, updateSessionTopics } from '../controllers/sessionController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/plan', protect, upload.single('file'), createPlannerSession);
router.get('/group/:groupId', protect, getSessionsByGroup);
router.delete('/group/:groupId', protect, deleteSessionsByGroup);
router.put('/group/:groupId', protect, updateSessionTopics);

export default router;
