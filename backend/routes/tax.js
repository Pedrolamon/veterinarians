import express from 'express';
import { prisma } from '../index.js';

const router = express.Router();

// Calculate DAS (Simples Nacional)
router.post('/calculate-das', async (req, res) => {
  try {
    const { year, month, grossRevenue } = req.body;

    // Get the appropriate Anexo for veterinary services (typically Anexo III)
    const anexo = 'III'; // Veterinary services

    // Calculate DAS based on Simples Nacional rules
    const taxCalculation = calculateSimplesNacional(grossRevenue, anexo);

    // Generate DAS reference number
    const referenceNumber = generateDASNumber(year, month);

    // Calculate due date (last business day of the month)
    const dueDate = calculateDueDate(year, month);

    const calculation = await prisma.taxCalculation.create({
      data: {
        period: 'monthly',
        year,
        month,
        grossRevenue,
        taxAmount: taxCalculation.taxAmount,
        taxType: 'simples',
        anexo,
        aliquota: taxCalculation.aliquota,
        deduction: taxCalculation.deduction,
        dueDate,
        referenceNumber,
      },
    });

    res.status(201).json({
      ...calculation,
      breakdown: taxCalculation.breakdown,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get tax calculations
router.get('/calculations', async (req, res) => {
  try {
    const { year, type } = req.query;

    const where = {};
    if (year) where.year = parseInt(year);
    if (type) where.taxType = type;

    const calculations = await prisma.taxCalculation.findMany({
      where,
      orderBy: {
        year: 'desc',
        month: 'desc',
      },
    });

    res.json(calculations);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update tax calculation status
router.patch('/calculations/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, paymentDate } = req.body;

    const calculation = await prisma.taxCalculation.update({
      where: { id },
      data: {
        status,
        paymentDate: paymentDate ? new Date(paymentDate) : null,
      },
    });

    res.json(calculation);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// MEI Data Management
router.get('/mei-data/:year', async (req, res) => {
  try {
    const { year } = req.params;

    let meiData = await prisma.mEIData.findFirst({
      where: { year: parseInt(year) },
    });

    if (!meiData) {
      // Create new MEI data record for the year
      meiData = await prisma.mEIData.create({
        data: {
          year: parseInt(year),
          grossRevenue: 0,
          expenses: 0,
        },
      });
    }

    res.json(meiData);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update MEI data
router.patch('/mei-data/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { grossRevenue, expenses, homeOffice, ruralActivity, commercialActivity } = req.body;

    const meiData = await prisma.mEIData.update({
      where: { id },
      data: {
        grossRevenue,
        expenses,
        homeOffice,
        ruralActivity,
        commercialActivity,
      },
    });

    res.json(meiData);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Generate MEI declaration data
router.post('/mei-data/:id/generate-declaration', async (req, res) => {
  try {
    const { id } = req.params;

    const meiData = await prisma.mEIData.findUnique({
      where: { id },
    });

    if (!meiData) {
      return res.status(404).json({ message: 'MEI data not found' });
    }

    // Calculate MEI tax (5% of 20% of gross revenue, capped at R$ 1/minute)
    const baseValue = meiData.grossRevenue * 0.2; // 20% of gross revenue
    const meiTax = Math.min(baseValue * 0.05, 60); // 5% of base, max R$ 60/month

    // Generate declaration data
    const declarationData = {
      year: meiData.year,
      grossRevenue: meiData.grossRevenue,
      expenses: meiData.expenses,
      netIncome: meiData.grossRevenue - meiData.expenses,
      meiTax: meiTax * 12, // Annual tax
      homeOffice: meiData.homeOffice,
      ruralActivity: meiData.ruralActivity,
      commercialActivity: meiData.commercialActivity,
      declarationStatus: 'ready',
      generatedAt: new Date(),
    };

    await prisma.mEIData.update({
      where: { id },
      data: {
        status: 'ready',
        declarationData: JSON.stringify(declarationData),
      },
    });

    res.json(declarationData);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Fiscal Reminders
router.get('/reminders', async (req, res) => {
  try {
    const reminders = await prisma.fiscalReminder.findMany({
      where: {
        status: {
          in: ['pending', 'sent'],
        },
      },
      orderBy: {
        dueDate: 'asc',
      },
    });

    res.json(reminders);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create fiscal reminder
router.post('/reminders', async (req, res) => {
  try {
    const { title, description, type, priority, dueDate, recurrence } = req.body;

    const reminder = await prisma.fiscalReminder.create({
      data: {
        title,
        description,
        type,
        priority,
        dueDate: new Date(dueDate),
        recurrence,
        nextDueDate: recurrence ? calculateNextDueDate(new Date(dueDate), recurrence) : null,
      },
    });

    res.status(201).json(reminder);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update reminder status
router.patch('/reminders/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, sentDate } = req.body;

    const reminder = await prisma.fiscalReminder.update({
      where: { id },
      data: {
        status,
        sentDate: sentDate ? new Date(sentDate) : null,
      },
    });

    res.json(reminder);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Fiscal Calendar
router.get('/calendar', async (req, res) => {
  try {
    const { year } = req.query;

    const events = await prisma.fiscalCalendar.findMany({
      where: year ? {
        date: {
          gte: new Date(`${year}-01-01`),
          lt: new Date(`${parseInt(year) + 1}-01-01`),
        },
      } : {},
      orderBy: {
        date: 'asc',
      },
    });

    res.json(events);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create fiscal calendar event
router.post('/calendar', async (req, res) => {
  try {
    const { eventName, eventType, description, date, isRecurring, recurrence, priority } = req.body;

    const event = await prisma.fiscalCalendar.create({
      data: {
        eventName,
        eventType,
        description,
        date: new Date(date),
        isRecurring,
        recurrence,
        priority,
      },
    });

    res.status(201).json(event);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Generate standard fiscal calendar for a year
router.post('/calendar/generate/:year', async (req, res) => {
  try {
    const { year } = req.params;

    const standardEvents = generateStandardFiscalCalendar(parseInt(year));

    const events = [];
    for (const event of standardEvents) {
      const createdEvent = await prisma.fiscalCalendar.create({
        data: event,
      });
      events.push(createdEvent);
    }

    res.status(201).json(events);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Helper functions
function calculateSimplesNacional(grossRevenue, anexo) {
  // Simples Nacional calculation for veterinary services (Anexo III)
  // This is a simplified version - in production, use official tables

  let aliquota = 0;
  let deduction = 0;

  // Anexo III - Serviços de Veterinária
  if (grossRevenue <= 180000) {
    aliquota = 0.06; // 6%
  } else if (grossRevenue <= 360000) {
    aliquota = 0.112; // 11.2%
  } else if (grossRevenue <= 720000) {
    aliquota = 0.135; // 13.5%
  } else if (grossRevenue <= 1800000) {
    aliquota = 0.16; // 16%
  } else if (grossRevenue <= 3600000) {
    aliquota = 0.21; // 21%
  } else {
    aliquota = 0.33; // 33%
  }

  const taxAmount = grossRevenue * aliquota;

  return {
    taxAmount,
    aliquota,
    deduction,
    breakdown: {
      grossRevenue,
      aliquota: aliquota * 100,
      taxAmount,
      anexo,
    },
  };
}

function generateDASNumber(year, month) {
  // Generate DAS reference number
  const monthStr = month.toString().padStart(2, '0');
  const random = Math.floor(Math.random() * 1000000000).toString().padStart(9, '0');
  return `${year}${monthStr}${random}`;
}

function calculateDueDate(year, month) {
  // Calculate last business day of the month
  const lastDay = new Date(year, month, 0);
  const dayOfWeek = lastDay.getDay();

  // If Saturday (6) or Sunday (0), move to Friday
  if (dayOfWeek === 0) {
    lastDay.setDate(lastDay.getDate() - 2);
  } else if (dayOfWeek === 6) {
    lastDay.setDate(lastDay.getDate() - 1);
  }

  return lastDay;
}

function calculateNextDueDate(currentDate, recurrence) {
  const nextDate = new Date(currentDate);

  switch (recurrence) {
    case 'monthly':
      nextDate.setMonth(nextDate.getMonth() + 1);
      break;
    case 'quarterly':
      nextDate.setMonth(nextDate.getMonth() + 3);
      break;
    case 'yearly':
      nextDate.setFullYear(nextDate.getFullYear() + 1);
      break;
  }

  return nextDate;
}

function generateStandardFiscalCalendar(year) {
  const events = [];

  // Monthly DAS payments (last business day of each month)
  for (let month = 1; month <= 12; month++) {
    const dueDate = calculateDueDate(year, month);
    events.push({
      eventName: `DAS - ${new Date(year, month - 1, 1).toLocaleString('pt-BR', { month: 'long' })}`,
      eventType: 'tax_payment',
      description: `Pagamento do DAS - Simples Nacional - ${new Date(year, month - 1, 1).toLocaleString('pt-BR', { month: 'long' })}`,
      date: dueDate,
      isRecurring: true,
      recurrence: 'monthly',
      priority: 'high',
    });
  }

  // Annual declarations
  events.push({
    eventName: 'Declaração Anual do Simples Nacional',
    eventType: 'declaration',
    description: 'Entrega da Declaração Anual do Simples Nacional (DEFIS)',
    date: new Date(year, 2, 31), // March 31st
    isRecurring: true,
    recurrence: 'yearly',
    priority: 'critical',
  });

  events.push({
    eventName: 'DASN-SIMEI (MEI)',
    eventType: 'declaration',
    description: 'Declaração Anual do MEI',
    date: new Date(year, 4, 31), // May 31st
    isRecurring: true,
    recurrence: 'yearly',
    priority: 'high',
  });

  // Quarterly obligations
  for (let quarter = 1; quarter <= 4; quarter++) {
    const quarterMonths = ['Janeiro-Março', 'Abril-Junho', 'Julho-Setembro', 'Outubro-Dezembro'];
    const dueDates = [31, 31, 30, 29]; // March 31, June 30, Sept 30, Dec 31

    events.push({
      eventName: `PGDAS-D - ${quarterMonths[quarter - 1]}`,
      eventType: 'declaration',
      description: `Programa Gerador do Documento de Arrecadação do Simples Nacional - ${quarterMonths[quarter - 1]}`,
      date: new Date(year, quarter * 3 - 1, dueDates[quarter - 1]),
      isRecurring: true,
      recurrence: 'quarterly',
      priority: 'medium',
    });
  }

  return events;
}

export default router;
