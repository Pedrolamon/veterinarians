import express from 'express';
import { prisma } from '../index.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/exam-results';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

// Get all exam results
router.get('/', async (req, res) => {
  try {
    const { patientId, status, examType } = req.query;

    const where = {};
    if (patientId) where.patientId = patientId;
    if (status) where.status = status;
    if (examType) where.examType = examType;

    const examResults = await prisma.examResult.findMany({
      where,
      include: {
        patient: {
          include: { owner: true },
        },
      },
      orderBy: { date: 'desc' },
    });

    res.json(examResults);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get exam result by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const examResult = await prisma.examResult.findUnique({
      where: { id },
      include: {
        patient: {
          include: { owner: true },
        },
      },
    });

    if (!examResult) {
      return res.status(404).json({ message: 'Exam result not found' });
    }

    res.json(examResult);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create new exam result
router.post('/', async (req, res) => {
  try {
    const { patientId, examType, examName, date, veterinarian, notes } = req.body;

    const examResult = await prisma.examResult.create({
      data: {
        patientId,
        examType,
        examName,
        date: new Date(date),
        veterinarian,
        notes,
        status: 'pending',
      },
      include: {
        patient: {
          include: { owner: true },
        },
      },
    });

    res.status(201).json(examResult);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update exam result
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, results, notes } = req.body;

    const examResult = await prisma.examResult.update({
      where: { id },
      data: {
        status,
        results,
        notes,
      },
      include: {
        patient: {
          include: { owner: true },
        },
      },
    });

    res.json(examResult);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete exam result
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Get exam result to delete associated files
    const examResult = await prisma.examResult.findUnique({
      where: { id },
    });

    if (examResult && examResult.attachments) {
      const attachments = JSON.parse(examResult.attachments);
      attachments.forEach(filePath => {
        try {
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        } catch (error) {
          console.error('Error deleting file:', filePath, error);
        }
      });
    }

    await prisma.examResult.delete({
      where: { id },
    });

    res.json({ message: 'Exam result deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Upload files for exam result
router.post('/:id/upload', upload.array('files', 10), async (req, res) => {
  try {
    const { id } = req.params;

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No files uploaded' });
    }

    // Get current exam result
    const examResult = await prisma.examResult.findUnique({
      where: { id },
    });

    if (!examResult) {
      return res.status(404).json({ message: 'Exam result not found' });
    }

    // Get existing attachments
    const existingAttachments = examResult.attachments ? JSON.parse(examResult.attachments) : [];

    // Add new file paths
    const newAttachments = req.files.map(file => file.path);
    const allAttachments = [...existingAttachments, ...newAttachments];

    // Update exam result with new attachments
    await prisma.examResult.update({
      where: { id },
      data: {
        attachments: JSON.stringify(allAttachments),
      },
    });

    res.json({
      message: 'Files uploaded successfully',
      files: req.files.map(file => ({
        filename: file.filename,
        path: file.path,
        size: file.size,
      })),
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Download file
router.get('/:id/download/:filename', async (req, res) => {
  try {
    const { id, filename } = req.params;
    const filePath = path.join('uploads', 'exam-results', filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'File not found' });
    }

    res.download(filePath);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get exam results by patient
router.get('/patient/:patientId', async (req, res) => {
  try {
    const { patientId } = req.params;

    const examResults = await prisma.examResult.findMany({
      where: { patientId },
      orderBy: { date: 'desc' },
    });

    res.json(examResults);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get exam statistics
router.get('/stats/:period', async (req, res) => {
  try {
    const { period } = req.params;
    const now = new Date();
    let startDate = new Date();

    switch (period) {
      case 'week':
        startDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case 'quarter':
        startDate.setMonth(now.getMonth() - 3);
        break;
      case 'year':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      default:
        startDate.setDate(now.getDate() - 30);
    }

    const examResults = await prisma.examResult.findMany({
      where: {
        date: {
          gte: startDate,
          lte: now,
        },
      },
    });

    const stats = {
      total: examResults.length,
      pending: examResults.filter(exam => exam.status === 'pending').length,
      completed: examResults.filter(exam => exam.status === 'completed').length,
      reviewed: examResults.filter(exam => exam.status === 'reviewed').length,
      byType: {},
      byMonth: {},
    };

    // Group by exam type
    examResults.forEach(exam => {
      stats.byType[exam.examType] = (stats.byType[exam.examType] || 0) + 1;
    });

    // Group by month
    examResults.forEach(exam => {
      const month = new Date(exam.date).toLocaleString('pt-BR', { month: 'long', year: 'numeric' });
      stats.byMonth[month] = (stats.byMonth[month] || 0) + 1;
    });

    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Search exam results
router.get('/search/:query', async (req, res) => {
  try {
    const { query } = req.params;

    const examResults = await prisma.examResult.findMany({
      where: {
        OR: [
          { examName: { contains: query, mode: 'insensitive' } },
          { examType: { contains: query, mode: 'insensitive' } },
          { results: { contains: query, mode: 'insensitive' } },
          { notes: { contains: query, mode: 'insensitive' } },
          { patient: { name: { contains: query, mode: 'insensitive' } } },
          { patient: { owner: { name: { contains: query, mode: 'insensitive' } } } },
        ],
      },
      include: {
        patient: {
          include: { owner: true },
        },
      },
      take: 50,
    });

    res.json(examResults);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
