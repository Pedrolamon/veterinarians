import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import axios from 'axios';

interface DashboardMetric {
  name: string;
  category: string;
  value: number;
  target?: number;
  unit: string;
  period: string;
  date: string;
}

interface FinancialReport {
  period: { start: string; end: string };
  revenue: { total: number; breakdown: { services: number; products: number } };
  costOfGoodsSold: number;
  grossProfit: number;
  operatingExpenses: number;
  taxExpenses: number;
  netIncome: number;
  margins: { grossMargin: number; netMargin: number };
}

interface ServiceReport {
  period: { start: string; end: string };
  totalServices: number;
  totalRevenue: number;
  services: Array<{
    service: { name: string };
    count: number;
    revenue: number;
    avgPrice: number;
  }>;
}

interface InventoryReport {
  period: { start: string; end: string };
  products: Array<{
    product: { name: string; category: string };
    currentStock: number;
    salesQuantity: number;
    turnoverRatio: number;
    turnoverDays: number;
    status: string;
  }>;
  summary: {
    totalProducts: number;
    slowMoving: number;
    optimal: number;
    fastMoving: number;
    avgTurnoverRatio: number;
  };
}

const Reports = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboardMetrics, setDashboardMetrics] = useState<DashboardMetric[]>([]);
  const [financialReport, setFinancialReport] = useState<FinancialReport | null>(null);
  const [serviceReport, setServiceReport] = useState<ServiceReport | null>(null);
  const [inventoryReport, setInventoryReport] = useState<InventoryReport | null>(null);

  // Date filters
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    fetchDashboardMetrics();
  }, []);

  const fetchDashboardMetrics = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/reports/dashboard/metrics');
      setDashboardMetrics(response.data);
    } catch (error) {
      console.error('Error fetching dashboard metrics:', error);
    }
  };

  const generateFinancialReport = async (type: 'income-statement' | 'balance-sheet' | 'cash-flow') => {
    try {
      const response = await axios.get(`http://localhost:5000/api/reports/financial/${type}`, {
        params: dateRange,
      });

      if (type === 'income-statement') {
        setFinancialReport(response.data);
      }
      setActiveTab('financial');
    } catch (error) {
      console.error('Error generating financial report:', error);
    }
  };

  const generateServiceReport = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/reports/services/performance', {
        params: dateRange,
      });
      setServiceReport(response.data);
      setActiveTab('services');
    } catch (error) {
      console.error('Error generating service report:', error);
    }
  };

  const generateInventoryReport = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/reports/inventory/turnover', {
        params: dateRange,
      });
      setInventoryReport(response.data);
      setActiveTab('inventory');
    } catch (error) {
      console.error('Error generating inventory report:', error);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const formatPercentage = (value: number) => {
    return `${value.toFixed(1)}%`;
  };

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-8">Reports & Analytics</h1>

      {/* Date Range Filter */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Report Period</CardTitle>
          <CardDescription>Select the date range for your reports</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="startDate">Start Date</Label>
              <Input
                id="startDate"
                type="date"
                value={dateRange.startDate}
                onChange={(e) => setDateRange({...dateRange, startDate: e.target.value})}
              />
            </div>
            <div>
              <Label htmlFor="endDate">End Date</Label>
              <Input
                id="endDate"
                type="date"
                value={dateRange.endDate}
                onChange={(e) => setDateRange({...dateRange, endDate: e.target.value})}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Navigation Tabs */}
      <div className="flex space-x-4 mb-8">
        <Button
          variant={activeTab === 'dashboard' ? 'default' : 'outline'}
          onClick={() => setActiveTab('dashboard')}
        >
          Dashboard
        </Button>
        <Button
          variant={activeTab === 'financial' ? 'default' : 'outline'}
          onClick={() => setActiveTab('financial')}
        >
          Financial Reports
        </Button>
        <Button
          variant={activeTab === 'services' ? 'default' : 'outline'}
          onClick={() => setActiveTab('services')}
        >
          Service Analytics
        </Button>
        <Button
          variant={activeTab === 'inventory' ? 'default' : 'outline'}
          onClick={() => setActiveTab('inventory')}
        >
          Inventory Reports
        </Button>
      </div>

      {/* Dashboard Tab */}
      {activeTab === 'dashboard' && (
        <div className="space-y-8">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {dashboardMetrics.map((metric, index) => (
              <Card key={index}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{metric.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {metric.unit === 'currency' ? formatCurrency(metric.value) :
                     metric.unit === 'percentage' ? formatPercentage(metric.value) :
                     metric.value}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {metric.period} period
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Quick Report Generators */}
          <Card>
            <CardHeader>
              <CardTitle>Generate Reports</CardTitle>
              <CardDescription>Quick access to generate detailed reports</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <h3 className="font-medium">Financial Reports</h3>
                  <div className="space-y-2">
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => generateFinancialReport('income-statement')}
                    >
                      📊 Income Statement
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => generateFinancialReport('balance-sheet')}
                    >
                      📈 Balance Sheet
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => generateFinancialReport('cash-flow')}
                    >
                      💰 Cash Flow Statement
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="font-medium">Operational Reports</h3>
                  <div className="space-y-2">
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={generateServiceReport}
                    >
                      🏥 Service Performance
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => {/* Generate veterinarian report */}}
                    >
                      👨‍⚕️ Veterinarian Performance
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => {/* Generate peak hours report */}}
                    >
                      🕐 Peak Hours Analysis
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="font-medium">Inventory Reports</h3>
                  <div className="space-y-2">
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={generateInventoryReport}
                    >
                      📦 Inventory Turnover
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => {/* Generate purchase recommendations */}}
                    >
                      🛒 Purchase Recommendations
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => {/* Generate expiry analysis */}}
                    >
                      ⏰ Expiry Analysis
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Financial Reports Tab */}
      {activeTab === 'financial' && (
        <div className="space-y-8">
          {/* Financial Report Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Generate Financial Report</CardTitle>
              <CardDescription>Select the type of financial report to generate</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex space-x-4">
                <Button onClick={() => generateFinancialReport('income-statement')}>
                  Income Statement
                </Button>
                <Button onClick={() => generateFinancialReport('balance-sheet')}>
                  Balance Sheet
                </Button>
                <Button onClick={() => generateFinancialReport('cash-flow')}>
                  Cash Flow Statement
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Income Statement Display */}
          {financialReport && (
            <Card>
              <CardHeader>
                <CardTitle>Income Statement</CardTitle>
                <CardDescription>
                  Period: {new Date(financialReport.period.start).toLocaleDateString('pt-BR')} to {new Date(financialReport.period.end).toLocaleDateString('pt-BR')}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 border rounded">
                    <span className="font-medium">Total Revenue</span>
                    <span className="font-bold text-green-600">{formatCurrency(financialReport.revenue.total)}</span>
                  </div>

                  <div className="ml-4 space-y-2">
                    <div className="flex justify-between items-center p-2 border-l-2 border-gray-200">
                      <span>Services</span>
                      <span>{formatCurrency(financialReport.revenue.breakdown.services)}</span>
                    </div>
                    <div className="flex justify-between items-center p-2 border-l-2 border-gray-200">
                      <span>Products</span>
                      <span>{formatCurrency(financialReport.revenue.breakdown.products)}</span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center p-3 border rounded">
                    <span className="font-medium">Cost of Goods Sold</span>
                    <span className="text-red-600">{formatCurrency(financialReport.costOfGoodsSold)}</span>
                  </div>

                  <div className="flex justify-between items-center p-3 border rounded bg-blue-50">
                    <span className="font-medium">Gross Profit</span>
                    <span className="font-bold text-blue-600">{formatCurrency(financialReport.grossProfit)}</span>
                  </div>

                  <div className="flex justify-between items-center p-3 border rounded">
                    <span className="font-medium">Operating Expenses</span>
                    <span className="text-red-600">{formatCurrency(financialReport.operatingExpenses)}</span>
                  </div>

                  <div className="flex justify-between items-center p-3 border rounded">
                    <span className="font-medium">Tax Expenses</span>
                    <span className="text-red-600">{formatCurrency(financialReport.taxExpenses)}</span>
                  </div>

                  <div className="flex justify-between items-center p-3 border rounded bg-green-50">
                    <span className="font-bold">Net Income</span>
                    <span className="font-bold text-green-600">{formatCurrency(financialReport.netIncome)}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mt-6">
                    <div className="text-center p-3 border rounded">
                      <div className="text-2xl font-bold text-blue-600">
                        {formatPercentage(financialReport.margins.grossMargin)}
                      </div>
                      <div className="text-sm text-gray-600">Gross Margin</div>
                    </div>
                    <div className="text-center p-3 border rounded">
                      <div className="text-2xl font-bold text-green-600">
                        {formatPercentage(financialReport.margins.netMargin)}
                      </div>
                      <div className="text-sm text-gray-600">Net Margin</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Service Analytics Tab */}
      {activeTab === 'services' && (
        <div className="space-y-8">
          {/* Service Report Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Generate Service Report</CardTitle>
              <CardDescription>Analyze service performance and veterinarian productivity</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex space-x-4">
                <Button onClick={generateServiceReport}>
                  Service Performance
                </Button>
                <Button onClick={() => {/* Generate veterinarian report */}}>
                  Veterinarian Performance
                </Button>
                <Button onClick={() => {/* Generate peak hours report */}}>
                  Peak Hours Analysis
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Service Performance Display */}
          {serviceReport && (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm font-medium">Total Services</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{serviceReport.totalServices}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatCurrency(serviceReport.totalRevenue)}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm font-medium">Average Revenue per Service</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {formatCurrency(serviceReport.totalServices > 0 ? serviceReport.totalRevenue / serviceReport.totalServices : 0)}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Services Table */}
              <Card>
                <CardHeader>
                  <CardTitle>Service Performance Details</CardTitle>
                  <CardDescription>Breakdown by individual services</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {serviceReport.services.map((service, index) => (
                      <div key={index} className="flex justify-between items-center p-4 border rounded">
                        <div>
                          <h3 className="font-medium">{service.service.name}</h3>
                          <p className="text-sm text-gray-600">
                            {service.count} services performed
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">{formatCurrency(service.revenue)}</p>
                          <p className="text-sm text-gray-600">
                            Avg: {formatCurrency(service.avgPrice)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* Inventory Reports Tab */}
      {activeTab === 'inventory' && (
        <div className="space-y-8">
          {/* Inventory Report Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Generate Inventory Report</CardTitle>
              <CardDescription>Analyze inventory turnover and purchase recommendations</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex space-x-4">
                <Button onClick={generateInventoryReport}>
                  Inventory Turnover
                </Button>
                <Button onClick={() => {/* Generate purchase recommendations */}}>
                  Purchase Recommendations
                </Button>
                <Button onClick={() => {/* Generate expiry analysis */}}>
                  Expiry Analysis
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Inventory Turnover Display */}
          {inventoryReport && (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm font-medium">Total Products</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{inventoryReport.summary.totalProducts}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm font-medium">Slow Moving</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-red-600">{inventoryReport.summary.slowMoving}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm font-medium">Optimal</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-green-600">{inventoryReport.summary.optimal}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm font-medium">Avg Turnover Ratio</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{inventoryReport.summary.avgTurnoverRatio.toFixed(1)}</div>
                  </CardContent>
                </Card>
              </div>

              {/* Inventory Table */}
              <Card>
                <CardHeader>
                  <CardTitle>Inventory Turnover Analysis</CardTitle>
                  <CardDescription>Product performance and turnover metrics</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {inventoryReport.products.map((product, index) => (
                      <div key={index} className="flex justify-between items-center p-4 border rounded">
                        <div className="flex-1">
                          <h3 className="font-medium">{product.product.name}</h3>
                          <p className="text-sm text-gray-600">{product.product.category}</p>
                          <div className="flex items-center space-x-4 mt-2">
                            <span className={`px-2 py-1 text-xs rounded ${
                              product.status === 'slow' ? 'bg-red-100 text-red-800' :
                              product.status === 'optimal' ? 'bg-green-100 text-green-800' :
                              'bg-blue-100 text-blue-800'
                            }`}>
                              {product.status}
                            </span>
                            <span className="text-xs text-gray-600">
                              Turnover: {product.turnoverRatio.toFixed(1)}x
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">Stock: {product.currentStock}</p>
                          <p className="text-sm text-gray-600">
                            Sold: {product.salesQuantity}
                          </p>
                          <p className="text-sm text-gray-600">
                            Days: {product.turnoverDays.toFixed(0)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Reports;
