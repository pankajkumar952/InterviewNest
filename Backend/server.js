const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const Meeting = require('./models/Meeting');
const User = require('./models/User');
const { attachRoomSignaling } = require('./realtime');

const DEFAULT_FRONTEND_ORIGINS = ['http://localhost:4500', 'http://127.0.0.1:4500'];

function getAllowedOrigins() {
  const configuredOrigins = (process.env.CORS_ORIGINS || DEFAULT_FRONTEND_ORIGINS.join(','))
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (configuredOrigins.includes('http://localhost:4500') &&
      !configuredOrigins.includes('http://127.0.0.1:4500')) {
    configuredOrigins.push('http://127.0.0.1:4500');
  }
  return configuredOrigins;
}

function isLoopbackOrigin(origin) {
  try {
    const hostname = new URL(origin).hostname.toLowerCase();
    return hostname === 'localhost' ||
      hostname.endsWith('.localhost') ||
      hostname === '[::1]' ||
      hostname === '0.0.0.0' ||
      /^127\./.test(hostname);
  } catch {
    return true;
  }
}

function createApp() {
  const allowedOrigins = new Set(getAllowedOrigins());
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) return callback(null, true);
      const error = new Error('Origin is not allowed by CORS');
      error.statusCode = 403;
      return callback(error);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
  }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/meetings', require('./routes/meetings'));
  app.use('/api/ai', require('./routes/ai'));
  app.use('/api/ai-interviews', require('./routes/aiInterviews'));
  app.use('/api/avatar', require('./routes/avatar'));
  app.use('/api/mentorship', require('./routes/mentorship'));

  const path = require('path');
  const dist = path.join(__dirname, '../frontend/dist');
  app.use(express.static(dist));
  app.get(/^\/(?!api|health|socket\.io).*/, (req, res, next) => {
    res.sendFile(path.join(dist, 'index.html'), (err) => err && next());
  });
  
  app.get('/', (req, res) => {
    res.json({
      message: 'InterviewNest Backend is Running',
      status: 'active',
      timestamp: new Date(),
    });
  });

  app.get('/health', (req, res) => {
    res.json({
      status: 'healthy',
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    });
  });

  app.use((req, res) => {
    res.status(404).json({ error: 'Route not found', path: req.path });
  });

  app.use((err, req, res, next) => {
    console.error('Request error:', req.method, req.path, err.message);
    const statusCode = Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode < 500
      ? err.statusCode
      : 500;
    res.status(statusCode).json({
      error: statusCode === 403 ? 'Origin is not allowed by CORS' : 'Something went wrong',
    });
  });

  return app;
}

async function authorizeMeetingRoom(roomId, userId) {
  const meeting = await Meeting.findOne({ roomId, status: 'ongoing' });
  if (!meeting) return null;

  const isHost = meeting.host.toString() === userId;
  const isParticipant = meeting.participants.some(
    (participant) => participant.user.toString() === userId
  );
  if (!isHost && !isParticipant) return null;

  const user = await User.findById(userId).select('name');
  if (!user) return null;
  return { name: user.name, isHost };
}

function createHttpServer({ authorizeRoom = authorizeMeetingRoom } = {}) {
  const app = createApp();
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: getAllowedOrigins(),
      credentials: true,
      methods: ['GET', 'POST'],
    },
  });

  attachRoomSignaling(io, { authorizeRoom });
  return { app, server, io };
}

async function start() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set before starting the server');
  }

  const isProduction = process.env.NODE_ENV === 'production';
  if (isProduction && process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must contain at least 32 characters in production');
  }
  if (isProduction && !process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI must be set in production');
  }
  if (isProduction && !process.env.CORS_ORIGINS) {
    throw new Error('CORS_ORIGINS must be set in production');
  }
  const allowedOrigins = getAllowedOrigins();
  if (isProduction && allowedOrigins.length === 0) {
    throw new Error('CORS_ORIGINS must contain at least one origin in production');
  }
  if (isProduction && allowedOrigins.includes('*')) {
    throw new Error('CORS_ORIGINS must not contain a wildcard in production');
  }
  if (isProduction && allowedOrigins.some(isLoopbackOrigin)) {
    throw new Error('CORS_ORIGINS must not contain localhost or loopback origins in production');
  }
  const port = process.env.PORT ? Number(process.env.PORT) : 7000;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  const mongoUri = process.env.MONGODB_URI ||
    (isProduction ? '' : 'mongodb://localhost:27017/hiremind');
  await mongoose.connect(mongoUri);
  console.log('MongoDB Connected Successfully');

  const { server } = createHttpServer();

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, resolve);
  });

  console.log(`InterviewNest server listening at http://localhost:${port}`);
  return server;
}

if (require.main === module) {
  start().catch((error) => {
    console.error('Server startup failed:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { createApp, createHttpServer, start };
