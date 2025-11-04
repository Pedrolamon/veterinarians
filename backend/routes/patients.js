import express from 'express';
import { prisma } from '../index.js';

const router = express.Router();

// Get all patients
router.get('/', async (req, res) => {
  try {
    const { ownerId, search } = req.query;

    const where = {};
    if (ownerId) where.ownerId = ownerId;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { species: { contains: search, mode: 'insensitive' } },
        { breed: { contains: search, mode: 'insensitive' } },
        { owner: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const patients = await prisma.patient.findMany({
      where,
      include: {
        owner: true,
        records: {
          orderBy: { date: 'desc' },
          take: 5,
        },
        appointments: {
          where: { date: { gte: new Date() } },
          orderBy: { date: 'asc' },
          take: 3,
        },
        vaccines: {
          orderBy: { date: 'desc' },
          take: 5,
        },
        _count: {
          select: {
            records: true,
            appointments: true,
            vaccines: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    res.json(patients);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get patient by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const patient = await prisma.patient.findUnique({
      where: { id },
      include: {
        owner: true,
        records: {
          include: { veterinarian: true },
          orderBy: { date: 'desc' },
        },
        appointments: {
          orderBy: { date: 'desc' },
        },
        hospitalizations: {
          orderBy: { startDate: 'desc' },
        },
        vaccines: {
          orderBy: { date: 'desc' },
        },
        healthPlans: {
          where: { status: 'active' },
        },
        servicePackages: {
          where: { status: 'active' },
        },
        _count: {
          select: {
            records: true,
            appointments: true,
            vaccines: true,
          },
        },
      },
    });

    if (!patient) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    res.json(patient);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create new patient
router.post('/', async (req, res) => {
  try {
    const { name, species, breed, birthDate, ownerId, weight, color, microchip, allergies, notes } = req.body;

    const patient = await prisma.patient.create({
      data: {
        name,
        species,
        breed,
        birthDate: birthDate ? new Date(birthDate) : null,
        ownerId,
        weight: weight ? parseFloat(weight) : null,
        color,
        microchip,
        allergies,
        notes,
      },
      include: {
        owner: true,
      },
    });

    res.status(201).json(patient);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update patient
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, species, breed, birthDate, weight, color, microchip, allergies, notes } = req.body;

    const patient = await prisma.patient.update({
      where: { id },
      data: {
        name,
        species,
        breed,
        birthDate: birthDate ? new Date(birthDate) : null,
        weight: weight ? parseFloat(weight) : null,
        color,
        microchip,
        allergies,
        notes,
      },
      include: {
        owner: true,
      },
    });

    res.json(patient);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete patient
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.patient.delete({
      where: { id },
    });

    res.json({ message: 'Patient deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Add medical record
router.post('/:id/records', async (req, res) => {
  try {
    const { id } = req.params;
    const { type, description, veterinarian, attachments, medications, diagnosis, treatment } = req.body;

    const record = await prisma.record.create({
      data: {
        patientId: id,
        type,
        description,
        date: new Date(),
        veterinarian,
        attachments: JSON.stringify(attachments || []),
        medications: medications || description,
        diagnosis,
        treatment,
      },
    });

    res.status(201).json(record);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get patient records
router.get('/:id/records', async (req, res) => {
  try {
    const { id } = req.params;

    const records = await prisma.record.findMany({
      where: { patientId: id },
      orderBy: { date: 'desc' },
    });

    res.json(records);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Add vaccine
router.post('/:id/vaccines', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, date, nextDose, batch, manufacturer, veterinarian } = req.body;

    const vaccine = await prisma.vaccine.create({
      data: {
        patientId: id,
        name,
        date: new Date(date),
        nextDose: nextDose ? new Date(nextDose) : null,
        batch,
        manufacturer,
        veterinarian,
      },
    });

    res.status(201).json(vaccine);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get patient vaccines
router.get('/:id/vaccines', async (req, res) => {
  try {
    const { id } = req.params;

    const vaccines = await prisma.vaccine.findMany({
      where: { patientId: id },
      orderBy: { date: 'desc' },
    });

    res.json(vaccines);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get upcoming vaccine reminders
router.get('/vaccines/upcoming', async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + parseInt(days));

    const upcomingVaccines = await prisma.vaccine.findMany({
      where: {
        nextDose: {
          gte: new Date(),
          lte: futureDate,
        },
      },
      include: {
        patient: {
          include: { owner: true },
        },
      },
      orderBy: { nextDose: 'asc' },
    });

    res.json(upcomingVaccines);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Add hospitalization
router.post('/:id/hospitalizations', async (req, res) => {
  try {
    const { id } = req.params;
    const { startDate, endDate, medications, vitals, notes } = req.body;

    const hospitalization = await prisma.hospitalization.create({
      data: {
        patientId: id,
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : null,
        medications: JSON.stringify(medications || []),
        vitals: JSON.stringify(vitals || []),
        notes,
      },
    });

    res.status(201).json(hospitalization);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update hospitalization
router.patch('/:id/hospitalizations/:hospitalizationId', async (req, res) => {
  try {
    const { hospitalizationId } = req.params;
    const { endDate, medications, vitals, notes } = req.body;

    const hospitalization = await prisma.hospitalization.update({
      where: { id: hospitalizationId },
      data: {
        endDate: endDate ? new Date(endDate) : null,
        medications: JSON.stringify(medications || []),
        vitals: JSON.stringify(vitals || []),
        notes,
      },
    });

    res.json(hospitalization);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get patient hospitalizations
router.get('/:id/hospitalizations', async (req, res) => {
  try {
    const { id } = req.params;

    const hospitalizations = await prisma.hospitalization.findMany({
      where: { patientId: id },
      orderBy: { startDate: 'desc' },
    });

    res.json(hospitalizations);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get active hospitalizations
router.get('/hospitalizations/active', async (req, res) => {
  try {
    const activeHospitalizations = await prisma.hospitalization.findMany({
      where: {
        endDate: null,
      },
      include: {
        patient: {
          include: { owner: true },
        },
      },
      orderBy: { startDate: 'desc' },
    });

    res.json(activeHospitalizations);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Search patients
router.get('/search/:query', async (req, res) => {
  try {
    const { query } = req.params;

    const patients = await prisma.patient.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { species: { contains: query, mode: 'insensitive' } },
          { breed: { contains: query, mode: 'insensitive' } },
          { microchip: { contains: query, mode: 'insensitive' } },
          { owner: { name: { contains: query, mode: 'insensitive' } } },
        ],
      },
      include: {
        owner: true,
        _count: {
          select: {
            records: true,
            appointments: true,
          },
        },
      },
      take: 20,
    });

    res.json(patients);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
