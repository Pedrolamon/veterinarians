import express from 'express';
import { prisma } from '../index.js';

const router = express.Router();

// Get all financial transactions (cash flow)
router.get('/transactions', async (req, res) => {
  try {
    const transactions = await prisma.financialTransaction.findMany({
      include: {
        invoice: true,
      },
      orderBy: {
        date: 'desc',
      },
    });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create financial transaction
router.post('/transactions', async (req, res) => {
  try {
    const { type, amount, description, category, date, paymentMethod, invoiceId } = req.body;
    const transaction = await prisma.financialTransaction.create({
      data: {
        type,
        amount,
        description,
        category,
        date: new Date(date),
        paymentMethod,
        invoiceId,
      },
      include: {
        invoice: true,
      },
    });
    res.status(201).json(transaction);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all invoices
router.get('/invoices', async (req, res) => {
  try {
    const invoices = await prisma.invoice.findMany({
      include: {
        patient: true,
        owner: true,
        transactions: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    res.json(invoices);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create invoice
router.post('/invoices', async (req, res) => {
  try {
    const { number, type, amount, dueDate, patientId, ownerId } = req.body;
    const invoice = await prisma.invoice.create({
      data: {
        number,
        type,
        amount,
        dueDate: new Date(dueDate),
        patientId,
        ownerId,
      },
      include: {
        patient: true,
        owner: true,
      },
    });
    res.status(201).json(invoice);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get accounts payable
router.get('/accounts-payable', async (req, res) => {
  try {
    const accounts = await prisma.accountPayable.findMany({
      orderBy: {
        dueDate: 'asc',
      },
    });
    res.json(accounts);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create account payable
router.post('/accounts-payable', async (req, res) => {
  try {
    const { description, amount, dueDate, supplier, category } = req.body;
    const account = await prisma.accountPayable.create({
      data: {
        description,
        amount,
        dueDate: new Date(dueDate),
        supplier,
        category,
      },
    });
    res.status(201).json(account);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get accounts receivable
router.get('/accounts-receivable', async (req, res) => {
  try {
    const accounts = await prisma.accountReceivable.findMany({
      include: {
        patient: true,
        owner: true,
        invoice: true,
      },
      orderBy: {
        dueDate: 'asc',
      },
    });
    res.json(accounts);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create account receivable
router.post('/accounts-receivable', async (req, res) => {
  try {
    const { description, amount, dueDate, patientId, ownerId, invoiceId } = req.body;
    const account = await prisma.accountReceivable.create({
      data: {
        description,
        amount,
        dueDate: new Date(dueDate),
        patientId,
        ownerId,
        invoiceId,
      },
      include: {
        patient: true,
        owner: true,
        invoice: true,
      },
    });
    res.status(201).json(account);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get health plans
router.get('/health-plans', async (req, res) => {
  try {
    const plans = await prisma.healthPlan.findMany({
      include: {
        patient: true,
      },
    });
    res.json(plans);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create health plan
router.post('/health-plans', async (req, res) => {
  try {
    const { name, description, price, frequency, services, patientId, startDate } = req.body;
    const plan = await prisma.healthPlan.create({
      data: {
        name,
        description,
        price,
        frequency,
        services: JSON.stringify(services),
        patientId,
        startDate: new Date(startDate),
      },
      include: {
        patient: true,
      },
    });
    res.status(201).json(plan);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get service packages
router.get('/service-packages', async (req, res) => {
  try {
    const packages = await prisma.servicePackage.findMany({
      include: {
        patient: true,
      },
    });
    res.json(packages);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create service package
router.post('/service-packages', async (req, res) => {
  try {
    const { name, description, price, services, patientId, startDate } = req.body;
    const package_ = await prisma.servicePackage.create({
      data: {
        name,
        description,
        price,
        services: JSON.stringify(services),
        patientId,
        startDate: new Date(startDate),
      },
      include: {
        patient: true,
      },
    });
    res.status(201).json(package_);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
