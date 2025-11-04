import express from 'express';
import { prisma } from '../index.js';

const router = express.Router();

// Get all products
router.get('/products', async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      where: { status: 'active' },
      orderBy: { name: 'asc' },
    });
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create product
router.post('/products', async (req, res) => {
  try {
    const { name, description, price, cost, category, stock, minStock, barcode, unit } = req.body;
    const product = await prisma.product.create({
      data: {
        name,
        description,
        price,
        cost,
        category,
        stock,
        minStock,
        barcode,
        unit,
      },
    });
    res.status(201).json(product);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all services
router.get('/services', async (req, res) => {
  try {
    const services = await prisma.service.findMany({
      where: { status: 'active' },
      orderBy: { name: 'asc' },
    });
    res.json(services);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create service
router.post('/services', async (req, res) => {
  try {
    const { name, description, price, category, duration } = req.body;
    const service = await prisma.service.create({
      data: {
        name,
        description,
        price,
        category,
        duration,
      },
    });
    res.status(201).json(service);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all sales
router.get('/sales', async (req, res) => {
  try {
    const sales = await prisma.sale.findMany({
      include: {
        owner: true,
        items: {
          include: {
            product: true,
            service: true,
          },
        },
        fiscalDoc: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    res.json(sales);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create sale
router.post('/sales', async (req, res) => {
  try {
    const { type, ownerId, items, discount, paymentMethod, dueDate, notes } = req.body;

    // Calculate totals
    let subtotal = 0;
    for (const item of items) {
      subtotal += item.total;
    }

    const taxAmount = await calculateTax(type, subtotal, items);
    const totalAmount = subtotal - discount + taxAmount;

    // Generate sale number
    const saleNumber = await generateSaleNumber();

    const sale = await prisma.sale.create({
      data: {
        number: saleNumber,
        type,
        totalAmount,
        discount,
        taxAmount,
        paymentMethod,
        dueDate: dueDate ? new Date(dueDate) : null,
        notes,
        ownerId,
        items: {
          create: items.map(item => ({
            productId: item.productId,
            serviceId: item.serviceId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discount: item.discount || 0,
            total: item.total,
          })),
        },
      },
      include: {
        owner: true,
        items: {
          include: {
            product: true,
            service: true,
          },
        },
      },
    });

    res.status(201).json(sale);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Generate fiscal document (NFS-e or NF-e)
router.post('/sales/:id/fiscal-document', async (req, res) => {
  try {
    const { id } = req.params;
    const { type } = req.body; // 'nfse' or 'nfe'

    const sale = await prisma.sale.findUnique({
      where: { id },
      include: {
        owner: true,
        items: {
          include: {
            product: true,
            service: true,
          },
        },
      },
    });

    if (!sale) {
      return res.status(404).json({ message: 'Sale not found' });
    }

    // Generate fiscal document number
    const fiscalNumber = await generateFiscalNumber(type);

    // Generate XML content (simplified for demo)
    const xmlContent = generateFiscalXML(sale, type, fiscalNumber);

    // Generate access key for NF-e
    const accessKey = type === 'nfe' ? generateAccessKey() : null;

    const fiscalDoc = await prisma.fiscalDocument.create({
      data: {
        type,
        number: fiscalNumber,
        series: '001',
        accessKey,
        xmlContent,
        saleId: id,
        status: 'authorized', // In real implementation, this would be 'pending' until authorized
        authorizationDate: new Date(),
      },
    });

    // Update sale status
    await prisma.sale.update({
      where: { id },
      data: { status: 'completed' },
    });

    res.status(201).json(fiscalDoc);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get fiscal documents
router.get('/fiscal-documents', async (req, res) => {
  try {
    const documents = await prisma.fiscalDocument.findMany({
      include: {
        sale: {
          include: {
            owner: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    res.json(documents);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get tax rules
router.get('/tax-rules', async (req, res) => {
  try {
    const taxRules = await prisma.taxRule.findMany({
      where: { isActive: true },
    });
    res.json(taxRules);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Helper functions
async function calculateTax(saleType, subtotal, items) {
  // Simplified tax calculation for demonstration
  // In a real implementation, this would use the TaxRule model and complex tax calculation logic

  if (saleType === 'service') {
    // ISS calculation (simplified)
    const issRate = 0.05; // 5% ISS
    return subtotal * issRate;
  } else {
    // ICMS + PIS + COFINS calculation (simplified)
    const icmsRate = 0.18; // 18% ICMS
    const pisRate = 0.0165; // 1.65% PIS
    const cofinsRate = 0.076; // 7.6% COFINS

    const icms = subtotal * icmsRate;
    const pis = subtotal * pisRate;
    const cofins = subtotal * cofinsRate;

    return icms + pis + cofins;
  }
}

async function generateSaleNumber() {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
  const count = await prisma.sale.count({
    where: {
      number: {
        startsWith: dateStr,
      },
    },
  });
  return `${dateStr}${(count + 1).toString().padStart(4, '0')}`;
}

async function generateFiscalNumber(type) {
  const today = new Date();
  const year = today.getFullYear().toString().slice(-2);
  const month = (today.getMonth() + 1).toString().padStart(2, '0');

  const count = await prisma.fiscalDocument.count({
    where: {
      type,
      number: {
        startsWith: `${year}${month}`,
      },
    },
  });

  return `${year}${month}${(count + 1).toString().padStart(8, '0')}`;
}

function generateAccessKey() {
  // Simplified access key generation for NF-e
  // In real implementation, this follows SEFAZ specifications
  const random = Math.random().toString(36).substring(2, 15);
  return `NFe${Date.now()}${random.toUpperCase()}`;
}

function generateFiscalXML(sale, type, fiscalNumber) {
  // Simplified XML generation
  // In real implementation, this would generate proper NFS-e or NF-e XML according to specifications

  if (type === 'nfse') {
    return `<?xml version="1.0" encoding="UTF-8"?>
<NFS-e>
  <Numero>${fiscalNumber}</Numero>
  <Serie>001</Serie>
  <DataEmissao>${new Date().toISOString()}</DataEmissao>
  <Prestador>
    <CNPJ>12345678000123</CNPJ>
    <RazaoSocial>Clinica Veterinaria Ltda</RazaoSocial>
  </Prestador>
  <Tomador>
    <Nome>${sale.owner?.name || 'Cliente'}</Nome>
    <Email>${sale.owner?.email || ''}</Email>
  </Tomador>
  <Servicos>
    ${sale.items.map(item => `
    <Servico>
      <Descricao>${item.service?.name || item.product?.name}</Descricao>
      <Valor>${item.total.toFixed(2)}</Valor>
    </Servico>`).join('')}
  </Servicos>
  <ValorTotal>${sale.totalAmount.toFixed(2)}</ValorTotal>
</NFS-e>`;
  } else {
    return `<?xml version="1.0" encoding="UTF-8"?>
<NFe>
  <infNFe Id="NFe${fiscalNumber}">
    <ide>
      <nNF>${fiscalNumber}</nNF>
      <serie>001</serie>
      <dhEmi>${new Date().toISOString()}</dhEmi>
    </ide>
    <emit>
      <CNPJ>12345678000123</CNPJ>
      <xNome>Clinica Veterinaria Ltda</xNome>
    </emit>
    <dest>
      <xNome>${sale.owner?.name || 'Cliente'}</xNome>
      <email>${sale.owner?.email || ''}</email>
    </dest>
    <det>
      ${sale.items.map((item, index) => `
      <prod>
        <nItem>${index + 1}</nItem>
        <xProd>${item.service?.name || item.product?.name}</xProd>
        <qCom>${item.quantity}</qCom>
        <vUnCom>${item.unitPrice.toFixed(2)}</vUnCom>
        <vProd>${item.total.toFixed(2)}</vProd>
      </prod>`).join('')}
    </det>
    <total>
      <vNF>${sale.totalAmount.toFixed(2)}</vNF>
    </total>
  </infNFe>
</NFe>`;
  }
}

export default router;
