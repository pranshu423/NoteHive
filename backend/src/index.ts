import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import connectDB from './config/db';
import authRoutes from './routes/auth';
import groupRoutes from './routes/group';
import sessionRoutes from './routes/session';
import notificationRoutes from './routes/notification';

dotenv.config();

const app = express();
app.set('trust proxy', 1);
const httpServer = createServer(app);

// Connect to database
connectDB();

// Security & Performance Middlewares
app.use(helmet());
app.use(compression());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200, // Increased slightly to avoid blocking normal dev workflow
});
app.use('/api', limiter);

const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

app.use(cors({
  origin: frontendUrl,
  credentials: true
}));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/notifications', notificationRoutes);

// Socket.io Setup
export const io = new Server(httpServer, {
  cors: {
    origin: frontendUrl,
    methods: ['GET', 'POST'],
    credentials: true
  },
});

io.on('connection', (socket) => {
  socket.on('join_group', (groupId) => {
    socket.join(groupId);
  });
  socket.on('join_user', (userId) => {
    socket.join(userId);
  });
  socket.on('user_typing', (data) => {
    socket.to(data.groupId).emit('user_typing_broadcast', data);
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
