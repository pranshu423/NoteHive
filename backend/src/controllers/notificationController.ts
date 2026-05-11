import { Response } from 'express';
import Notification from '../models/Notification';
import { AuthRequest } from '../middleware/authMiddleware';
import { io } from '../index';

export const getNotifications = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const notifications = await Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(5);
    res.json(notifications);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const createNotification = async (userId: string, message: string) => {
  try {
    const notif = await Notification.create({ userId, message });
    io.to(userId).emit('notification', message);
    return notif;
  } catch (e) {
    console.error('Error creating notification', e);
  }
};

export const alertUser = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const { memberId, memberName } = req.body;
    if (!memberId) return res.status(400).json({ message: 'memberId is required' });
    const message = `⚡ ${req.user.name} is urging ${memberName || 'you'} to finish assigned topics before the deadline!`;
    const notif = await Notification.create({ userId: memberId, message });
    io.to(memberId).emit('notification', message);
    res.json(notif);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
