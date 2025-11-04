import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import axios from 'axios';

interface TaxCalculation {
  id: string;
  period: string;
  year: number;
  month?: number;
  grossRevenue: number;
  taxAmount: number;
  taxType: string;
  anexo?: string;
  aliquota: number;
  status: string;
  dueDate: string;
  paymentDate?: string;
  referenceNumber?: string;
}

interface MEIData {
  id: string;
  year: number;
  grossRevenue: number;
  expenses: number;
  homeOffice: boolean;
  ruralActivity: boolean;
  commercialActivity: boolean;
  status: string;
  declarationData?: string;
}

interface FiscalReminder {
  id: string;
  title: string;
  description: string;
  type: string;
  priority: string;
  dueDate: string;
  status: string;
  recurrence?: string;
}

interface FiscalEvent {
  id: string;
  eventName: string;
  eventType: string;
  description: string;
  date: string;
  priority: string;
  status: string;
}

const Tax = () => {
  const [activeTab, setActiveTab] = useState('das');

  // DAS Calculation
  const [dasForm, setDasForm] = useState({
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    grossRevenue: '',
  });
  const [taxCalculations, setTaxCalculations] = useState<TaxCalculation[]>([]);

  // MEI Declaration
  const [meiData, setMeiData] = useState<MEIData | null>(null);
  const [meiForm, setMeiForm] = useState({
    grossRevenue: '',
    expenses: '',
    homeOffice: false,
    ruralActivity: false,
    commercialActivity: false,
  });

  // Fiscal Reminders
  const [reminders, setReminders] = useState<FiscalReminder[]>([]);
  const [reminderForm, setReminderForm] = useState({
    title: '',
    description: '',
    type: 'tax_payment',
    priority: 'medium',
    dueDate: '',
    recurrence: '',
  });

  // Fiscal Calendar
  const [calendarEvents, setCalendarEvents] = useState<FiscalEvent[]>([]);
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());

  useEffect(() => {
    fetchTaxCalculations();
    fetchMEIData();
    fetchReminders();
    fetchCalendarEvents();
  }, []);

  const fetchTaxCalculations = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/tax/calculations');
      setTaxCalculations(response.data);
    } catch (error) {
      console.error('Error fetching tax calculations:', error);
    }
  };

  const fetchMEIData = async () => {
    try {
      const currentYear = new Date().getFullYear();
      const response = await axios.get(`http://localhost:5000/api/tax/mei-data/${currentYear}`);
      setMeiData(response.data);
      setMeiForm({
        grossRevenue: response.data.grossRevenue.toString(),
        expenses: response.data.expenses.toString(),
        homeOffice: response.data.homeOffice,
        ruralActivity: response.data.ruralActivity,
        commercialActivity: response.data.commercialActivity,
      });
    } catch (error) {
      console.error('Error fetching MEI data:', error);
    }
  };

  const fetchReminders = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/tax/reminders');
      setReminders(response.data);
    } catch (error) {
      console.error('Error fetching reminders:', error);
    }
  };

  const fetchCalendarEvents = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/tax/calendar?year=${calendarYear}`);
      setCalendarEvents(response.data);
    } catch (error) {
      console.error('Error fetching calendar events:', error);
    }
  };

  const handleDASCalculation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await axios.post('http://localhost:5000/api/tax/calculate-das', {
        year: parseInt(dasForm.year.toString()),
        month: parseInt(dasForm.month.toString()),
        grossRevenue: parseFloat(dasForm.grossRevenue),
      });

      setDasForm({
        year: new Date().getFullYear(),
        month: new Date().getMonth() + 1,
        grossRevenue: '',
      });

      fetchTaxCalculations();
    } catch (error) {
      console.error('Error calculating DAS:', error);
    }
  };

  const handleMEIUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meiData) return;

    try {
      await axios.patch(`http://localhost:5000/api/tax/mei-data/${meiData.id}`, {
        grossRevenue: parseFloat(meiForm.grossRevenue),
        expenses: parseFloat(meiForm.expenses),
        homeOffice: meiForm.homeOffice,
        ruralActivity: meiForm.ruralActivity,
        commercialActivity: meiForm.commercialActivity,
      });

      fetchMEIData();
    } catch (error) {
      console.error('Error updating MEI data:', error);
    }
  };

  const generateMEIDeclaration = async () => {
    if (!meiData) return;

    try {
      const response = await axios.post(`http://localhost:5000/api/tax/mei-data/${meiData.id}/generate-declaration`);
      alert('Declaração MEI gerada com sucesso!');
      fetchMEIData();
    } catch (error) {
      console.error('Error generating MEI declaration:', error);
    }
  };

  const handleReminderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/tax/reminders', reminderForm);
      setReminderForm({
        title: '',
        description: '',
        type: 'tax_payment',
        priority: 'medium',
        dueDate: '',
        recurrence: '',
      });
      fetchReminders();
    } catch (error) {
      console.error('Error creating reminder:', error);
    }
  };

  const generateFiscalCalendar = async () => {
    try {
      await axios.post(`http://localhost:5000/api/tax/calendar/generate/${calendarYear}`);
      fetchCalendarEvents();
    } catch (error) {
      console.error('Error generating fiscal calendar:', error);
    }
  };

  const updateTaxStatus = async (id: string, status: string) => {
    try {
      await axios.patch(`http://localhost:5000/api/tax/calculations/${id}`, { status });
      fetchTaxCalculations();
    } catch (error) {
      console.error('Error updating tax status:', error);
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-8">Tax & Fiscal Management</h1>

      {/* Navigation Tabs */}
      <div className="flex space-x-4 mb-8">
        <Button
          variant={activeTab === 'das' ? 'default' : 'outline'}
          onClick={() => setActiveTab('das')}
        >
          DAS Calculation
        </Button>
        <Button
          variant={activeTab === 'mei' ? 'default' : 'outline'}
          onClick={() => setActiveTab('mei')}
        >
          MEI Declaration
        </Button>
        <Button
          variant={activeTab === 'reminders' ? 'default' : 'outline'}
          onClick={() => setActiveTab('reminders')}
        >
          Fiscal Reminders
        </Button>
        <Button
          variant={activeTab === 'calendar' ? 'default' : 'outline'}
          onClick={() => setActiveTab('calendar')}
        >
          Fiscal Calendar
        </Button>
      </div>

      {/* DAS Calculation Tab */}
      {activeTab === 'das' && (
        <div className="space-y-8">
          {/* DAS Calculator */}
          <Card>
            <CardHeader>
              <CardTitle>Calculate DAS (Simples Nacional)</CardTitle>
              <CardDescription>
                Calculate monthly tax for veterinary services under Simples Nacional
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleDASCalculation} className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="year">Year</Label>
                    <Input
                      id="year"
                      type="number"
                      value={dasForm.year}
                      onChange={(e) => setDasForm({...dasForm, year: parseInt(e.target.value)})}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="month">Month</Label>
                    <select
                      id="month"
                      value={dasForm.month}
                      onChange={(e) => setDasForm({...dasForm, month: parseInt(e.target.value)})}
                      className="w-full p-2 border rounded"
                    >
                      {Array.from({length: 12}, (_, i) => (
                        <option key={i+1} value={i+1}>
                          {new Date(2000, i, 1).toLocaleString('pt-BR', { month: 'long' })}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="grossRevenue">Gross Revenue (R$)</Label>
                    <Input
                      id="grossRevenue"
                      type="number"
                      step="0.01"
                      value={dasForm.grossRevenue}
                      onChange={(e) => setDasForm({...dasForm, grossRevenue: e.target.value})}
                      placeholder="0.00"
                      required
                    />
                  </div>
                </div>
                <Button type="submit">Calculate DAS</Button>
              </form>
            </CardContent>
          </Card>

          {/* Tax Calculations History */}
          <Card>
            <CardHeader>
              <CardTitle>Tax Calculations History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {taxCalculations.map((calc) => (
                  <div key={calc.id} className="flex justify-between items-center p-4 border rounded">
                    <div>
                      <p className="font-medium">
                        {calc.period === 'monthly' ?
                          `${new Date(calc.year, (calc.month || 1) - 1, 1).toLocaleString('pt-BR', { month: 'long' })} ${calc.year}` :
                          `Annual ${calc.year}`
                        }
                      </p>
                      <p className="text-sm text-gray-600">
                        Revenue: R$ {calc.grossRevenue.toFixed(2)} | Rate: {(calc.aliquota * 100).toFixed(1)}%
                      </p>
                      <p className="text-sm text-gray-600">
                        Due: {new Date(calc.dueDate).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-lg">R$ {calc.taxAmount.toFixed(2)}</p>
                      <p className={`text-sm ${
                        calc.status === 'paid' ? 'text-green-600' :
                        calc.status === 'overdue' ? 'text-red-600' : 'text-yellow-600'
                      }`}>
                        {calc.status}
                      </p>
                      {calc.status === 'calculated' && (
                        <Button
                          size="sm"
                          onClick={() => updateTaxStatus(calc.id, 'paid')}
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

      {/* MEI Declaration Tab */}
      {activeTab === 'mei' && (
        <div className="space-y-8">
          {/* MEI Data Form */}
          <Card>
            <CardHeader>
              <CardTitle>MEI Annual Declaration (DASN-SIMEI)</CardTitle>
              <CardDescription>
                Prepare data for Microempreendedor Individual annual declaration
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleMEIUpdate} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="meiGrossRevenue">Gross Revenue (R$)</Label>
                    <Input
                      id="meiGrossRevenue"
                      type="number"
                      step="0.01"
                      value={meiForm.grossRevenue}
                      onChange={(e) => setMeiForm({...meiForm, grossRevenue: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="meiExpenses">Expenses (R$)</Label>
                    <Input
                      id="meiExpenses"
                      type="number"
                      step="0.01"
                      value={meiForm.expenses}
                      onChange={(e) => setMeiForm({...meiForm, expenses: e.target.value})}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Activities</Label>
                  <div className="flex space-x-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={meiForm.homeOffice}
                        onChange={(e) => setMeiForm({...meiForm, homeOffice: e.target.checked})}
                        className="mr-2"
                      />
                      Escritório em Casa
                    </label>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={meiForm.ruralActivity}
                        onChange={(e) => setMeiForm({...meiForm, ruralActivity: e.target.checked})}
                        className="mr-2"
                      />
                      Atividade Rural
                    </label>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={meiForm.commercialActivity}
                        onChange={(e) => setMeiForm({...meiForm, commercialActivity: e.target.checked})}
                        className="mr-2"
                      />
                      Atividade Comercial
                    </label>
                  </div>
                </div>

                <div className="flex space-x-4">
                  <Button type="submit">Update MEI Data</Button>
                  <Button type="button" variant="outline" onClick={generateMEIDeclaration}>
                    Generate Declaration
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* MEI Summary */}
          {meiData && (
            <Card>
              <CardHeader>
                <CardTitle>MEI Summary - {meiData.year}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Gross Revenue</p>
                    <p className="text-lg font-bold">R$ {meiData.grossRevenue.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Expenses</p>
                    <p className="text-lg font-bold">R$ {meiData.expenses.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Net Income</p>
                    <p className="text-lg font-bold">
                      R$ {(meiData.grossRevenue - meiData.expenses).toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Status</p>
                    <p className={`text-lg font-bold ${
                      meiData.status === 'ready' ? 'text-green-600' :
                      meiData.status === 'submitted' ? 'text-blue-600' : 'text-yellow-600'
                    }`}>
                      {meiData.status}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Fiscal Reminders Tab */}
      {activeTab === 'reminders' && (
        <div className="space-y-8">
          {/* Create Reminder */}
          <Card>
            <CardHeader>
              <CardTitle>Create Fiscal Reminder</CardTitle>
              <CardDescription>Set up reminders for tax deadlines and obligations</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleReminderSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="reminderTitle">Title</Label>
                    <Input
                      id="reminderTitle"
                      value={reminderForm.title}
                      onChange={(e) => setReminderForm({...reminderForm, title: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="reminderType">Type</Label>
                    <select
                      id="reminderType"
                      value={reminderForm.type}
                      onChange={(e) => setReminderForm({...reminderForm, type: e.target.value})}
                      className="w-full p-2 border rounded"
                    >
                      <option value="tax_payment">Tax Payment</option>
                      <option value="declaration">Declaration</option>
                      <option value="annual_obligation">Annual Obligation</option>
                    </select>
                  </div>
                </div>
                <div>
                  <Label htmlFor="reminderDescription">Description</Label>
                  <Input
                    id="reminderDescription"
                    value={reminderForm.description}
                    onChange={(e) => setReminderForm({...reminderForm, description: e.target.value})}
                  />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="reminderPriority">Priority</Label>
                    <select
                      id="reminderPriority"
                      value={reminderForm.priority}
                      onChange={(e) => setReminderForm({...reminderForm, priority: e.target.value})}
                      className="w-full p-2 border rounded"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="reminderDueDate">Due Date</Label>
                    <Input
                      id="reminderDueDate"
                      type="date"
                      value={reminderForm.dueDate}
                      onChange={(e) => setReminderForm({...reminderForm, dueDate: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="reminderRecurrence">Recurrence</Label>
                    <select
                      id="reminderRecurrence"
                      value={reminderForm.recurrence}
                      onChange={(e) => setReminderForm({...reminderForm, recurrence: e.target.value})}
                      className="w-full p-2 border rounded"
                    >
                      <option value="">One-time</option>
                      <option value="monthly">Monthly</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="yearly">Yearly</option>
                    </select>
                  </div>
                </div>
                <Button type="submit">Create Reminder</Button>
              </form>
            </CardContent>
          </Card>

          {/* Reminders List */}
          <Card>
            <CardHeader>
              <CardTitle>Fiscal Reminders</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {reminders.map((reminder) => (
                  <div key={reminder.id} className="flex justify-between items-center p-4 border rounded">
                    <div>
                      <p className="font-medium">{reminder.title}</p>
                      <p className="text-sm text-gray-600">{reminder.description}</p>
                      <p className="text-sm text-gray-600">
                        Due: {new Date(reminder.dueDate).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className={`px-2 py-1 text-xs rounded ${
                        reminder.priority === 'critical' ? 'bg-red-100 text-red-800' :
                        reminder.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                        reminder.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {reminder.priority}
                      </span>
                      <p className={`text-sm mt-1 ${
                        reminder.status === 'completed' ? 'text-green-600' :
                        reminder.status === 'overdue' ? 'text-red-600' : 'text-yellow-600'
                      }`}>
                        {reminder.status}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Fiscal Calendar Tab */}
      {activeTab === 'calendar' && (
        <div className="space-y-8">
          {/* Calendar Controls */}
          <Card>
            <CardHeader>
              <CardTitle>Fiscal Calendar - {calendarYear}</CardTitle>
              <CardDescription>Manage fiscal deadlines and obligations</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-4 mb-4">
                <Label htmlFor="calendarYear">Year:</Label>
                <Input
                  id="calendarYear"
                  type="number"
                  value={calendarYear}
                  onChange={(e) => setCalendarYear(parseInt(e.target.value))}
                  className="w-24"
                />
                <Button onClick={fetchCalendarEvents}>Load Events</Button>
                <Button variant="outline" onClick={generateFiscalCalendar}>
                  Generate Standard Calendar
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Calendar Events */}
          <Card>
            <CardHeader>
              <CardTitle>Fiscal Events</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {calendarEvents
                  .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                  .map((event) => (
                    <div key={event.id} className="flex justify-between items-center p-4 border rounded">
                      <div>
                        <p className="font-medium">{event.eventName}</p>
                        <p className="text-sm text-gray-600">{event.description}</p>
                        <p className="text-sm text-gray-600">
                          {new Date(event.date).toLocaleDateString('pt-BR', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className={`px-2 py-1 text-xs rounded ${
                          event.priority === 'critical' ? 'bg-red-100 text-red-800' :
                          event.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                          event.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {event.priority}
                        </span>
                        <p className={`text-sm mt-1 ${
                          event.status === 'completed' ? 'text-green-600' :
                          event.status === 'overdue' ? 'text-red-600' :
                          event.status === 'due' ? 'text-orange-600' : 'text-blue-600'
                        }`}>
                          {event.status}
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
  );
};

export default Tax;
