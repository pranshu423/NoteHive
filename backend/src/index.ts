import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import connectDB from './config/db';
import authRoutes from './routes/auth';
import groupRoutes from './routes/group';
import sessionRoutes from './routes/session';
import notificationRoutes from './routes/notification';

dotenv.config();

const app = express();
const httpServer = createServer(app);

// Connect to database
connectDB();

// Middlewares
app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/notifications', notificationRoutes);

// Socket.io Setup
export const io = new Server(httpServer, {
  cors: {
    origin: '*',
  },
});

io.on('connection', (socket) => {
  socket.on('join_group', (groupId) => {
    socket.join(groupId);
  });
  socket.on('join_user', (userId) => {
    socket.join(userId);
  });
});

// Basic route
app.get('/', (req, res) => {
  res.send('NoteHive API is running');
});

const PORT = process.env.PORT || 5000;

httpServer.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
