import express from 'express';
import { prisma } from '../index.js';

const router = express.Router();

// Get all medications
router.get('/', async (req, res) => {
  try {
    const { patientId, active } = req.query;

    const where = {};
    if (patientId) where.patientId = patientId;
    if (active === 'true') {
      where.OR = [
        { endDate: null },
        { endDate: { gte: new Date() } }
      ];
    }

    const medications = await prisma.medication.findMany({
      where,
      include: {
        patient: {
          include: { owner: true },
        },
      },
      orderBy: { startDate: 'desc' },
    });

    res.json(medications);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get medication by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const medication = await prisma.medication.findUnique({
      where: { id },
      include: {
        patient: {
          include: { owner: true },
        },
      },
    });

    if (!medication) {
      return res.status(404).json({ message: 'Medication not found' });
    }

    res.json(medication);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create new medication
router.post('/', async (req, res) => {
  try {
    const { patientId, name, dosage, frequency, startDate, endDate } = req.body;

    const medication = await prisma.medication.create({
      data: {
        patientId,
        name,
        dosage,
        frequency,
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : null,
      },
      include: {
        patient: {
          include: { owner: true },
        },
      },
    });

    res.status(201).json(medication);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update medication
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, dosage, frequency, startDate, endDate } = req.body;

    const medication = await prisma.medication.update({
      where: { id },
      data: {
        name,
        dosage,
        frequency,
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : null,
      },
      include: {
        patient: {
          include: { owner: true },
        },
      },
    });

    res.json(medication);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete medication
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.medication.delete({
      where: { id },
    });

    res.json({ message: 'Medication deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get medications by patient
router.get('/patient/:patientId', async (req, res) => {
  try {
    const { patientId } = req.params;

    const medications = await prisma.medication.findMany({
      where: { patientId },
      orderBy: { startDate: 'desc' },
    });

    res.json(medications);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get active medications (no end date or future end date)
router.get('/active/:patientId', async (req, res) => {
  try {
    const { patientId } = req.params;

    const medications = await prisma.medication.findMany({
      where: {
        patientId,
        OR: [
          { endDate: null },
          { endDate: { gte: new Date() } }
        ]
      },
      orderBy: { startDate: 'desc' },
    });

    res.json(medications);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get medication statistics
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

    const medications = await prisma.medication.findMany({
      where: {
        startDate: {
          gte: startDate,
          lte: now,
        },
      },
    });

    const stats = {
      total: medications.length,
      active: medications.filter(m => !m.endDate || m.endDate > now).length,
      completed: medications.filter(m => m.endDate && m.endDate <= now).length,
      byFrequency: {},
      byMonth: {},
    };

    // Group by frequency
    medications.forEach(med => {
      stats.byFrequency[med.frequency] = (stats.byFrequency[med.frequency] || 0) + 1;
    });

    // Group by month
    medications.forEach(med => {
      const month = new Date(med.startDate).toLocaleString('pt-BR', { month: 'long', year: 'numeric' });
      stats.byMonth[month] = (stats.byMonth[month] || 0) + 1;
    });

    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Search medications
router.get('/search/:query', async (req, res) => {
  try {
    const { query } = req.params;

    const medications = await prisma.medication.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { dosage: { contains: query, mode: 'insensitive' } },
          { frequency: { contains: query, mode: 'insensitive' } },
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

    res.json(medications);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get medications expiring soon
router.get('/expiring/:days', async (req, res) => {
  try {
    const { days = 30 } = req.params;
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + parseInt(days));

    const medications = await prisma.medication.findMany({
      where: {
        endDate: {
          gte: new Date(),
          lte: futureDate,
        },
      },
      include: {
        patient: {
          include: { owner: true },
        },
      },
      orderBy: { endDate: 'asc' },
    });

    res.json(medications);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
