import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRouter from './routes/auth.js';
import { quizzesRouter } from './routes/quizzes.js';
import { schedulesRouter } from './routes/schedules.js';
import { daysOffRouter } from './routes/daysoff.js';
import { assignmentsRouter } from './routes/assignments.js';
import { usersRouter } from './routes/users.js';
import { excusesRouter } from './routes/excuses.js';
import { authenticate, requireAdmin } from './middleware/auth.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Public routes (no auth required)
app.use('/api/auth', authRouter);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Protected API Routes (require authentication)
app.use('/api/quizzes', authenticate, quizzesRouter);
app.use('/api/schedules', authenticate, schedulesRouter);
app.use('/api/days-off', authenticate, daysOffRouter);
app.use('/api/assignments', authenticate, assignmentsRouter);
app.use('/api/users', authenticate, usersRouter);
app.use('/api/excuses', authenticate, excusesRouter);

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
