import { Response } from 'express';
import Group from '../models/Group';
import StudySession from '../models/Session';
import { AuthRequest } from '../middleware/authMiddleware';
import { createNotification } from './notificationController';

export const createGroup = async (req: AuthRequest, res: Response) => {
  const { name, description, tags } = req.body;
  
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

  try {
    const meetId = Math.random().toString(36).substring(2, 5) + '-' + Math.random().toString(36).substring(2, 6) + '-' + Math.random().toString(36).substring(2, 5);
    const group = await Group.create({
      name,
      description,
      tags,
      createdBy: req.user._id,
      members: [req.user._id],
      admins: [req.user._id],
      meetLink: `https://meet.google.com/${meetId}`,
    });

    const populatedGroup = await Group.findById(group._id).populate('members', 'name avatar').populate('createdBy', 'name');

    import('../index').then(({ io }) => {
        io.emit('group_created', populatedGroup);
    });

    await createNotification(req.user._id.toString(), `Created a new hub: ${name}`);

    res.status(201).json(populatedGroup);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const getGroups = async (req: AuthRequest, res: Response) => {
  try {
    const groups = await Group.find().sort({ createdAt: -1 }).populate('members', 'name avatar').populate('createdBy', 'name');
    res.json(groups);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const joinGroup = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

  try {
    const group = await Group.findById(id);
    if (!group) {
      res.status(404).json({ message: 'Group not found' });
      return;
    }

    if (!group.members.includes(req.user._id as any)) {
      group.members.push(req.user._id as any);
      await group.save();
    }

    const populatedGroup = await Group.findById(id).populate('members', 'name avatar').populate('createdBy', 'name');

    import('../index').then(({ io }) => {
        io.emit('group_updated', populatedGroup);
    });

    res.json(populatedGroup);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteGroup = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

  try {
    const group = await Group.findById(id);
    if (!group) {
      res.status(404).json({ message: 'Group not found' });
      return;
    }

    const isAdmin = group.admins.some(adminId => adminId.toString() === req.user?._id.toString()) || group.createdBy.toString() === req.user?._id.toString();
    if (!isAdmin) {
      return res.status(403).json({ message: 'Forbidden: Only group admins or creators can delete the hub.' });
    }

    await StudySession.deleteMany({ groupId: id });
    await group.deleteOne();

    import('../index').then(({ io }) => {
        io.emit('group_deleted', id);
    });

    await createNotification(req.user._id.toString(), `Deleted hub: ${group.name}`);
    res.json({ message: 'Group deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
