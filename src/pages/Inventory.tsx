import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import axios from 'axios';

interface Product {
  id: string;
  name: string;
  category: string;
  stock: number;
  minStock: number;
  price: number;
  cost?: number;
  unit: string;
  isLowStock: boolean;
  stockStatus: string;
  movements: StockMovement[];
  _count: { sales: number };
}

interface StockMovement {
  id: string;
  type: string;
  quantity: number;
  reason: string;
  notes?: string;
  createdAt: string;
  user?: { name: string };
}

interface Commission {
  id: string;
  amount: number;
  percentage: number;
  type: string;
  status: string;
  paidAt?: string;
  createdAt: string;
  user: { name: string };
  sale: {
    number: string;
    owner?: { name: string };
  };
}

const Inventory = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [activeTab, setActiveTab] = useState('stock');

  // Stock adjustment form
  const [stockForm, setStockForm] = useState({
    productId: '',
    quantity: '',
    type: 'in',
    reason: 'adjustment',
    notes: '',
  });

  // Commission rule form
  const [commissionRuleForm, setCommissionRuleForm] = useState({
    name: '',
    userId: '',
    serviceType: '',
    percentage: '',
  });

  useEffect(() => {
    fetchProducts();
    fetchCommissions();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/inventory/products');
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const fetchCommissions = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/inventory/commissions');
      setCommissions(response.data);
    } catch (error) {
      console.error('Error fetching commissions:', error);
    }
  };

  const handleStockAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.patch(`http://localhost:5000/api/inventory/products/${stockForm.productId}/stock`, {
        quantity: parseInt(stockForm.quantity),
        type: stockForm.type,
        reason: stockForm.reason,
        notes: stockForm.notes,
      });

      setStockForm({
        productId: '',
        quantity: '',
        type: 'in',
        reason: 'adjustment',
        notes: '',
      });

      fetchProducts();
    } catch (error) {
      console.error('Error adjusting stock:', error);
    }
  };

  const handleCommissionRuleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/inventory/commission-rules', {
        ...commissionRuleForm,
        percentage: parseFloat(commissionRuleForm.percentage),
      });

      setCommissionRuleForm({
        name: '',
        userId: '',
        serviceType: '',
        percentage: '',
      });
    } catch (error) {
      console.error('Error creating commission rule:', error);
    }
  };

  const updateCommissionStatus = async (commissionId: string, status: string) => {
    try {
      await axios.patch(`http://localhost:5000/api/inventory/commissions/${commissionId}`, {
        status,
        paidAt: status === 'paid' ? new Date().toISOString() : null,
      });
      fetchCommissions();
    } catch (error) {
      console.error('Error updating commission:', error);
    }
  };

  const lowStockProducts = products.filter(p => p.isLowStock);
  const totalInventoryValue = products.reduce((sum, p) => sum + (p.stock * p.price), 0);
  const pendingCommissions = commissions.filter(c => c.status === 'pending');
  const totalPendingCommissions = pendingCommissions.reduce((sum, c) => sum + c.amount, 0);

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-8">Inventory & Commission Management</h1>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{products.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{lowStockProducts.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Inventory Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {totalInventoryValue.toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Pending Commissions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">R$ {totalPendingCommissions.toFixed(2)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-4 mb-8">
        <Button
          variant={activeTab === 'stock' ? 'default' : 'outline'}
          onClick={() => setActiveTab('stock')}
        >
          Stock Management
        </Button>
        <Button
          variant={activeTab === 'movements' ? 'default' : 'outline'}
          onClick={() => setActiveTab('movements')}
        >
          Stock Movements
        </Button>
        <Button
          variant={activeTab === 'commissions' ? 'default' : 'outline'}
          onClick={() => setActiveTab('commissions')}
        >
          Commissions
        </Button>
        <Button
          variant={activeTab === 'reports' ? 'default' : 'outline'}
          onClick={() => setActiveTab('reports')}
        >
          Reports
        </Button>
      </div>

      {/* Stock Management Tab */}
      {activeTab === 'stock' && (
        <div className="space-y-8">
          {/* Low Stock Alerts */}
          {lowStockProducts.length > 0 && (
            <Card className="border-red-200 bg-red-50">
              <CardHeader>
                <CardTitle className="text-red-800">⚠️ Low Stock Alerts</CardTitle>
                <CardDescription className="text-red-700">
                  These products need to be restocked
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {lowStockProducts.map((product) => (
                    <div key={product.id} className="flex justify-between items-center p-3 bg-white rounded border">
                      <div>
                        <p className="font-medium">{product.name}</p>
                        <p className="text-sm text-gray-600">
                          Current: {product.stock} {product.unit} | Min: {product.minStock} {product.unit}
                        </p>
                      </div>
                      <Button size="sm" variant="outline">
                        Order More
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Stock Adjustment Form */}
          <Card>
            <CardHeader>
              <CardTitle>Stock Adjustment</CardTitle>
              <CardDescription>Adjust product stock levels</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleStockAdjustment} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="productSelect">Product</Label>
                    <select
                      id="productSelect"
                      value={stockForm.productId}
                      onChange={(e) => setStockForm({...stockForm, productId: e.target.value})}
                      className="w-full p-2 border rounded"
                      required
                    >
                      <option value="">Select Product</option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name} (Current: {product.stock} {product.unit})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="adjustmentType">Type</Label>
                    <select
                      id="adjustmentType"
                      value={stockForm.type}
                      onChange={(e) => setStockForm({...stockForm, type: e.target.value})}
                      className="w-full p-2 border rounded"
                    >
                      <option value="in">Stock In (+)</option>
                      <option value="out">Stock Out (-)</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="quantity">Quantity</Label>
                    <Input
                      id="quantity"
                      type="number"
                      value={stockForm.quantity}
                      onChange={(e) => setStockForm({...stockForm, quantity: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="reason">Reason</Label>
                    <select
                      id="reason"
                      value={stockForm.reason}
                      onChange={(e) => setStockForm({...stockForm, reason: e.target.value})}
                      className="w-full p-2 border rounded"
                    >
                      <option value="purchase">Purchase</option>
                      <option value="sale">Sale</option>
                      <option value="adjustment">Adjustment</option>
                      <option value="return">Return</option>
                      <option value="loss">Loss/Damage</option>
                    </select>
                  </div>
                </div>
                <div>
                  <Label htmlFor="notes">Notes</Label>
                  <Input
                    id="notes"
                    value={stockForm.notes}
                    onChange={(e) => setStockForm({...stockForm, notes: e.target.value})}
                    placeholder="Optional notes"
                  />
                </div>
                <Button type="submit">Adjust Stock</Button>
              </form>
            </CardContent>
          </Card>

          {/* Products List */}
          <Card>
            <CardHeader>
              <CardTitle>Product Inventory</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {products.map((product) => (
                  <div key={product.id} className="flex justify-between items-center p-4 border rounded">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <h3 className="font-medium">{product.name}</h3>
                        <span className={`px-2 py-1 text-xs rounded ${
                          product.stockStatus === 'low' ? 'bg-red-100 text-red-800' :
                          product.stockStatus === 'warning' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {product.stockStatus === 'low' ? 'Low Stock' :
                           product.stockStatus === 'warning' ? 'Warning' : 'Good'}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">
                        Stock: {product.stock} {product.unit} | Min: {product.minStock} {product.unit}
                      </p>
                      <p className="text-sm text-gray-600">
                        Price: R$ {product.price.toFixed(2)} | Value: R$ {(product.stock * product.price).toFixed(2)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Sales: {product._count.sales}</p>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setStockForm({...stockForm, productId: product.id})}
                      >
                        Adjust
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Stock Movements Tab */}
      {activeTab === 'movements' && (
        <Card>
          <CardHeader>
            <CardTitle>Stock Movements</CardTitle>
            <CardDescription>Track all inventory movements</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {products.flatMap(product =>
                product.movements.map(movement => (
                  <div key={movement.id} className="flex justify-between items-center p-4 border rounded">
                    <div>
                      <p className="font-medium">{product.name}</p>
                      <p className="text-sm text-gray-600">
                        {movement.type === 'in' ? '+' : '-'}{movement.quantity} {product.unit} • {movement.reason}
                      </p>
                      {movement.notes && (
                        <p className="text-sm text-gray-600">{movement.notes}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">
                        {new Date(movement.createdAt).toLocaleDateString()}
                      </p>
                      {movement.user && (
                        <p className="text-sm text-gray-600">By: {movement.user.name}</p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Commissions Tab */}
      {activeTab === 'commissions' && (
        <div className="space-y-8">
          {/* Commission Rules Form */}
          <Card>
            <CardHeader>
              <CardTitle>Add Commission Rule</CardTitle>
              <CardDescription>Set commission rates for employees</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCommissionRuleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="ruleName">Rule Name</Label>
                    <Input
                      id="ruleName"
                      value={commissionRuleForm.name}
                      onChange={(e) => setCommissionRuleForm({...commissionRuleForm, name: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="percentage">Percentage</Label>
                    <Input
                      id="percentage"
                      type="number"
                      step="0.01"
                      value={commissionRuleForm.percentage}
                      onChange={(e) => setCommissionRuleForm({...commissionRuleForm, percentage: e.target.value})}
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="userId">Employee</Label>
                    <Input
                      id="userId"
                      value={commissionRuleForm.userId}
                      onChange={(e) => setCommissionRuleForm({...commissionRuleForm, userId: e.target.value})}
                      placeholder="Employee ID"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="serviceType">Service Type (Optional)</Label>
                    <Input
                      id="serviceType"
                      value={commissionRuleForm.serviceType}
                      onChange={(e) => setCommissionRuleForm({...commissionRuleForm, serviceType: e.target.value})}
                      placeholder="e.g., grooming, consultation"
                    />
                  </div>
                </div>
                <Button type="submit">Create Rule</Button>
              </form>
            </CardContent>
          </Card>

          {/* Commissions List */}
          <Card>
            <CardHeader>
              <CardTitle>Commission Payments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {commissions.map((commission) => (
                  <div key={commission.id} className="flex justify-between items-center p-4 border rounded">
                    <div>
                      <p className="font-medium">{commission.user.name}</p>
                      <p className="text-sm text-gray-600">
                        Sale #{commission.sale.number} • {commission.type} • {commission.percentage}%
                      </p>
                      {commission.sale.owner && (
                        <p className="text-sm text-gray-600">Client: {commission.sale.owner.name}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-bold">R$ {commission.amount.toFixed(2)}</p>
                      <p className={`text-sm ${
                        commission.status === 'paid' ? 'text-green-600' :
                        commission.status === 'pending' ? 'text-yellow-600' : 'text-red-600'
                      }`}>
                        {commission.status}
                      </p>
                      {commission.status === 'pending' && (
                        <Button
                          size="sm"
                          onClick={() => updateCommissionStatus(commission.id, 'paid')}
                        >
                          Mark as Paid
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Reports Tab */}
      {activeTab === 'reports' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card>
              <CardHeader>
                <CardTitle>Inventory Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span>Total Products:</span>
                    <span className="font-bold">{products.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Low Stock Items:</span>
                    <span className="font-bold text-red-600">{lowStockProducts.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total Inventory Value:</span>
                    <span className="font-bold">R$ {totalInventoryValue.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Average Stock Level:</span>
                    <span className="font-bold">
                      {products.length > 0 ? (products.reduce((sum, p) => sum + p.stock, 0) / products.length).toFixed(1) : 0}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Commission Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span>Total Commissions:</span>
                    <span className="font-bold">{commissions.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Pending Payments:</span>
                    <span className="font-bold text-yellow-600">{pendingCommissions.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Pending Amount:</span>
                    <span className="font-bold text-yellow-600">R$ {totalPendingCommissions.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Paid This Month:</span>
                    <span className="font-bold text-green-600">
                      R$ {commissions
                        .filter(c => c.status === 'paid' &&
                          new Date(c.paidAt || '').getMonth() === new Date().getMonth())
                        .reduce((sum, c) => sum + c.amount, 0)
                        .toFixed(2)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Top Selling Products</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {products
                  .sort((a, b) => b._count.sales - a._count.sales)
                  .slice(0, 10)
                  .map((product) => (
                    <div key={product.id} className="flex justify-between items-center p-3 border rounded">
                      <div>
                        <p className="font-medium">{product.name}</p>
                        <p className="text-sm text-gray-600">{product.category}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">{product._count.sales} sales</p>
                        <p className="text-sm text-gray-600">Stock: {product.stock} {product.unit}</p>
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default Inventory;
