import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const Dashboard = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <h1 className="text-2xl font-bold text-gray-900">
              Veterinary Clinic Management
            </h1>
            <Button variant="outline" onClick={handleLogout}>
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">Dashboard</h2>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Today's Appointments</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">12</div>
                <p className="text-xs text-muted-foreground">+2 from yesterday</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Patients</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">156</div>
                <p className="text-xs text-muted-foreground">+4 new this month</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending Invoices</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">8</div>
                <p className="text-xs text-muted-foreground">R$ 2,450.00 total</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">R$ 15,230</div>
                <p className="text-xs text-muted-foreground">+12% from last month</p>
              </CardContent>
            </Card>
          </div>

          {/* Main Modules */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/patients')}>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>🐾</span>
                  <span>Patient Records</span>
                </CardTitle>
                <CardDescription>
                  Manage electronic patient records, medical history, and treatments
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full">Access Patient Records</Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/appointments')}>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>📅</span>
                  <span>Appointments</span>
                </CardTitle>
                <CardDescription>
                  Schedule consultations, procedures, and send automatic reminders
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full">Manage Appointments</Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/finance')}>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>💰</span>
                  <span>Financial Management</span>
                </CardTitle>
                <CardDescription>
                  Control cash flow, generate invoices, and manage accounts
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full">Access Finance</Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/sales')}>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>🛒</span>
                  <span>Sales & Fiscal</span>
                </CardTitle>
                <CardDescription>
                  Manage sales, products, services, and fiscal documents
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full">Access Sales</Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/inventory')}>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>📦</span>
                  <span>Inventory & Commissions</span>
                </CardTitle>
                <CardDescription>
                  Control stock levels, manage commissions, and track inventory
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full">Access Inventory</Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/tax')}>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>📊</span>
                  <span>Tax & Fiscal</span>
                </CardTitle>
                <CardDescription>
                  Calculate DAS, manage MEI declarations, and track fiscal obligations
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full">Access Tax</Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/communication')}>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>💬</span>
                  <span>Customer Communication</span>
                </CardTitle>
                <CardDescription>
                  Automated messages, surveys, and loyalty programs
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full">Access Communication</Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/reports')}>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>📊</span>
                  <span>Reports & Analytics</span>
                </CardTitle>
                <CardDescription>
                  Financial reports, service analytics, and inventory insights
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full">View Reports</Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/hospitalization')}>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>🏥</span>
                  <span>Hospitalization</span>
                </CardTitle>
                <CardDescription>
                  Monitor hospitalized patients, medications, and vital signs
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full">Access Hospitalization</Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/exam-results')}>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>📋</span>
                  <span>Exam Results</span>
                </CardTitle>
                <CardDescription>
                  Manage lab results, imaging, and exam attachments
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full">Access Exam Results</Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/drug-alerts')}>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>💊</span>
                  <span>Drug Alerts</span>
                </CardTitle>
                <CardDescription>
                  Monitor medication interactions and safety alerts
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full">Access Drug Alerts</Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/teleconsultation')}>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>📹</span>
                  <span>Teleconsultation</span>
                </CardTitle>
                <CardDescription>
                  Schedule and conduct video consultations with clients
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full">Access Teleconsultation</Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>📊</span>
                  <span>Reports</span>
                </CardTitle>
                <CardDescription>
                  Generate detailed reports on clinic performance and finances
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full" disabled>Coming Soon</Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>⚙️</span>
                  <span>Settings</span>
                </CardTitle>
                <CardDescription>
                  Configure clinic settings, user roles, and system preferences
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full" disabled>Coming Soon</Button>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest updates from your clinic</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center space-x-4">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">New patient registered</p>
                    <p className="text-xs text-gray-600">Buddy the Golden Retriever - 2 hours ago</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">Appointment completed</p>
                    <p className="text-xs text-gray-600">Vaccination for Whiskers - 4 hours ago</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">Invoice generated</p>
                    <p className="text-xs text-gray-600">Service invoice #00123 - 6 hours ago</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
