import express from 'express';
import { prisma } from '../index.js';

const router = express.Router();

// Get all products with stock information
router.get('/products', async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      where: { status: 'active' },
      include: {
        movements: {
          orderBy: { createdAt: 'desc' },
          take: 5, // Last 5 movements
        },
        _count: {
          select: { sales: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    // Add low stock alerts
    const productsWithAlerts = products.map(product => ({
      ...product,
      isLowStock: product.stock <= product.minStock,
      stockStatus: product.stock <= product.minStock ? 'low' :
                   product.stock <= product.minStock * 1.5 ? 'warning' : 'good',
    }));

    res.json(productsWithAlerts);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update product stock
router.patch('/products/:id/stock', async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity, type, reason, referenceId, notes, userId } = req.body;

    // Update product stock
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const newStock = type === 'in' ? product.stock + quantity : product.stock - quantity;

    if (newStock < 0) {
      return res.status(400).json({ message: 'Insufficient stock' });
    }

    await prisma.product.update({
      where: { id },
      data: { stock: newStock },
    });

    // Record stock movement
    await prisma.stockMovement.create({
      data: {
        productId: id,
        type,
        quantity,
        reason,
        referenceId,
        notes,
        userId,
      },
    });

    res.json({ message: 'Stock updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get stock movements
router.get('/stock-movements', async (req, res) => {
  try {
    const { productId, type, reason } = req.query;

    const where = {};
    if (productId) where.productId = productId;
    if (type) where.type = type;
    if (reason) where.reason = reason;

    const movements = await prisma.stockMovement.findMany({
      where,
      include: {
        product: true,
        user: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json(movements);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get low stock alerts
router.get('/low-stock-alerts', async (req, res) => {
  try {
    const lowStockProducts = await prisma.product.findMany({
      where: {
        status: 'active',
        stock: {
          lte: prisma.product.fields.minStock,
        },
      },
      orderBy: {
        stock: 'asc',
      },
    });

    res.json(lowStockProducts);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get commission rules
router.get('/commission-rules', async (req, res) => {
  try {
    const rules = await prisma.commissionRule.findMany({
      where: { isActive: true },
      include: {
        user: true,
      },
    });
    res.json(rules);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create commission rule
router.post('/commission-rules', async (req, res) => {
  try {
    const { name, userId, serviceType, percentage } = req.body;

    const rule = await prisma.commissionRule.create({
      data: {
        name,
        userId,
        serviceType,
        percentage,
      },
      include: {
        user: true,
      },
    });

    res.status(201).json(rule);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get commissions
router.get('/commissions', async (req, res) => {
  try {
    const { userId, status } = req.query;

    const where = {};
    if (userId) where.userId = userId;
    if (status) where.status = status;

    const commissions = await prisma.commission.findMany({
      where,
      include: {
        sale: {
          include: {
            owner: true,
          },
        },
        user: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json(commissions);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Calculate and create commissions for a sale
router.post('/sales/:saleId/calculate-commissions', async (req, res) => {
  try {
    const { saleId } = req.params;

    const sale = await prisma.sale.findUnique({
      where: { id: saleId },
      include: {
        items: {
          include: {
            service: true,
            product: true,
          },
        },
      },
    });

    if (!sale) {
      return res.status(404).json({ message: 'Sale not found' });
    }

    // Get commission rules
    const commissionRules = await prisma.commissionRule.findMany({
      where: { isActive: true },
    });

    const commissions = [];

    // Calculate commissions for each item
    for (const item of sale.items) {
      const applicableRules = commissionRules.filter(rule =>
        !rule.serviceType || rule.serviceType === (item.service?.category || item.product?.category)
      );

      for (const rule of applicableRules) {
        const commissionAmount = (item.total * rule.percentage) / 100;

        const commission = await prisma.commission.create({
          data: {
            saleId,
            userId: rule.userId,
            amount: commissionAmount,
            percentage: rule.percentage,
            type: item.serviceId ? 'service' : 'product',
          },
          include: {
            user: true,
            sale: true,
          },
        });

        commissions.push(commission);
      }
    }

    res.status(201).json(commissions);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update commission status
router.patch('/commissions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, paidAt } = req.body;

    const commission = await prisma.commission.update({
      where: { id },
      data: {
        status,
        paidAt: paidAt ? new Date(paidAt) : null,
      },
      include: {
        user: true,
        sale: true,
      },
    });

    res.json(commission);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get inventory report
router.get('/inventory-report', async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      where: { status: 'active' },
      include: {
        _count: {
          select: { sales: true },
        },
      },
    });

    const totalProducts = products.length;
    const lowStockProducts = products.filter(p => p.stock <= p.minStock).length;
    const totalValue = products.reduce((sum, p) => sum + (p.stock * p.price), 0);
    const totalCost = products.reduce((sum, p) => sum + (p.stock * (p.cost || 0)), 0);

    const report = {
      summary: {
        totalProducts,
        lowStockProducts,
        totalValue,
        totalCost,
        profitMargin: totalValue - totalCost,
      },
      products: products.map(p => ({
        id: p.id,
        name: p.name,
        category: p.category,
        stock: p.stock,
        minStock: p.minStock,
        price: p.price,
        cost: p.cost,
        value: p.stock * p.price,
        salesCount: p._count.sales,
        isLowStock: p.stock <= p.minStock,
      })),
    };

    res.json(report);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
