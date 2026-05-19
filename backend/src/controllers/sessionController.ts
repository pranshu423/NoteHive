import { Response } from 'express';
import StudySession from '../models/Session';
import Group from '../models/Group';
import User from '../models/User';
import { AuthRequest } from '../middleware/authMiddleware';
import mongoose from 'mongoose';
import { createNotification } from './notificationController';
import { io } from '../index';
import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

export const createPlannerSession = async (req: AuthRequest | any, res: Response) => {
  let { groupId, syllabusText } = req.body;
  
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

  try {
    if (req.file) {
      if (req.file.mimetype === 'application/pdf') {
        const pdfParse = require('pdf-parse');
        const data = await pdfParse(req.file.buffer);
        syllabusText = data.text;
      } else {
        syllabusText = req.file.buffer.toString('utf-8');
      }
    }
    
    let group = null;
    if (groupId && groupId !== 'global_sync' && mongoose.Types.ObjectId.isValid(groupId)) {
      group = await Group.findById(groupId);
      if (!group) return res.status(404).json({ message: 'Group not found' });
    }

    // Delete ALL previous sessions for this group by this user before creating a new one
    if (groupId && mongoose.Types.ObjectId.isValid(groupId)) {
      await StudySession.deleteMany({ groupId, createdBy: req.user._id });
    }

    let parsedTopics: any[] = [];
    
    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'dummy_for_now' && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here') {
      const gRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            role: 'user',
            parts: [{ text: `You are an AI that structures study syllabuses. Output a JSON array of objects with { title: string, description: string, priority: "HIGH" | "MEDIUM" | "LOW" | "CRUCIAL" }.\n\nHere is the syllabus content:\n${syllabusText}` }]
          }],
          generationConfig: {
             responseMimeType: "application/json"
          }
        })
      });
      
      const data = await gRes.json();
      console.log('[AI] Gemini response status:', gRes.status);
      
      let aiContent = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      
      if (aiContent) {
        aiContent = aiContent.trim();
        if (aiContent.startsWith('```')) {
          aiContent = aiContent.replace(/^```(json)?\n?/, '').replace(/\n?```$/, '').trim();
        }
        try {
          const parsed = JSON.parse(aiContent);
          parsedTopics = parsed.topics || parsed;
        } catch (parseErr) {
          console.error('[AI] JSON parse error:', parseErr);
        }
      }
      
      // Update user mastery data from AI topics
      if (Array.isArray(parsedTopics) && parsedTopics.length > 0) {
        const newTopicsCount = parsedTopics.length;
        const newMastery = parsedTopics.slice(0, 5).map((t: any) => ({
          subject: String(t.title).substring(0, 30),
          A: Math.floor(Math.random() * 40) + 30,
          fullMark: 100
        }));
        
        try {
          const userDoc = await User.findById(req.user._id);
          if (userDoc) {
            userDoc.velocity = Math.min(100, (userDoc.velocity || 0) + newTopicsCount * 5);
            userDoc.velocityData = [{ 
              day: new Date().toLocaleDateString('en-US', {weekday:'short'}), 
              value: Math.min(100, (newTopicsCount * 12) + 30) 
            }];
            userDoc.masteryData = newMastery as any;
            await userDoc.save();
            console.log('[DB] User mastery updated:', userDoc.masteryData);
          }
        } catch (saveErr) {
          console.error('[DB] Error saving user mastery:', saveErr);
        }
      }
    } else {
      parsedTopics = [
        { title: 'Quantum Mechanics: Wave-Particle Duality', description: 'Modules 4.1 through 4.5.', priority: 'HIGH' },
        { title: 'Statistical Thermodynamics', description: 'Reviewing Boltzmann distribution.', priority: 'MEDIUM' },
        { title: 'Electromagnetic Field Theory', description: 'Maxwell equations', priority: 'CRUCIAL' }
      ];
    }

    const session = await StudySession.create({
      groupId: mongoose.Types.ObjectId.isValid(groupId) ? groupId : undefined,
      syllabusContext: syllabusText,
      topics: parsedTopics,
      createdBy: req.user._id,
      masteryProjection: 85
    });

    await createNotification(req.user._id.toString(), 'Generated a new AI Study Plan');

    res.status(201).json(session);
  } catch (error: any) {
    console.error('[SESSION] Error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const getSessionsByGroup = async (req: AuthRequest, res: Response) => {
  try {
    const sessions = await StudySession.find({ groupId: req.params.groupId }).populate('topics.assignedTo', 'name avatar');
    res.json(sessions);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteSessionsByGroup = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const { groupId } = req.params;
    
    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    
    const isAdmin = group.admins.some(adminId => adminId.toString() === req.user._id.toString());
    if (!isAdmin) {
      return res.status(403).json({ message: 'Forbidden: Only group admins can remove plans.' });
    }

    await StudySession.deleteMany({ groupId });
    
    // Reset user mastery data to empty
    const userDoc = await User.findById(req.user._id);
    if (userDoc) {
      userDoc.masteryData = [] as any;
      userDoc.velocity = 0;
      userDoc.velocityData = [] as any;
      await userDoc.save();
    }
    
    await createNotification(req.user._id.toString(), 'Deleted the current Study Plan');
    
    res.json({ message: 'Plan removed successfully' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const updateSessionTopics = async (req: AuthRequest, res: Response) => {
  try {
    const { groupId } = req.params;
    const { topics, actionMsg } = req.body;
    
    // Find the latest session for this group
    const session = await StudySession.findOne({ groupId }).sort({ createdAt: -1 });
    
    if (!session) {
      res.status(404).json({ message: 'Session not found' });
      return;
    }
    
    session.topics = topics;
    await session.save();
    
    // Emit real-time update to all group members
    io.to(groupId).emit('plan_synced', session);
    
    if (process.env.SMTP_USER) {
      topics.forEach(async (topic: any) => {
         if (topic.priority === 'CRUCIAL' && topic.status === 'ALLOTED' && topic.assignee !== 'Unassigned') {
            const assignedUser = await User.findOne({ name: topic.assignee });
            if (assignedUser && assignedUser.email) {
               try {
                 await transporter.sendMail({
                   from: `"NoteHive" <${process.env.SMTP_USER}>`,
                   to: assignedUser.email,
                   subject: "NoteHive Alert: CRUCIAL Topic Assigned",
                   html: `<div style="font-family: sans-serif; padding: 20px;">
                            <h2 style="color: #9b72ff;">Urgent Assignment</h2>
                            <p>You have been assigned a critical topic in your study group:</p>
                            <div style="background: #f4f4f4; padding: 15px; border-radius: 8px; margin: 20px 0;">
                              <strong>Topic:</strong> ${topic.title}<br/><br/>
                              <strong>Description:</strong> ${topic.description || 'No description provided'}
                            </div>
                            <p>Log in to <a href="http://localhost:5173">NoteHive</a> to begin working on this immediately.</p>
                          </div>`
                 });
                 console.log(`[Email] Notification sent to ${assignedUser.email}`);
               } catch(err) {
                 console.error('[Email] Failed to send:', err);
               }
            }
         }
      });
    }

    if (req.user) {
      await createNotification(req.user._id.toString(), actionMsg || 'Synced study plan and assigned topics');
    }
    
    res.json(session);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
