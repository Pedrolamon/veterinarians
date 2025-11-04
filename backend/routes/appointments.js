import express from 'express';
import { prisma } from '../index.js';

const router = express.Router();

// Get all appointments
router.get('/', async (req, res) => {
  try {
    const { date, status, veterinarian, patientId } = req.query;

    const where = {};
    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      where.date = {
        gte: startDate,
        lt: endDate,
      };
    }
    if (status) where.status = status;
    if (veterinarian) where.veterinarian = veterinarian;
    if (patientId) where.patientId = patientId;

    const appointments = await prisma.appointment.findMany({
      where,
      include: {
        patient: {
          include: { owner: true },
        },
      },
      orderBy: { date: 'asc' },
    });

    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get appointment by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        patient: {
          include: { owner: true },
        },
      },
    });

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    res.json(appointment);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create new appointment
router.post('/', async (req, res) => {
  try {
    const { patientId, date, type, veterinarian, notes, duration } = req.body;

    // Check for scheduling conflicts
    const appointmentDate = new Date(date);
    const endTime = new Date(appointmentDate);
    endTime.setMinutes(endTime.getMinutes() + (duration || 30));

    const conflict = await prisma.appointment.findFirst({
      where: {
        veterinarian,
        date: {
          lt: endTime,
          gte: appointmentDate,
        },
        status: { in: ['scheduled', 'confirmed'] },
      },
    });

    if (conflict) {
      return res.status(409).json({
        message: 'Scheduling conflict detected',
        conflict: conflict,
      });
    }

    const appointment = await prisma.appointment.create({
      data: {
        patientId,
        date: appointmentDate,
        type,
        veterinarian,
        notes,
        duration: duration || 30,
      },
      include: {
        patient: {
          include: { owner: true },
        },
      },
    });

    res.status(201).json(appointment);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update appointment
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { date, type, veterinarian, status, notes, duration } = req.body;

    const appointment = await prisma.appointment.update({
      where: { id },
      data: {
        date: date ? new Date(date) : undefined,
        type,
        veterinarian,
        status,
        notes,
        duration,
      },
      include: {
        patient: {
          include: { owner: true },
        },
      },
    });

    res.json(appointment);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete appointment
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.appointment.delete({
      where: { id },
    });

    res.json({ message: 'Appointment deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get appointments for calendar view
router.get('/calendar/:year/:month', async (req, res) => {
  try {
    const { year, month } = req.params;
    const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
    const endDate = new Date(parseInt(year), parseInt(month), 1);

    const appointments = await prisma.appointment.findMany({
      where: {
        date: {
          gte: startDate,
          lt: endDate,
        },
      },
      include: {
        patient: {
          include: { owner: true },
        },
      },
      orderBy: { date: 'asc' },
    });

    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get available time slots
router.get('/available-slots/:date/:veterinarian', async (req, res) => {
  try {
    const { date, veterinarian } = req.params;
    const appointmentDate = new Date(date);
    const startOfDay = new Date(appointmentDate);
    startOfDay.setHours(8, 0, 0, 0); // 8 AM
    const endOfDay = new Date(appointmentDate);
    endOfDay.setHours(18, 0, 0, 0); // 6 PM

    // Get existing appointments for the day
    const existingAppointments = await prisma.appointment.findMany({
      where: {
        veterinarian,
        date: {
          gte: startOfDay,
          lt: endOfDay,
        },
        status: { in: ['scheduled', 'confirmed'] },
      },
    });

    // Generate available slots (30-minute intervals)
    const availableSlots = [];
    const currentTime = new Date(startOfDay);

    while (currentTime < endOfDay) {
      const slotEnd = new Date(currentTime);
      slotEnd.setMinutes(slotEnd.getMinutes() + 30);

      // Check if slot conflicts with existing appointments
      const conflict = existingAppointments.some(apt => {
        const aptEnd = new Date(apt.date);
        aptEnd.setMinutes(aptEnd.getMinutes() + (apt.duration || 30));
        return (
          (currentTime >= apt.date && currentTime < aptEnd) ||
          (slotEnd > apt.date && slotEnd <= aptEnd) ||
          (currentTime <= apt.date && slotEnd >= aptEnd)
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

// Get upcoming appointments
router.get('/upcoming/:days', async (req, res) => {
  try {
    const { days = 7 } = req.params;
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + parseInt(days));

    const appointments = await prisma.appointment.findMany({
      where: {
        date: {
          gte: new Date(),
          lte: futureDate,
        },
        status: { in: ['scheduled', 'confirmed'] },
      },
      include: {
        patient: {
          include: { owner: true },
        },
      },
      orderBy: { date: 'asc' },
    });

    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get appointment statistics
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

    const appointments = await prisma.appointment.findMany({
      where: {
        date: {
          gte: startDate,
          lte: now,
        },
      },
    });

    const stats = {
      total: appointments.length,
      scheduled: appointments.filter(a => a.status === 'scheduled').length,
      completed: appointments.filter(a => a.status === 'completed').length,
      cancelled: appointments.filter(a => a.status === 'cancelled').length,
      noShow: appointments.filter(a => a.status === 'no-show').length,
      byType: {},
      byVeterinarian: {},
    };

    // Group by type
    appointments.forEach(apt => {
      stats.byType[apt.type] = (stats.byType[apt.type] || 0) + 1;
    });

    // Group by veterinarian
    appointments.forEach(apt => {
      stats.byVeterinarian[apt.veterinarian || 'Unassigned'] =
        (stats.byVeterinarian[apt.veterinarian || 'Unassigned'] || 0) + 1;
    });

    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Bulk update appointments
router.patch('/bulk/status', async (req, res) => {
  try {
    const { appointmentIds, status } = req.body;

    const result = await prisma.appointment.updateMany({
      where: {
        id: { in: appointmentIds },
      },
      data: { status },
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get appointments by patient
router.get('/patient/:patientId', async (req, res) => {
  try {
    const { patientId } = req.params;

    const appointments = await prisma.appointment.findMany({
      where: { patientId },
      orderBy: { date: 'desc' },
    });

    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
