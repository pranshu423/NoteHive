import express from 'express';
import { getNotifications, alertUser } from '../controllers/notificationController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.get('/', protect, getNotifications);
router.post('/alert', protect, alertUser);

export default router;
