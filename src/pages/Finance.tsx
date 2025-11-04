import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import axios from 'axios';

interface Transaction {
  id: string;
  type: string;
  amount: number;
  description: string;
  category: string;
  date: string;
  paymentMethod?: string;
}

interface Invoice {
  id: string;
  number: string;
  type: string;
  amount: number;
  status: string;
  dueDate: string;
  patient?: { name: string };
  owner?: { name: string };
}

const Finance = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [activeTab, setActiveTab] = useState('cashflow');

  // Transaction form
  const [transactionForm, setTransactionForm] = useState({
    type: 'income',
    amount: '',
    description: '',
    category: '',
    date: '',
    paymentMethod: '',
  });

  // Invoice form
  const [invoiceForm, setInvoiceForm] = useState({
    number: '',
    type: 'service',
    amount: '',
    dueDate: '',
    patientId: '',
    ownerId: '',
  });

  useEffect(() => {
    fetchTransactions();
    fetchInvoices();
  }, []);

  const fetchTransactions = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/finance/transactions');
      setTransactions(response.data);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    }
  };

  const fetchInvoices = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/finance/invoices');
      setInvoices(response.data);
    } catch (error) {
      console.error('Error fetching invoices:', error);
    }
  };

  const handleTransactionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/finance/transactions', transactionForm);
      setTransactionForm({
        type: 'income',
        amount: '',
        description: '',
        category: '',
        date: '',
        paymentMethod: '',
      });
      fetchTransactions();
    } catch (error) {
      console.error('Error creating transaction:', error);
    }
  };

  const handleInvoiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/finance/invoices', invoiceForm);
      setInvoiceForm({
        number: '',
        type: 'service',
        amount: '',
        dueDate: '',
        patientId: '',
        ownerId: '',
      });
      fetchInvoices();
    } catch (error) {
      console.error('Error creating invoice:', error);
    }
  };

  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-8">Financial Management</h1>

      {/* Navigation Tabs */}
      <div className="flex space-x-4 mb-8">
        <Button
          variant={activeTab === 'cashflow' ? 'default' : 'outline'}
          onClick={() => setActiveTab('cashflow')}
        >
          Cash Flow
        </Button>
        <Button
          variant={activeTab === 'invoices' ? 'default' : 'outline'}
          onClick={() => setActiveTab('invoices')}
        >
          Invoices
        </Button>
        <Button
          variant={activeTab === 'accounts' ? 'default' : 'outline'}
          onClick={() => setActiveTab('accounts')}
        >
          Accounts
        </Button>
        <Button
          variant={activeTab === 'plans' ? 'default' : 'outline'}
          onClick={() => setActiveTab('plans')}
        >
          Plans & Packages
        </Button>
      </div>

      {/* Cash Flow Tab */}
      {activeTab === 'cashflow' && (
        <div className="space-y-8">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Total Income</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-green-600">
                  R$ {totalIncome.toFixed(2)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Total Expenses</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-red-600">
                  R$ {totalExpenses.toFixed(2)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Net Balance</CardTitle>
              </CardHeader>
              <CardContent>
                <p className={`text-2xl font-bold ${totalIncome - totalExpenses >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  R$ {(totalIncome - totalExpenses).toFixed(2)}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Add Transaction Form */}
          <Card>
            <CardHeader>
              <CardTitle>Add Transaction</CardTitle>
              <CardDescription>Record income or expense</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleTransactionSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="type">Type</Label>
                    <select
                      id="type"
                      value={transactionForm.type}
                      onChange={(e) => setTransactionForm({...transactionForm, type: e.target.value})}
                      className="w-full p-2 border rounded"
                    >
                      <option value="income">Income</option>
                      <option value="expense">Expense</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="amount">Amount</Label>
                    <Input
                      id="amount"
                      type="number"
                      step="0.01"
                      value={transactionForm.amount}
                      onChange={(e) => setTransactionForm({...transactionForm, amount: e.target.value})}
                      required
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Input
                    id="description"
                    value={transactionForm.description}
                    onChange={(e) => setTransactionForm({...transactionForm, description: e.target.value})}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="category">Category</Label>
                    <Input
                      id="category"
                      value={transactionForm.category}
                      onChange={(e) => setTransactionForm({...transactionForm, category: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="date">Date</Label>
                    <Input
                      id="date"
                      type="date"
                      value={transactionForm.date}
                      onChange={(e) => setTransactionForm({...transactionForm, date: e.target.value})}
                      required
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="paymentMethod">Payment Method</Label>
                  <Input
                    id="paymentMethod"
                    value={transactionForm.paymentMethod}
                    onChange={(e) => setTransactionForm({...transactionForm, paymentMethod: e.target.value})}
                  />
                </div>
                <Button type="submit">Add Transaction</Button>
              </form>
            </CardContent>
          </Card>

          {/* Transactions List */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Transactions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {transactions.slice(0, 10).map((transaction) => (
                  <div key={transaction.id} className="flex justify-between items-center p-4 border rounded">
                    <div>
                      <p className="font-medium">{transaction.description}</p>
                      <p className="text-sm text-gray-600">
                        {transaction.category} • {new Date(transaction.date).toLocaleDateString()}
                      </p>
                    </div>
                    <p className={`font-bold ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                      {transaction.type === 'income' ? '+' : '-'}R$ {transaction.amount.toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Invoices Tab */}
      {activeTab === 'invoices' && (
        <div className="space-y-8">
          {/* Add Invoice Form */}
          <Card>
            <CardHeader>
              <CardTitle>Create Invoice</CardTitle>
              <CardDescription>Generate electronic invoice</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleInvoiceSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="number">Invoice Number</Label>
                    <Input
                      id="number"
                      value={invoiceForm.number}
                      onChange={(e) => setInvoiceForm({...invoiceForm, number: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="type">Type</Label>
                    <select
                      id="type"
                      value={invoiceForm.type}
                      onChange={(e) => setInvoiceForm({...invoiceForm, type: e.target.value})}
                      className="w-full p-2 border rounded"
                    >
                      <option value="service">Service</option>
                      <option value="product">Product</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="amount">Amount</Label>
                    <Input
                      id="amount"
                      type="number"
                      step="0.01"
                      value={invoiceForm.amount}
                      onChange={(e) => setInvoiceForm({...invoiceForm, amount: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="dueDate">Due Date</Label>
                    <Input
                      id="dueDate"
                      type="date"
                      value={invoiceForm.dueDate}
                      onChange={(e) => setInvoiceForm({...invoiceForm, dueDate: e.target.value})}
                      required
                    />
                  </div>
                </div>
                <Button type="submit">Create Invoice</Button>
              </form>
            </CardContent>
          </Card>

          {/* Invoices List */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Invoices</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {invoices.map((invoice) => (
                  <div key={invoice.id} className="flex justify-between items-center p-4 border rounded">
                    <div>
                      <p className="font-medium">#{invoice.number}</p>
                      <p className="text-sm text-gray-600">
                        {invoice.type} • Due: {new Date(invoice.dueDate).toLocaleDateString()}
                      </p>
                      {invoice.patient && (
                        <p className="text-sm text-gray-600">Patient: {invoice.patient.name}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-bold">R$ {invoice.amount.toFixed(2)}</p>
                      <p className={`text-sm ${invoice.status === 'paid' ? 'text-green-600' : 'text-red-600'}`}>
                        {invoice.status}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Accounts Tab */}
      {activeTab === 'accounts' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card>
              <CardHeader>
                <CardTitle>Accounts Payable</CardTitle>
                <CardDescription>Manage expenses and bills</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">Accounts payable management coming soon...</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Accounts Receivable</CardTitle>
                <CardDescription>Track payments and receivables</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">Accounts receivable management coming soon...</p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Plans & Packages Tab */}
      {activeTab === 'plans' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card>
              <CardHeader>
                <CardTitle>Health Plans</CardTitle>
                <CardDescription>Manage veterinary health plans</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">Health plans management coming soon...</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Service Packages</CardTitle>
                <CardDescription>Manage service packages and subscriptions</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">Service packages management coming soon...</p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};

export default Finance;
