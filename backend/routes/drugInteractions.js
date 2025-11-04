import express from 'express';
import { prisma } from '../index.js';

const router = express.Router();

// Drug interaction database (simplified for demo)
const drugInteractionsDB = [
  {
    drug1: 'carprofen',
    drug2: 'prednisone',
    severity: 'high',
    description: 'Increased risk of gastrointestinal ulceration and bleeding',
    recommendation: 'Monitor for GI signs, consider gastroprotectants, use lowest effective doses'
  },
  {
    drug1: 'aspirin',
    drug2: 'prednisone',
    severity: 'high',
    description: 'Increased risk of gastrointestinal bleeding and ulceration',
    recommendation: 'Use gastroprotectants, monitor for GI bleeding signs'
  },
  {
    drug1: 'enalapril',
    drug2: 'spironolactone',
    severity: 'critical',
    description: 'Risk of hyperkalemia and renal failure',
    recommendation: 'Do not combine, monitor potassium levels closely if used together'
  },
  {
    drug1: 'digoxin',
    drug2: 'spironolactone',
    severity: 'high',
    description: 'Increased digoxin levels, risk of toxicity',
    recommendation: 'Reduce digoxin dose, monitor digoxin levels'
  },
  {
    drug1: 'carprofen',
    drug2: 'aspirin',
    severity: 'moderate',
    description: 'Increased risk of gastrointestinal adverse effects',
    recommendation: 'Use cautiously, monitor for GI signs'
  },
  {
    drug1: 'prednisone',
    drug2: 'cyclosporine',
    severity: 'high',
    description: 'Increased cyclosporine levels, risk of toxicity',
    recommendation: 'Reduce cyclosporine dose, monitor cyclosporine levels'
  }
];

// Get all drug interactions
router.get('/', async (req, res) => {
  try {
    const { patientId, severity } = req.query;

    const where = {};
    if (patientId) where.patientId = patientId;
    if (severity) where.severity = severity;

    const interactions = await prisma.drugInteraction.findMany({
      where,
      include: {
        patient: {
          include: { owner: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(interactions);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Check interactions for a patient
router.post('/check', async (req, res) => {
  try {
    const { patientId } = req.body;

    // Get patient's current medications
    const medications = await prisma.medication.findMany({
      where: {
        patientId,
        OR: [
          { endDate: null },
          { endDate: { gte: new Date() } }
        ]
      },
    });

    const interactions = [];
    const medicationNames = medications.map(m => m.name.toLowerCase());

    // Check for interactions between current medications
    for (let i = 0; i < medicationNames.length; i++) {
      for (let j = i + 1; j < medicationNames.length; j++) {
        const drug1 = medicationNames[i];
        const drug2 = medicationNames[j];

        const interaction = drugInteractionsDB.find(
          db => (db.drug1 === drug1 && db.drug2 === drug2) ||
                (db.drug1 === drug2 && db.drug2 === drug1)
        );

        if (interaction) {
          interactions.push({
            ...interaction,
            drug1: medications[i].name,
            drug2: medications[j].name,
          });

          // Save interaction to database
          await prisma.drugInteraction.create({
            data: {
              patientId,
              severity: interaction.severity,
              drug1: medications[i].name,
              drug2: medications[j].name,
              description: interaction.description,
              recommendation: interaction.recommendation,
            },
          });
        }
      }
    }

    res.json({
      interactions,
      patientMedications: medications,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Check interaction between two specific drugs
router.post('/check-drugs', async (req, res) => {
  try {
    const { drug1, drug2 } = req.body;

    const interaction = drugInteractionsDB.find(
      db => (db.drug1 === drug1.toLowerCase() && db.drug2 === drug2.toLowerCase()) ||
            (db.drug1 === drug2.toLowerCase() && db.drug2 === drug1.toLowerCase())
    );

    if (interaction) {
      res.json({
        interactions: [{
          ...interaction,
          drug1: drug1,
          drug2: drug2,
        }],
        patientMedications: [],
      });
    } else {
      res.json({
        interactions: [],
        message: 'No known interactions between these medications',
        patientMedications: [],
      });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create manual drug interaction alert
router.post('/', async (req, res) => {
  try {
    const { patientId, severity, drug1, drug2, description, recommendation } = req.body;

    const interaction = await prisma.drugInteraction.create({
      data: {
        patientId,
        severity,
        drug1,
        drug2,
        description,
        recommendation,
      },
      include: {
        patient: {
          include: { owner: true },
        },
      },
    });

    res.status(201).json(interaction);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update drug interaction
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { severity, description, recommendation, resolved } = req.body;

    const interaction = await prisma.drugInteraction.update({
      where: { id },
      data: {
        severity,
        description,
        recommendation,
        resolved,
      },
      include: {
        patient: {
          include: { owner: true },
        },
      },
    });

    res.json(interaction);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete drug interaction
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.drugInteraction.delete({
      where: { id },
    });

    res.json({ message: 'Drug interaction deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get drug interaction statistics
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

    const interactions = await prisma.drugInteraction.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: now,
        },
      },
    });

    const stats = {
      total: interactions.length,
      critical: interactions.filter(i => i.severity === 'critical').length,
      high: interactions.filter(i => i.severity === 'high').length,
      moderate: interactions.filter(i => i.severity === 'moderate').length,
      low: interactions.filter(i => i.severity === 'low').length,
      resolved: interactions.filter(i => i.resolved).length,
      byMonth: {},
    };

    // Group by month
    interactions.forEach(interaction => {
      const month = new Date(interaction.createdAt).toLocaleString('pt-BR', { month: 'long', year: 'numeric' });
      stats.byMonth[month] = (stats.byMonth[month] || 0) + 1;
    });

    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get interactions by patient
router.get('/patient/:patientId', async (req, res) => {
  try {
    const { patientId } = req.params;

    const interactions = await prisma.drugInteraction.findMany({
      where: { patientId },
      orderBy: { createdAt: 'desc' },
    });

    res.json(interactions);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Search drug interactions
router.get('/search/:query', async (req, res) => {
  try {
    const { query } = req.params;

    const interactions = await prisma.drugInteraction.findMany({
      where: {
        OR: [
          { drug1: { contains: query, mode: 'insensitive' } },
          { drug2: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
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

    res.json(interactions);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
