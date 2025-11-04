import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Finance from './pages/Finance';
import Sales from './pages/Sales';
import Inventory from './pages/Inventory';
import Tax from './pages/Tax';
import Communication from './pages/Communication';
import Reports from './pages/Reports';
import Patients from './pages/Patients';
import Appointments from './pages/Appointments';
import Hospitalization from './pages/Hospitalization';
import ExamResults from './pages/ExamResults';
import DrugAlerts from './pages/DrugAlerts';
import Teleconsultation from './pages/Teleconsultation';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/patients" element={<Patients />} />
        <Route path="/appointments" element={<Appointments />} />
        <Route path="/hospitalization" element={<Hospitalization />} />
        <Route path="/exam-results" element={<ExamResults />} />
        <Route path="/drug-alerts" element={<DrugAlerts />} />
        <Route path="/teleconsultation" element={<Teleconsultation />} />
        <Route path="/finance" element={<Finance />} />
        <Route path="/sales" element={<Sales />} />
        <Route path="/inventory" element={<Inventory />} />
        <Route path="/tax" element={<Tax />} />
        <Route path="/communication" element={<Communication />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/" element={<Login />} />
      </Routes>
    </Router>
  );
}

export default App;
