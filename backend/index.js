import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import authRoutes from './routes/auth.js';
import financeRoutes from './routes/finance.js';
import salesRoutes from './routes/sales.js';
import inventoryRoutes from './routes/inventory.js';
import taxRoutes from './routes/tax.js';
import communicationRoutes from './routes/communication.js';
import reportsRoutes from './routes/reports.js';
import patientRoutes from './routes/patients.js';
import appointmentRoutes from './routes/appointments.js';
import examResultsRoutes from './routes/examResults.js';
import drugInteractionsRoutes from './routes/drugInteractions.js';
import medicationsRoutes from './routes/medications.js';
import teleconsultationsRoutes from './routes/teleconsultations.js';

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/tax', taxRoutes);
app.use('/api/communication', communicationRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/exam-results', examResultsRoutes);
app.use('/api/drug-interactions', drugInteractionsRoutes);
app.use('/api/medications', medicationsRoutes);
app.use('/api/teleconsultations', teleconsultationsRoutes);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export { prisma };
