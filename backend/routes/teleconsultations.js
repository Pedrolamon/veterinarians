import express from 'express';
import { prisma } from '../index.js';

const router = express.Router();

// Get all teleconsultations
router.get('/', async (req, res) => {
  try {
    const { patientId, veterinarianId, status, consultationType } = req.query;

    const where = {};
    if (patientId) where.patientId = patientId;
    if (veterinarianId) where.veterinarianId = veterinarianId;
    if (status) where.status = status;
    if (consultationType) where.consultationType = consultationType;

    const teleconsultations = await prisma.teleconsultation.findMany({
      where,
      include: {
        patient: {
          include: { owner: true },
        },
        veterinarian: true,
      },
      orderBy: { scheduledDate: 'desc' },
    });

    res.json(teleconsultations);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get teleconsultation by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const teleconsultation = await prisma.teleconsultation.findUnique({
      where: { id },
      include: {
        patient: {
          include: { owner: true },
        },
        veterinarian: true,
      },
    });

    if (!teleconsultation) {
      return res.status(404).json({ message: 'Teleconsultation not found' });
    }

    res.json(teleconsultation);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create new teleconsultation
router.post('/', async (req, res) => {
  try {
    const {
      patientId,
      veterinarianId,
      scheduledDate,
      duration,
      consultationType,
      symptoms,
      notes,
      meetingLink,
    } = req.body;

    const teleconsultation = await prisma.teleconsultation.create({
      data: {
        patientId,
        veterinarianId,
        scheduledDate: new Date(scheduledDate),
        duration: parseInt(duration),
        consultationType,
        symptoms,
        notes,
        meetingLink,
        status: 'scheduled',
      },
      include: {
        patient: {
          include: { owner: true },
        },
        veterinarian: true,
      },
    });

    res.status(201).json(teleconsultation);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update teleconsultation
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      status,
      diagnosis,
      treatment,
      notes,
      recordingUrl,
    } = req.body;

    const teleconsultation = await prisma.teleconsultation.update({
      where: { id },
      data: {
        status,
        diagnosis,
        treatment,
        notes,
        recordingUrl,
      },
      include: {
        patient: {
          include: { owner: true },
        },
        veterinarian: true,
      },
    });

    res.json(teleconsultation);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete teleconsultation
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.teleconsultation.delete({
      where: { id },
    });

    res.json({ message: 'Teleconsultation deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get teleconsultations by patient
router.get('/patient/:patientId', async (req, res) => {
  try {
    const { patientId } = req.params;

    const teleconsultations = await prisma.teleconsultation.findMany({
      where: { patientId },
      include: {
        veterinarian: true,
      },
      orderBy: { scheduledDate: 'desc' },
    });

    res.json(teleconsultations);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get teleconsultations by veterinarian
router.get('/veterinarian/:veterinarianId', async (req, res) => {
  try {
    const { veterinarianId } = req.params;

    const teleconsultations = await prisma.teleconsultation.findMany({
      where: { veterinarianId },
      include: {
        patient: {
          include: { owner: true },
        },
      },
      orderBy: { scheduledDate: 'desc' },
    });

    res.json(teleconsultations);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get upcoming teleconsultations
router.get('/upcoming/:days', async (req, res) => {
  try {
    const { days = 7 } = req.params;
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + parseInt(days));

    const teleconsultations = await prisma.teleconsultation.findMany({
      where: {
        scheduledDate: {
          gte: new Date(),
          lte: futureDate,
        },
        status: { in: ['scheduled', 'in-progress'] },
      },
      include: {
        patient: {
          include: { owner: true },
        },
        veterinarian: true,
      },
      orderBy: { scheduledDate: 'asc' },
    });

    res.json(teleconsultations);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get teleconsultation statistics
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

    const teleconsultations = await prisma.teleconsultation.findMany({
      where: {
        scheduledDate: {
          gte: startDate,
          lte: now,
        },
      },
    });

    const stats = {
      total: teleconsultations.length,
      scheduled: teleconsultations.filter(tc => tc.status === 'scheduled').length,
      inProgress: teleconsultations.filter(tc => tc.status === 'in-progress').length,
      completed: teleconsultations.filter(tc => tc.status === 'completed').length,
      cancelled: teleconsultations.filter(tc => tc.status === 'cancelled').length,
      noShow: teleconsultations.filter(tc => tc.status === 'no-show').length,
      byType: {},
      byMonth: {},
    };

    // Group by consultation type
    teleconsultations.forEach(tc => {
      stats.byType[tc.consultationType] = (stats.byType[tc.consultationType] || 0) + 1;
    });

    // Group by month
    teleconsultations.forEach(tc => {
      const month = new Date(tc.scheduledDate).toLocaleString('pt-BR', { month: 'long', year: 'numeric' });
      stats.byMonth[month] = (stats.byMonth[month] || 0) + 1;
    });

    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Search teleconsultations
router.get('/search/:query', async (req, res) => {
  try {
    const { query } = req.params;

    const teleconsultations = await prisma.teleconsultation.findMany({
      where: {
        OR: [
          { symptoms: { contains: query, mode: 'insensitive' } },
          { diagnosis: { contains: query, mode: 'insensitive' } },
          { treatment: { contains: query, mode: 'insensitive' } },
          { notes: { contains: query, mode: 'insensitive' } },
          { patient: { name: { contains: query, mode: 'insensitive' } } },
          { patient: { owner: { name: { contains: query, mode: 'insensitive' } } } },
          { veterinarian: { name: { contains: query, mode: 'insensitive' } } },
        ],
      },
      include: {
        patient: {
          include: { owner: true },
        },
        veterinarian: true,
      },
      take: 50,
    });

    res.json(teleconsultations);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get today's teleconsultations
router.get('/today/:veterinarianId?', async (req, res) => {
  try {
    const { veterinarianId } = req.params;
    const today = new Date();
    const startOfDay = new Date(today);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);

    const where = {
      scheduledDate: {
        gte: startOfDay,
        lte: endOfDay,
      },
    };

    if (veterinarianId) {
      where.veterinarianId = veterinarianId;
    }

    const teleconsultations = await prisma.teleconsultation.findMany({
      where,
      include: {
        patient: {
          include: { owner: true },
        },
        veterinarian: true,
      },
      orderBy: { scheduledDate: 'asc' },
    });

    res.json(teleconsultations);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Bulk update teleconsultation status
router.patch('/bulk/status', async (req, res) => {
  try {
    const { teleconsultationIds, status } = req.body;

    const result = await prisma.teleconsultation.updateMany({
      where: {
        id: { in: teleconsultationIds },
      },
      data: { status },
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get teleconsultation availability for a veterinarian
router.get('/availability/:veterinarianId/:date', async (req, res) => {
  try {
    const { veterinarianId, date } = req.params;
    const appointmentDate = new Date(date);
    const startOfDay = new Date(appointmentDate);
    startOfDay.setHours(8, 0, 0, 0); // 8 AM
    const endOfDay = new Date(appointmentDate);
    endOfDay.setHours(18, 0, 0, 0); // 6 PM

    // Get existing teleconsultations for the day
    const existingConsultations = await prisma.teleconsultation.findMany({
      where: {
        veterinarianId,
        scheduledDate: {
          gte: startOfDay,
          lt: endOfDay,
        },
        status: { in: ['scheduled', 'in-progress'] },
      },
    });

    // Generate available slots (30-minute intervals)
    const availableSlots = [];
    const currentTime = new Date(startOfDay);

    while (currentTime < endOfDay) {
      const slotEnd = new Date(currentTime);
      slotEnd.setMinutes(slotEnd.getMinutes() + 30);

      // Check if slot conflicts with existing consultations
      const conflict = existingConsultations.some(consultation => {
        const consultEnd = new Date(consultation.scheduledDate);
        consultEnd.setMinutes(consultEnd.getMinutes() + consultation.duration);
        return (
          (currentTime >= consultation.scheduledDate && currentTime < consultEnd) ||
          (slotEnd > consultation.scheduledDate && slotEnd <= consultEnd) ||
          (currentTime <= consultation.scheduledDate && slotEnd >= consultEnd)
        );
      });

      if (!conflict) {
        availableSlots.push({
          time: currentTime.toTimeString().substring(0, 5),
          datetime: new Date(currentTime),
        });
      }

      currentTime.setMinutes(currentTime.getMinutes() + 30);
    }

    res.json(availableSlots);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
