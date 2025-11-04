import express from 'express';
import { prisma } from '../index.js';

const router = express.Router();

// Financial Reports
router.get('/financial/balance-sheet', async (req, res) => {
  try {
    const { date } = req.query;
    const reportDate = date ? new Date(date) : new Date();

    // Get assets (cash, accounts receivable, inventory)
    const cashTransactions = await prisma.financialTransaction.findMany({
      where: {
        type: 'income',
        date: { lte: reportDate },
      },
    });

    const expenses = await prisma.financialTransaction.findMany({
      where: {
        type: 'expense',
        date: { lte: reportDate },
      },
    });

    const accountsReceivable = await prisma.accountReceivable.findMany({
      where: {
        status: { in: ['pending', 'overdue'] },
        createdAt: { lte: reportDate },
      },
    });

    const inventory = await prisma.product.findMany({
      where: { status: 'active' },
    });

    // Get liabilities (accounts payable, taxes)
    const accountsPayable = await prisma.accountPayable.findMany({
      where: {
        status: { in: ['pending', 'overdue'] },
        createdAt: { lte: reportDate },
      },
    });

    const pendingTaxes = await prisma.taxCalculation.findMany({
      where: {
        status: 'calculated',
        dueDate: { lte: reportDate },
      },
    });

    // Calculate totals
    const totalCash = cashTransactions.reduce((sum, t) => sum + t.amount, 0) -
                     expenses.reduce((sum, t) => sum + t.amount, 0);

    const totalReceivables = accountsReceivable.reduce((sum, ar) => sum + ar.amount, 0);
    const totalInventory = inventory.reduce((sum, p) => sum + (p.stock * p.price), 0);
    const totalAssets = totalCash + totalReceivables + totalInventory;

    const totalPayables = accountsPayable.reduce((sum, ap) => sum + ap.amount, 0);
    const totalTaxLiabilities = pendingTaxes.reduce((sum, tax) => sum + tax.taxAmount, 0);
    const totalLiabilities = totalPayables + totalTaxLiabilities;

    const netWorth = totalAssets - totalLiabilities;

    const balanceSheet = {
      date: reportDate,
      assets: {
        cash: totalCash,
        accountsReceivable: totalReceivables,
        inventory: totalInventory,
        total: totalAssets,
      },
      liabilities: {
        accountsPayable: totalPayables,
        taxLiabilities: totalTaxLiabilities,
        total: totalLiabilities,
      },
      equity: {
        netWorth: netWorth,
      },
    };

    res.json(balanceSheet);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/financial/income-statement', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), 0, 1);
    const end = endDate ? new Date(endDate) : new Date();

    // Revenue from sales
    const sales = await prisma.sale.findMany({
      where: {
        status: 'completed',
        createdAt: { gte: start, lte: end },
      },
      include: { items: true },
    });

    // Operating expenses
    const expenses = await prisma.financialTransaction.findMany({
      where: {
        type: 'expense',
        date: { gte: start, lte: end },
      },
    });

    // Tax expenses
    const taxes = await prisma.taxCalculation.findMany({
      where: {
        status: 'paid',
        paymentDate: { gte: start, lte: end },
      },
    });

    const totalRevenue = sales.reduce((sum, sale) => sum + sale.totalAmount, 0);
    const costOfGoodsSold = sales.reduce((sum, sale) =>
      sum + sale.items.reduce((itemSum, item) =>
        itemSum + (item.product?.cost || 0) * item.quantity, 0), 0);

    const grossProfit = totalRevenue - costOfGoodsSold;
    const operatingExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const taxExpenses = taxes.reduce((sum, tax) => sum + tax.taxAmount, 0);

    const netIncome = grossProfit - operatingExpenses - taxExpenses;

    const incomeStatement = {
      period: { start, end },
      revenue: {
        total: totalRevenue,
        breakdown: {
          services: sales.filter(s => s.type === 'service').reduce((sum, s) => sum + s.totalAmount, 0),
          products: sales.filter(s => s.type === 'product').reduce((sum, s) => sum + s.totalAmount, 0),
        },
      },
      costOfGoodsSold,
      grossProfit,
      operatingExpenses,
      taxExpenses,
      netIncome,
      margins: {
        grossMargin: totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0,
        netMargin: totalRevenue > 0 ? (netIncome / totalRevenue) * 100 : 0,
      },
    };

    res.json(incomeStatement);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/financial/cash-flow', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), 0, 1);
    const end = endDate ? new Date(endDate) : new Date();

    // Operating activities
    const sales = await prisma.sale.findMany({
      where: {
        paymentStatus: 'paid',
        createdAt: { gte: start, lte: end },
      },
    });

    const expenses = await prisma.financialTransaction.findMany({
      where: {
        type: 'expense',
        date: { gte: start, lte: end },
      },
    });

    // Investing activities (equipment purchases, etc.)
    const investments = await prisma.financialTransaction.findMany({
      where: {
        type: 'expense',
        category: 'investment',
        date: { gte: start, lte: end },
      },
    });

    // Financing activities (loans, etc.)
    const financing = await prisma.financialTransaction.findMany({
      where: {
        type: 'income',
        category: 'financing',
        date: { gte: start, lte: end },
      },
    });

    const operatingCashFlow = sales.reduce((sum, s) => sum + s.totalAmount, 0) -
                             expenses.reduce((sum, e) => sum + e.amount, 0);

    const investingCashFlow = -investments.reduce((sum, i) => sum + i.amount, 0);
    const financingCashFlow = financing.reduce((sum, f) => sum + f.amount, 0);

    const netCashFlow = operatingCashFlow + investingCashFlow + financingCashFlow;

    const cashFlowStatement = {
      period: { start, end },
      operatingActivities: operatingCashFlow,
      investingActivities: investingCashFlow,
      financingActivities: financingCashFlow,
      netCashFlow,
    };

    res.json(cashFlowStatement);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Service Reports
router.get('/services/performance', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const end = endDate ? new Date(endDate) : new Date();

    // Get all completed sales with services
    const sales = await prisma.sale.findMany({
      where: {
        status: 'completed',
        type: 'service',
        createdAt: { gte: start, lte: end },
      },
      include: {
        items: {
          include: { service: true },
        },
      },
    });

    // Group by service
    const serviceStats = {};
    sales.forEach(sale => {
      sale.items.forEach(item => {
        if (item.service) {
          const serviceId = item.service.id;
          if (!serviceStats[serviceId]) {
            serviceStats[serviceId] = {
              service: item.service,
              count: 0,
              revenue: 0,
              avgPrice: 0,
            };
          }
          serviceStats[serviceId].count += item.quantity;
          serviceStats[serviceId].revenue += item.total;
        }
      });
    });

    // Calculate averages
    Object.values(serviceStats).forEach(stat => {
      stat.avgPrice = stat.revenue / stat.count;
    });

    const servicePerformance = {
      period: { start, end },
      totalServices: Object.values(serviceStats).reduce((sum, stat) => sum + stat.count, 0),
      totalRevenue: Object.values(serviceStats).reduce((sum, stat) => sum + stat.revenue, 0),
      services: Object.values(serviceStats).sort((a, b) => b.revenue - a.revenue),
    };

    res.json(servicePerformance);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/services/veterinarian-performance', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const end = endDate ? new Date(endDate) : new Date();

    // Get records with veterinarian info
    const records = await prisma.record.findMany({
      where: {
        date: { gte: start, lte: end },
      },
    });

    // Group by veterinarian
    const vetStats = {};
    records.forEach(record => {
      const vet = record.veterinarian;
      if (!vetStats[vet]) {
        vetStats[vet] = {
          veterinarian: vet,
          consultations: 0,
          procedures: 0,
          surgeries: 0,
          totalServices: 0,
        };
      }

      vetStats[vet].totalServices++;

      // Categorize by service type
      if (record.type === 'consultation') {
        vetStats[vet].consultations++;
      } else if (record.type === 'surgery') {
        vetStats[vet].surgeries++;
      } else {
        vetStats[vet].procedures++;
      }
    });

    const veterinarianPerformance = {
      period: { start, end },
      veterinarians: Object.values(vetStats).sort((a, b) => b.totalServices - a.totalServices),
    };

    res.json(veterinarianPerformance);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/services/peak-hours', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const end = endDate ? new Date(endDate) : new Date();

    // Get appointments
    const appointments = await prisma.appointment.findMany({
      where: {
        date: { gte: start, lte: end },
        status: 'scheduled',
      },
    });

    // Group by hour
    const hourlyStats = {};
    appointments.forEach(appointment => {
      const hour = appointment.date.getHours();
      if (!hourlyStats[hour]) {
        hourlyStats[hour] = {
          hour,
          count: 0,
          services: {},
        };
      }
      hourlyStats[hour].count++;
    });

    const peakHours = {
      period: { start, end },
      hourlyDistribution: Object.values(hourlyStats).sort((a, b) => b.count - a.count),
      peakHour: Object.values(hourlyStats).reduce((max, curr) =>
        curr.count > max.count ? curr : max, { count: 0 }),
    };

    res.json(peakHours);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Inventory Reports
router.get('/inventory/turnover', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), 0, 1);
    const end = endDate ? new Date(endDate) : new Date();

    // Get all products
    const products = await prisma.product.findMany({
      where: { status: 'active' },
      include: {
        sales: {
          where: {
            sale: {
              status: 'completed',
              createdAt: { gte: start, lte: end },
            },
          },
        },
        movements: {
          where: {
            createdAt: { gte: start, lte: end },
          },
        },
      },
    });

    const inventoryTurnover = products.map(product => {
      const salesQuantity = product.sales.reduce((sum, sale) => sum + sale.quantity, 0);
      const avgInventory = product.stock; // Simplified - should calculate average over period
      const turnoverRatio = avgInventory > 0 ? salesQuantity / avgInventory : 0;

      return {
        product: {
          id: product.id,
          name: product.name,
          category: product.category,
        },
        currentStock: product.stock,
        salesQuantity,
        avgInventory,
        turnoverRatio,
        turnoverDays: turnoverRatio > 0 ? 365 / turnoverRatio : 0,
        status: turnoverRatio < 1 ? 'slow' : turnoverRatio > 4 ? 'fast' : 'optimal',
      };
    }).sort((a, b) => b.turnoverRatio - a.turnoverRatio);

    res.json({
      period: { start, end },
      products: inventoryTurnover,
      summary: {
        totalProducts: inventoryTurnover.length,
        slowMoving: inventoryTurnover.filter(p => p.status === 'slow').length,
        optimal: inventoryTurnover.filter(p => p.status === 'optimal').length,
        fastMoving: inventoryTurnover.filter(p => p.status === 'fast').length,
        avgTurnoverRatio: inventoryTurnover.reduce((sum, p) => sum + p.turnoverRatio, 0) / inventoryTurnover.length,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/inventory/expiry-analysis', async (req, res) => {
  try {
    // This would require expiry date fields in the Product model
    // For now, return a placeholder structure
    const expiryAnalysis = {
      expiringSoon: [], // Products expiring in next 30 days
      expired: [], // Already expired products
      summary: {
        totalProducts: 0,
        expiringSoon: 0,
        expired: 0,
        healthyStock: 0,
      },
    };

    res.json(expiryAnalysis);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/inventory/purchase-recommendations', async (req, res) => {
  try {
    const { months = 3 } = req.query;

    // Get sales data for the last N months
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - parseInt(months));

    const sales = await prisma.saleItem.findMany({
      where: {
        sale: {
          status: 'completed',
          createdAt: { gte: startDate, lte: endDate },
        },
        productId: { not: null },
      },
      include: { product: true },
    });

    // Calculate average monthly sales per product
    const productSales = {};
    sales.forEach(item => {
      if (item.product) {
        const productId = item.product.id;
        if (!productSales[productId]) {
          productSales[productId] = {
            product: item.product,
            totalSold: 0,
            months: parseInt(months),
          };
        }
        productSales[productId].totalSold += item.quantity;
      }
    });

    const recommendations = Object.values(productSales).map(stat => {
      const monthlyAvg = stat.totalSold / stat.months;
      const recommendedStock = Math.ceil(monthlyAvg * 2); // Keep 2 months stock
      const reorderPoint = Math.ceil(monthlyAvg * 1.5); // Reorder at 1.5 months

      return {
        product: stat.product,
        monthlyAverage: monthlyAvg,
        currentStock: stat.product.stock,
        recommendedStock,
        reorderPoint,
        status: stat.product.stock <= reorderPoint ? 'reorder' : 'sufficient',
        monthsToDepletion: stat.product.stock / monthlyAvg,
      };
    }).sort((a, b) => a.monthsToDepletion - b.monthsToDepletion);

    res.json({
      period: { start: startDate, end: endDate, months: parseInt(months) },
      recommendations: recommendations.filter(r => r.status === 'reorder'),
      summary: {
        totalProducts: recommendations.length,
        needReorder: recommendations.filter(r => r.status === 'reorder').length,
        sufficient: recommendations.filter(r => r.status === 'sufficient').length,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Dashboard Metrics
router.get('/dashboard/metrics', async (req, res) => {
  try {
    const { period = 'monthly' } = req.query;

    // Calculate date range
    const endDate = new Date();
    let startDate = new Date();

    switch (period) {
      case 'daily':
        startDate.setDate(startDate.getDate() - 1);
        break;
      case 'weekly':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'monthly':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case 'yearly':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
    }

    // Financial metrics
    const sales = await prisma.sale.findMany({
      where: {
        status: 'completed',
        createdAt: { gte: startDate, lte: endDate },
      },
    });

    const expenses = await prisma.financialTransaction.findMany({
      where: {
        type: 'expense',
        date: { gte: startDate, lte: endDate },
      },
    });

    // Operational metrics
    const appointments = await prisma.appointment.findMany({
      where: {
        date: { gte: startDate, lte: endDate },
      },
    });

    const patients = await prisma.patient.findMany({
      where: {
        createdAt: { gte: startDate, lte: endDate },
      },
    });

    // Customer metrics
    const surveys = await prisma.surveyResponse.findMany({
      where: {
        submittedAt: { gte: startDate, lte: endDate },
      },
    });

    // Inventory metrics
    const lowStockProducts = await prisma.product.findMany({
      where: {
        status: 'active',
        stock: { lte: prisma.product.fields.minStock },
      },
    });

    const metrics = [
      {
        name: 'Total Revenue',
        category: 'financial',
        value: sales.reduce((sum, s) => sum + s.totalAmount, 0),
        unit: 'currency',
        period,
        date: endDate,
      },
      {
        name: 'Total Expenses',
        category: 'financial',
        value: expenses.reduce((sum, e) => sum + e.amount, 0),
        unit: 'currency',
        period,
        date: endDate,
      },
      {
        name: 'Net Profit',
        category: 'financial',
        value: sales.reduce((sum, s) => sum + s.totalAmount, 0) -
               expenses.reduce((sum, e) => sum + e.amount, 0),
        unit: 'currency',
        period,
        date: endDate,
      },
      {
        name: 'Total Appointments',
        category: 'operational',
        value: appointments.length,
        unit: 'count',
        period,
        date: endDate,
      },
      {
        name: 'New Patients',
        category: 'operational',
        value: patients.length,
        unit: 'count',
        period,
        date: endDate,
      },
      {
        name: 'Average Rating',
        category: 'customer',
        value: surveys.length > 0 ?
          surveys.reduce((sum, s) => sum + (s.rating || 0), 0) / surveys.length : 0,
        unit: 'percentage',
        period,
        date: endDate,
      },
      {
        name: 'Low Stock Items',
        category: 'inventory',
        value: lowStockProducts.length,
        unit: 'count',
        period,
        date: endDate,
      },
    ];

    res.json(metrics);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Report Templates
router.get('/templates', async (req, res) => {
  try {
    const templates = await prisma.reportTemplate.findMany({
      where: { isActive: true },
    });
    res.json(templates);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Generate Report
router.post('/generate', async (req, res) => {
  try {
    const { templateId, parameters, format = 'json' } = req.body;

    const template = await prisma.reportTemplate.findUnique({
      where: { id: templateId },
    });

    if (!template) {
      return res.status(404).json({ message: 'Template not found' });
    }

    // Generate report based on template type
    let reportData = {};

    switch (template.type) {
      case 'financial':
        if (template.name.includes('Balance')) {
          const balanceSheet = await generateBalanceSheet(parameters);
          reportData = balanceSheet;
        } else if (template.name.includes('Income')) {
          const incomeStatement = await generateIncomeStatement(parameters);
          reportData = incomeStatement;
        }
        break;
      case 'service':
        const serviceReport = await generateServiceReport(parameters);
        reportData = serviceReport;
        break;
      case 'inventory':
        const inventoryReport = await generateInventoryReport(parameters);
        reportData = inventoryReport;
        break;
    }

    // Save generated report
    const generatedReport = await prisma.generatedReport.create({
      data: {
        templateId,
        title: `${template.name} - ${new Date().toLocaleDateString()}`,
        parameters: JSON.stringify(parameters),
        data: JSON.stringify(reportData),
        format,
        generatedBy: 'system', // In real app, get from auth
      },
    });

    res.status(201).json({
      ...generatedReport,
      reportData,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Helper functions for report generation
async function generateBalanceSheet(parameters) {
  const { date } = parameters;
  const reportDate = date ? new Date(date) : new Date();

  // Similar logic as the balance sheet endpoint
  const cashTransactions = await prisma.financialTransaction.findMany({
    where: {
      type: 'income',
      date: { lte: reportDate },
    },
  });

  const expenses = await prisma.financialTransaction.findMany({
    where: {
      type: 'expense',
      date: { lte: reportDate },
    },
  });

  const accountsReceivable = await prisma.accountReceivable.findMany({
    where: {
      status: { in: ['pending', 'overdue'] },
      createdAt: { lte: reportDate },
    },
  });

  const inventory = await prisma.product.findMany({
    where: { status: 'active' },
  });

  const accountsPayable = await prisma.accountPayable.findMany({
    where: {
      status: { in: ['pending', 'overdue'] },
      createdAt: { lte: reportDate },
    },
  });

  const pendingTaxes = await prisma.taxCalculation.findMany({
    where: {
      status: 'calculated',
      dueDate: { lte: reportDate },
    },
  });

  const totalCash = cashTransactions.reduce((sum, t) => sum + t.amount, 0) -
                   expenses.reduce((sum, t) => sum + t.amount, 0);

  const totalReceivables = accountsReceivable.reduce((sum, ar) => sum + ar.amount, 0);
  const totalInventory = inventory.reduce((sum, p) => sum + (p.stock * p.price), 0);
  const totalAssets = totalCash + totalReceivables + totalInventory;

  const totalPayables = accountsPayable.reduce((sum, ap) => sum + ap.amount, 0);
  const totalTaxLiabilities = pendingTaxes.reduce((sum, tax) => sum + tax.taxAmount, 0);
  const totalLiabilities = totalPayables + totalTaxLiabilities;

  return {
    date: reportDate,
    assets: {
      cash: totalCash,
      accountsReceivable: totalReceivables,
      inventory: totalInventory,
      total: totalAssets,
    },
    liabilities: {
      accountsPayable: totalPayables,
      taxLiabilities: totalTaxLiabilities,
      total: totalLiabilities,
    },
    equity: {
      netWorth: totalAssets - totalLiabilities,
    },
  };
}

async function generateIncomeStatement(parameters) {
  const { startDate, endDate } = parameters;
  const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), 0, 1);
  const end = endDate ? new Date(endDate) : new Date();

  const sales = await prisma.sale.findMany({
    where: {
      status: 'completed',
      createdAt: { gte: start, lte: end },
    },
    include: { items: true },
  });

  const expenses = await prisma.financialTransaction.findMany({
    where: {
      type: 'expense',
      date: { gte: start, lte: end },
    },
  });

  const taxes = await prisma.taxCalculation.findMany({
    where: {
      status: 'paid',
      paymentDate: { gte: start, lte: end },
    },
  });

  const totalRevenue = sales.reduce((sum, sale) => sum + sale.totalAmount, 0);
  const costOfGoodsSold = sales.reduce((sum, sale) =>
    sum + sale.items.reduce((itemSum, item) =>
      itemSum + (item.product?.cost || 0) * item.quantity, 0), 0);

  const grossProfit = totalRevenue - costOfGoodsSold;
  const operatingExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const taxExpenses = taxes.reduce((sum, tax) => sum + tax.taxAmount, 0);
  const netIncome = grossProfit - operatingExpenses - taxExpenses;

  return {
    period: { start, end },
    revenue: totalRevenue,
    costOfGoodsSold,
    grossProfit,
    operatingExpenses,
    taxExpenses,
    netIncome,
    margins: {
      grossMargin: totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0,
      netMargin: totalRevenue > 0 ? (netIncome / totalRevenue) * 100 : 0,
    },
  };
}

async function generateServiceReport(parameters) {
  const { startDate, endDate } = parameters;
  const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const end = endDate ? new Date(endDate) : new Date();

  const sales = await prisma.sale.findMany({
    where: {
      status: 'completed',
      type: 'service',
      createdAt: { gte: start, lte: end },
    },
    include: {
      items: {
        include: { service: true },
      },
    },
  });

  const serviceStats = {};
  sales.forEach(sale => {
    sale.items.forEach(item => {
      if (item.service) {
        const serviceId = item.service.id;
        if (!serviceStats[serviceId]) {
          serviceStats[serviceId] = {
            service: item.service.name,
            count: 0,
            revenue: 0,
          };
        }
        serviceStats[serviceId].count += item.quantity;
        serviceStats[serviceId].revenue += item.total;
      }
    });
  });

  return {
    period: { start, end },
    services: Object.values(serviceStats).sort((a, b) => b.revenue - a.revenue),
  };
}

async function generateInventoryReport(parameters) {
  const { startDate, endDate } = parameters;
  const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), 0, 1);
  const end = endDate ? new Date(endDate) : new Date();

  const products = await prisma.product.findMany({
    where: { status: 'active' },
    include: {
      sales: {
        where: {
          sale: {
            status: 'completed',
            createdAt: { gte: start, lte: end },
          },
        },
      },
    },
  });

  const inventoryReport = products.map(product => {
    const salesQuantity = product.sales.reduce((sum, sale) => sum + sale.quantity, 0);
    const turnoverRatio = product.stock > 0 ? salesQuantity / product.stock : 0;

    return {
      product: product.name,
      category: product.category,
      currentStock: product.stock,
      salesQuantity,
      turnoverRatio,
      value: product.stock * product.price,
    };
  });

  return {
    period: { start, end },
    products: inventoryReport.sort((a, b) => b.value - a.value),
  };
}

export default router;
