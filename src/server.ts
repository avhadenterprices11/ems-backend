import 'reflect-metadata';
import express, { Application } from 'express';
import cors from 'cors';
import path from 'path';
import * as dotenv from 'dotenv';
import authRoutes from './routes/auth.routes';
import eventsRoutes from './routes/events.routes';
import savedViewsRoutes from './routes/saved-views.routes';
import fileUploadRoutes from './routes/file-upload.routes';
import masterDataRoutes from './routes/master-data.routes';
import meetingRoutes from './routes/meeting.routes';
import communicationsRoutes from './routes/communications.routes';
import peopleRoutes from './routes/people.routes';
import reportsRoutes from './routes/reports.routes';
import usersRoutes from './routes/users.routes';
import formsRoutes from './routes/forms.routes';
import integrationsRoutes from './routes/integrations.routes';
import { AuthService } from './services/auth.service';

dotenv.config();

const app: Application = express();
const PORT = process.env.PORT || 8001;

// Serve uploaded files
app.use('/api/uploads', express.static('/app/uploads'));

app.use(cors({
  origin: process.env.CORS_ORIGINS === '*' ? '*' : process.env.CORS_ORIGINS?.split(','),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api', (req, res) => {
  res.json({ message: 'Hello World', status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/saved-views', savedViewsRoutes);
app.use('/api/upload', fileUploadRoutes);
app.use('/api/master', masterDataRoutes);
app.use('/api/meetings', meetingRoutes);
app.use('/api/communications', communicationsRoutes);
app.use('/api/people', peopleRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/forms', formsRoutes);
app.use('/api/integrations', integrationsRoutes);

async function startServer() {
  try {
    // Create default user
    const authService = new AuthService();
    await authService.createDefaultUser();
    
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
