import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import axios from 'axios';

interface DrugInteraction {
  id: string;
  severity: 'low' | 'moderate' | 'high' | 'critical';
  drug1: string;
  drug2: string;
  description: string;
  recommendation: string;
  patientId: string;
  createdAt: string;
  patient: {
    id: string;
    name: string;
    species: string;
    owner: {
      name: string;
    };
  };
}

interface Medication {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  startDate: string;
  endDate?: string;
  patientId: string;
  patient: {
    id: string;
    name: string;
    species: string;
    owner: {
      name: string;
    };
  };
}

interface Patient {
  id: string;
  name: string;
  species: string;
  breed?: string;
  allergies?: string;
  owner: {
    name: string;
  };
}

const DrugAlerts = () => {
  const [interactions, setInteractions] = useState<DrugInteraction[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [showInteractionDialog, setShowInteractionDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSeverity, setFilterSeverity] = useState<string>('all');

  // New medication form
  const [medicationForm, setMedicationForm] = useState({
    patientId: '',
    name: '',
    dosage: '',
    frequency: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
  });

  // Drug interaction check
  const [drug1, setDrug1] = useState('');
  const [drug2, setDrug2] = useState('');
  const [checkResult, setCheckResult] = useState<any>(null);

  useEffect(() => {
    fetchInteractions();
    fetchMedications();
    fetchPatients();
  }, []);

  const fetchInteractions = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/drug-interactions');
      setInteractions(response.data);
    } catch (error) {
      console.error('Error fetching interactions:', error);
    }
  };

  const fetchMedications = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/medications');
      setMedications(response.data);
    } catch (error) {
      console.error('Error fetching medications:', error);
    }
  };

  const fetchPatients = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/patients');
      setPatients(response.data);
    } catch (error) {
      console.error('Error fetching patients:', error);
    }
  };

  const handleAddMedication = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/medications', medicationForm);

      setMedicationForm({
        patientId: '',
        name: '',
        dosage: '',
        frequency: '',
        startDate: new Date().toISOString().split('T')[0],
        endDate: '',
      });

      fetchMedications();
      // Check for interactions after adding medication
      checkInteractions(medicationForm.patientId);
    } catch (error) {
      console.error('Error adding medication:', error);
    }
  };

  const checkInteractions = async (patientId: string) => {
    try {
      const response = await axios.post('http://localhost:5000/api/drug-interactions/check', {
        patientId,
      });
      setCheckResult(response.data);
      if (response.data.interactions.length > 0) {
        setShowInteractionDialog(true);
      }
    } catch (error) {
      console.error('Error checking interactions:', error);
    }
  };

  const checkSpecificDrugs = async () => {
    if (!drug1 || !drug2) return;

    try {
      const response = await axios.post('http://localhost:5000/api/drug-interactions/check-drugs', {
        drug1,
        drug2,
      });
      setCheckResult(response.data);
      setShowInteractionDialog(true);
    } catch (error) {
      console.error('Error checking drug interaction:', error);
    }
  };

  const filteredInteractions = interactions.filter(interaction => {
    const matchesSearch = interaction.patient.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         interaction.drug1.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         interaction.drug2.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesSeverity = filterSeverity === 'all' || interaction.severity === filterSeverity;

    return matchesSearch && matchesSeverity;
  });

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'low': return 'bg-yellow-100 text-yellow-800';
      case 'moderate': return 'bg-orange-100 text-orange-800';
      case 'high': return 'bg-red-100 text-red-800';
      case 'critical': return 'bg-red-900 text-white';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'low': return '⚠️';
      case 'moderate': return '🟡';
      case 'high': return '🔴';
      case 'critical': return '🚨';
      default: return 'ℹ️';
    }
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Drug Interaction Alerts</h1>
        <div className="flex space-x-4">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">Check Drug Interaction</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Check Drug Interaction</DialogTitle>
                <DialogDescription>
                  Enter two medications to check for potential interactions.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="drug1">First Medication</Label>
                    <Input
                      id="drug1"
                      value={drug1}
                      onChange={(e) => setDrug1(e.target.value)}
                      placeholder="e.g., Carprofen, Prednisone"
                    />
                  </div>
                  <div>
                    <Label htmlFor="drug2">Second Medication</Label>
                    <Input
                      id="drug2"
                      value={drug2}
                      onChange={(e) => setDrug2(e.target.value)}
                      placeholder="e.g., Aspirin, Enalapril"
                    />
                  </div>
                </div>
                <Button onClick={checkSpecificDrugs} className="w-full">
                  Check Interaction
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog>
            <DialogTrigger asChild>
              <Button>Add Medication</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add Medication</DialogTitle>
                <DialogDescription>
                  Add a new medication for a patient.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleAddMedication} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="medPatient">Patient</Label>
                    <select
                      id="medPatient"
                      value={medicationForm.patientId}
                      onChange={(e) => setMedicationForm({...medicationForm, patientId: e.target.value})}
                      className="w-full p-2 border rounded"
                      required
                    >
                      <option value="">Select Patient</option>
                      {patients.map((patient) => (
                        <option key={patient.id} value={patient.id}>
                          {patient.name} ({patient.species}) - {patient.owner.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="medName">Medication Name</Label>
                    <Input
                      id="medName"
                      value={medicationForm.name}
                      onChange={(e) => setMedicationForm({...medicationForm, name: e.target.value})}
                      placeholder="e.g., Carprofen, Prednisone"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="dosage">Dosage</Label>
                    <Input
                      id="dosage"
                      value={medicationForm.dosage}
                      onChange={(e) => setMedicationForm({...medicationForm, dosage: e.target.value})}
                      placeholder="e.g., 25mg, 5ml"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="frequency">Frequency</Label>
                    <select
                      id="frequency"
                      value={medicationForm.frequency}
                      onChange={(e) => setMedicationForm({...medicationForm, frequency: e.target.value})}
                      className="w-full p-2 border rounded"
                      required
                    >
                      <option value="">Select Frequency</option>
                      <option value="Once daily">Once daily</option>
                      <option value="Twice daily">Twice daily</option>
                      <option value="Three times daily">Three times daily</option>
                      <option value="Every 8 hours">Every 8 hours</option>
                      <option value="Every 12 hours">Every 12 hours</option>
                      <option value="As needed">As needed</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="startDate">Start Date</Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={medicationForm.startDate}
                      onChange={(e) => setMedicationForm({...medicationForm, startDate: e.target.value})}
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="endDate">End Date (Optional)</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={medicationForm.endDate}
                    onChange={(e) => setMedicationForm({...medicationForm, endDate: e.target.value})}
                  />
                </div>

                <div className="flex justify-end space-x-2">
                  <Button type="submit">Add Medication</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Search and Filters */}
      <Card className="mb-8">
        <CardContent className="pt-6">
          <div className="flex space-x-4">
            <Input
              placeholder="Search by patient name, medication, or interaction..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1"
            />
            <Select value={filterSeverity} onValueChange={setFilterSeverity}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severities</SelectItem>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="moderate">Moderate</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Active Interactions */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Active Drug Interactions</CardTitle>
          <CardDescription>Current medication conflicts requiring attention</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredInteractions
              .filter(interaction => interaction.severity === 'high' || interaction.severity === 'critical')
              .map((interaction) => (
                <div key={interaction.id} className="flex items-center justify-between p-6 border rounded-lg bg-red-50">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <span className="text-2xl">{getSeverityIcon(interaction.severity)}</span>
                      <h3 className="text-lg font-medium">{interaction.patient.name}</h3>
                      <span className={`px-3 py-1 text-sm rounded ${getSeverityColor(interaction.severity)}`}>
                        {interaction.severity.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">
                      <strong>Interaction:</strong> {interaction.drug1} + {interaction.drug2}
                    </p>
                    <p className="text-sm text-gray-700 mb-2">
                      {interaction.description}
                    </p>
                    <p className="text-sm font-medium text-red-600">
                      <strong>Recommendation:</strong> {interaction.recommendation}
                    </p>
                    <p className="text-xs text-gray-500 mt-2">
                      Detected: {new Date(interaction.createdAt).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  <div className="flex space-x-2">
                    <Button size="sm" variant="outline">
                      View Patient
                    </Button>
                    <Button size="sm" variant="destructive">
                      Resolve
                    </Button>
                  </div>
                </div>
              ))}
            {filteredInteractions.filter(i => i.severity === 'high' || i.severity === 'critical').length === 0 && (
              <p className="text-center text-gray-600 py-8">No critical interactions detected</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* All Interactions */}
      <Card>
        <CardHeader>
          <CardTitle>All Drug Interactions</CardTitle>
          <CardDescription>Complete history of detected medication interactions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredInteractions.map((interaction) => (
              <div key={interaction.id} className="flex items-center justify-between p-4 border rounded">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <span className="text-xl">{getSeverityIcon(interaction.severity)}</span>
                    <h3 className="font-medium">{interaction.patient.name}</h3>
                    <span className={`px-2 py-1 text-xs rounded ${getSeverityColor(interaction.severity)}`}>
                      {interaction.severity}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">
                    <strong>Drugs:</strong> {interaction.drug1} + {interaction.drug2}
                  </p>
                  <p className="text-sm text-gray-600">
                    <strong>Owner:</strong> {interaction.patient.owner.name}
                  </p>
                  <p className="text-sm text-gray-600">
                    <strong>Description:</strong> {interaction.description}
                  </p>
                  <p className="text-sm text-gray-600">
                    <strong>Recommendation:</strong> {interaction.recommendation}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">
                    {new Date(interaction.createdAt).toLocaleDateString('pt-BR')}
                  </p>
                  <Button size="sm" variant="outline" className="mt-2">
                    View Details
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Interaction Check Result Dialog */}
      <Dialog open={showInteractionDialog} onOpenChange={setShowInteractionDialog}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Drug Interaction Check Results</DialogTitle>
            <DialogDescription>
              Analysis of potential medication interactions
            </DialogDescription>
          </DialogHeader>

          {checkResult && (
            <div className="space-y-6">
              {checkResult.interactions && checkResult.interactions.length > 0 ? (
                <div>
                  <h3 className="font-medium mb-4 text-red-600">
                    ⚠️ Potential Interactions Detected
                  </h3>
                  <div className="space-y-4">
                    {checkResult.interactions.map((interaction: any, index: number) => (
                      <div key={index} className="p-4 border rounded bg-red-50">
                        <div className="flex items-center space-x-2 mb-2">
                          <span className="text-xl">{getSeverityIcon(interaction.severity)}</span>
                          <span className={`px-2 py-1 text-sm rounded ${getSeverityColor(interaction.severity)}`}>
                            {interaction.severity.toUpperCase()}
                          </span>
                        </div>
                        <p className="font-medium mb-1">
                          {interaction.drug1} + {interaction.drug2}
                        </p>
                        <p className="text-sm text-gray-700 mb-2">
                          {interaction.description}
                        </p>
                        <p className="text-sm font-medium text-red-600">
                          <strong>Recommendation:</strong> {interaction.recommendation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="text-green-600 text-4xl mb-4">✅</div>
                  <h3 className="font-medium text-green-600 mb-2">No Interactions Detected</h3>
                  <p className="text-gray-600">
                    The checked medications appear to be safe to use together.
                  </p>
                </div>
              )}

              {checkResult.patientMedications && (
                <div>
                  <h3 className="font-medium mb-3">Patient's Current Medications</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {checkResult.patientMedications.map((med: any, index: number) => (
                      <div key={index} className="p-2 bg-gray-50 rounded text-sm">
                        <strong>{med.name}</strong> - {med.dosage} ({med.frequency})
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Total Interactions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{interactions.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Critical Alerts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {interactions.filter(i => i.severity === 'critical').length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">High Risk</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">
              {interactions.filter(i => i.severity === 'high').length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Active Medications</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {medications.filter(m => !m.endDate || new Date(m.endDate) > new Date()).length}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DrugAlerts;
