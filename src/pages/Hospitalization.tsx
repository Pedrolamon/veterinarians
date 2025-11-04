import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import axios from 'axios';

interface Hospitalization {
  id: string;
  startDate: string;
  endDate?: string;
  medications: string;
  vitals: string;
  notes: string;
  patient: {
    id: string;
    name: string;
    species: string;
    breed?: string;
    owner: {
      name: string;
      phone?: string;
    };
  };
}

interface Patient {
  id: string;
  name: string;
  species: string;
  breed?: string;
  owner: {
    name: string;
  };
}

const Hospitalization = () => {
  const [hospitalizations, setHospitalizations] = useState<Hospitalization[]>([]);
  const [activeHospitalizations, setActiveHospitalizations] = useState<Hospitalization[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedHospitalization, setSelectedHospitalization] = useState<Hospitalization | null>(null);
  const [showNewHospitalization, setShowNewHospitalization] = useState(false);
  const [showVitalsDialog, setShowVitalsDialog] = useState(false);

  // New hospitalization form
  const [hospitalizationForm, setHospitalizationForm] = useState({
    patientId: '',
    startDate: new Date().toISOString().split('T')[0],
    notes: '',
    medications: '',
    vitals: '',
  });

  // Vitals form
  const [vitalsForm, setVitalsForm] = useState({
    temperature: '',
    heartRate: '',
    respiratoryRate: '',
    bloodPressure: '',
    weight: '',
    notes: '',
  });

  useEffect(() => {
    fetchHospitalizations();
    fetchActiveHospitalizations();
    fetchPatients();
  }, []);

  const fetchHospitalizations = async () => {
    try {
      // Get all hospitalizations from patients
      const response = await axios.get('http://localhost:5000/api/patients');
      const allHospitalizations: Hospitalization[] = [];

      response.data.forEach((patient: any) => {
        if (patient.hospitalizations) {
          patient.hospitalizations.forEach((hosp: any) => {
            allHospitalizations.push({
              ...hosp,
              patient: {
                id: patient.id,
                name: patient.name,
                species: patient.species,
                breed: patient.breed,
                owner: patient.owner,
              },
            });
          });
        }
      });

      setHospitalizations(allHospitalizations);
    } catch (error) {
      console.error('Error fetching hospitalizations:', error);
    }
  };

  const fetchActiveHospitalizations = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/patients/hospitalizations/active');
      setActiveHospitalizations(response.data);
    } catch (error) {
      console.error('Error fetching active hospitalizations:', error);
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

  const handleCreateHospitalization = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post(`http://localhost:5000/api/patients/${hospitalizationForm.patientId}/hospitalizations`, {
        startDate: hospitalizationForm.startDate,
        notes: hospitalizationForm.notes,
        medications: hospitalizationForm.medications,
        vitals: hospitalizationForm.vitals,
      });

      setHospitalizationForm({
        patientId: '',
        startDate: new Date().toISOString().split('T')[0],
        notes: '',
        medications: '',
        vitals: '',
      });

      setShowNewHospitalization(false);
      fetchHospitalizations();
      fetchActiveHospitalizations();
    } catch (error) {
      console.error('Error creating hospitalization:', error);
    }
  };

  const handleDischarge = async (hospitalizationId: string, patientId: string) => {
    try {
      await axios.patch(`http://localhost:5000/api/patients/${patientId}/hospitalizations/${hospitalizationId}`, {
        endDate: new Date().toISOString(),
      });

      fetchHospitalizations();
      fetchActiveHospitalizations();
    } catch (error) {
      console.error('Error discharging patient:', error);
    }
  };

  const handleAddVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHospitalization) return;

    try {
      const vitalsData = {
        temperature: vitalsForm.temperature,
        heartRate: vitalsForm.heartRate,
        respiratoryRate: vitalsForm.respiratoryRate,
        bloodPressure: vitalsForm.bloodPressure,
        weight: vitalsForm.weight,
        notes: vitalsForm.notes,
        timestamp: new Date().toISOString(),
      };

      // Get current vitals and add new ones
      const currentVitals = JSON.parse(selectedHospitalization.vitals || '[]');
      currentVitals.push(vitalsData);

      await axios.patch(`http://localhost:5000/api/patients/${selectedHospitalization.patient.id}/hospitalizations/${selectedHospitalization.id}`, {
        vitals: JSON.stringify(currentVitals),
      });

      setVitalsForm({
        temperature: '',
        heartRate: '',
        respiratoryRate: '',
        bloodPressure: '',
        weight: '',
        notes: '',
      });

      setShowVitalsDialog(false);
      fetchHospitalizations();
      fetchActiveHospitalizations();
    } catch (error) {
      console.error('Error adding vitals:', error);
    }
  };

  const calculateStayDuration = (startDate: string, endDate?: string) => {
    const start = new Date(startDate);
    const end = endDate ? new Date(endDate) : new Date();
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getStatusColor = (endDate?: string) => {
    return endDate ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800';
  };

  const getStatusText = (endDate?: string) => {
    return endDate ? 'Discharged' : 'Active';
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Hospitalization Management</h1>
        <Dialog open={showNewHospitalization} onOpenChange={setShowNewHospitalization}>
          <DialogTrigger asChild>
            <Button>Admit New Patient</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Admit Patient to Hospital</DialogTitle>
              <DialogDescription>
                Create a new hospitalization record for a patient.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateHospitalization} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="patientSelect">Patient</Label>
                  <select
                    id="patientSelect"
                    value={hospitalizationForm.patientId}
                    onChange={(e) => setHospitalizationForm({...hospitalizationForm, patientId: e.target.value})}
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
                  <Label htmlFor="admissionDate">Admission Date</Label>
                  <Input
                    id="admissionDate"
                    type="date"
                    value={hospitalizationForm.startDate}
                    onChange={(e) => setHospitalizationForm({...hospitalizationForm, startDate: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="admissionNotes">Admission Notes</Label>
                <textarea
                  id="admissionNotes"
                  value={hospitalizationForm.notes}
                  onChange={(e) => setHospitalizationForm({...hospitalizationForm, notes: e.target.value})}
                  className="w-full p-2 border rounded"
                  rows={3}
                  placeholder="Reason for admission, initial assessment, etc."
                  required
                />
              </div>

              <div>
                <Label htmlFor="initialMedications">Initial Medications</Label>
                <textarea
                  id="initialMedications"
                  value={hospitalizationForm.medications}
                  onChange={(e) => setHospitalizationForm({...hospitalizationForm, medications: e.target.value})}
                  className="w-full p-2 border rounded"
                  rows={2}
                  placeholder="Medications administered at admission"
                />
              </div>

              <div>
                <Label htmlFor="initialVitals">Initial Vitals</Label>
                <textarea
                  id="initialVitals"
                  value={hospitalizationForm.vitals}
                  onChange={(e) => setHospitalizationForm({...hospitalizationForm, vitals: e.target.value})}
                  className="w-full p-2 border rounded"
                  rows={2}
                  placeholder="Temperature, heart rate, respiratory rate, etc."
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowNewHospitalization(false)}>
                  Cancel
                </Button>
                <Button type="submit">Admit Patient</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Active Hospitalizations */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Active Hospitalizations</CardTitle>
          <CardDescription>Currently hospitalized patients requiring attention</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {activeHospitalizations.map((hosp) => (
              <div key={hosp.id} className="flex items-center justify-between p-6 border rounded-lg bg-blue-50">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="text-lg font-medium">{hosp.patient.name}</h3>
                    <span className="px-3 py-1 text-sm rounded bg-blue-100 text-blue-800">
                      {hosp.patient.species}
                    </span>
                    <span className="px-3 py-1 text-sm rounded bg-green-100 text-green-800">
                      Day {calculateStayDuration(hosp.startDate)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">
                    Owner: {hosp.patient.owner.name} • Admitted: {new Date(hosp.startDate).toLocaleDateString('pt-BR')}
                  </p>
                  {hosp.notes && (
                    <p className="text-sm text-gray-700 mb-2">
                      <strong>Admission Notes:</strong> {hosp.notes}
                    </p>
                  )}
                  {hosp.medications && (
                    <p className="text-sm text-gray-700">
                      <strong>Current Medications:</strong> {hosp.medications}
                    </p>
                  )}
                </div>
                <div className="flex space-x-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelectedHospitalization(hosp);
                      setShowVitalsDialog(true);
                    }}
                  >
                    Add Vitals
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleDischarge(hosp.id, hosp.patient.id)}
                  >
                    Discharge
                  </Button>
                </div>
              </div>
            ))}
            {activeHospitalizations.length === 0 && (
              <p className="text-center text-gray-600 py-8">No active hospitalizations</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Hospitalization History */}
      <Card>
        <CardHeader>
          <CardTitle>Hospitalization History</CardTitle>
          <CardDescription>All hospitalization records</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {hospitalizations.map((hosp) => (
              <div key={hosp.id} className="flex items-center justify-between p-4 border rounded">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="font-medium">{hosp.patient.name}</h3>
                    <span className={`px-2 py-1 text-xs rounded ${getStatusColor(hosp.endDate)}`}>
                      {getStatusText(hosp.endDate)}
                    </span>
                    <span className="px-2 py-1 text-xs rounded bg-gray-100 text-gray-800">
                      {calculateStayDuration(hosp.startDate, hosp.endDate)} days
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">
                    {hosp.patient.species} • {hosp.patient.owner.name}
                  </p>
                  <p className="text-sm text-gray-600">
                    {new Date(hosp.startDate).toLocaleDateString('pt-BR')} -
                    {hosp.endDate ? new Date(hosp.endDate).toLocaleDateString('pt-BR') : 'Present'}
                  </p>
                </div>
                <div className="text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedHospitalization(hosp)}
                  >
                    View Details
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Vitals Dialog */}
      <Dialog open={showVitalsDialog} onOpenChange={setShowVitalsDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add Vital Signs</DialogTitle>
            <DialogDescription>
              Record vital signs for {selectedHospitalization?.patient.name}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddVitals} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="temperature">Temperature (°C)</Label>
                <Input
                  id="temperature"
                  type="number"
                  step="0.1"
                  value={vitalsForm.temperature}
                  onChange={(e) => setVitalsForm({...vitalsForm, temperature: e.target.value})}
                  placeholder="38.5"
                />
              </div>
              <div>
                <Label htmlFor="heartRate">Heart Rate (bpm)</Label>
                <Input
                  id="heartRate"
                  type="number"
                  value={vitalsForm.heartRate}
                  onChange={(e) => setVitalsForm({...vitalsForm, heartRate: e.target.value})}
                  placeholder="120"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="respiratoryRate">Respiratory Rate (rpm)</Label>
                <Input
                  id="respiratoryRate"
                  type="number"
                  value={vitalsForm.respiratoryRate}
                  onChange={(e) => setVitalsForm({...vitalsForm, respiratoryRate: e.target.value})}
                  placeholder="30"
                />
              </div>
              <div>
                <Label htmlFor="bloodPressure">Blood Pressure</Label>
                <Input
                  id="bloodPressure"
                  value={vitalsForm.bloodPressure}
                  onChange={(e) => setVitalsForm({...vitalsForm, bloodPressure: e.target.value})}
                  placeholder="120/80"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="weight">Weight (kg)</Label>
                <Input
                  id="weight"
                  type="number"
                  step="0.1"
                  value={vitalsForm.weight}
                  onChange={(e) => setVitalsForm({...vitalsForm, weight: e.target.value})}
                  placeholder="25.5"
                />
              </div>
              <div>
                <Label htmlFor="vitalsNotes">Notes</Label>
                <Input
                  id="vitalsNotes"
                  value={vitalsForm.notes}
                  onChange={(e) => setVitalsForm({...vitalsForm, notes: e.target.value})}
                  placeholder="Additional observations"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={() => setShowVitalsDialog(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Vitals</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Hospitalization Details Modal */}
      {selectedHospitalization && !showVitalsDialog && (
        <Dialog open={!!selectedHospitalization} onOpenChange={() => setSelectedHospitalization(null)}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>Hospitalization Details - {selectedHospitalization.patient.name}</DialogTitle>
              <DialogDescription>
                Complete hospitalization record and vital signs history
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6">
              {/* Patient Info */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded">
                <div>
                  <h3 className="font-medium">Patient Information</h3>
                  <p className="text-sm text-gray-600">{selectedHospitalization.patient.species}</p>
                  {selectedHospitalization.patient.breed && (
                    <p className="text-sm text-gray-600">{selectedHospitalization.patient.breed}</p>
                  )}
                </div>
                <div>
                  <h3 className="font-medium">Owner Information</h3>
                  <p className="text-sm text-gray-600">{selectedHospitalization.patient.owner.name}</p>
                  {selectedHospitalization.patient.owner.phone && (
                    <p className="text-sm text-gray-600">{selectedHospitalization.patient.owner.phone}</p>
                  )}
                </div>
              </div>

              {/* Hospitalization Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="font-medium">Admission Date</h3>
                  <p className="text-sm text-gray-600">
                    {new Date(selectedHospitalization.startDate).toLocaleDateString('pt-BR')}
                  </p>
                </div>
                <div>
                  <h3 className="font-medium">Discharge Date</h3>
                  <p className="text-sm text-gray-600">
                    {selectedHospitalization.endDate
                      ? new Date(selectedHospitalization.endDate).toLocaleDateString('pt-BR')
                      : 'Still hospitalized'
                    }
                  </p>
                </div>
              </div>

              {/* Admission Notes */}
              {selectedHospitalization.notes && (
                <div>
                  <h3 className="font-medium">Admission Notes</h3>
                  <p className="text-sm text-gray-600">{selectedHospitalization.notes}</p>
                </div>
              )}

              {/* Medications */}
              {selectedHospitalization.medications && (
                <div>
                  <h3 className="font-medium">Medications</h3>
                  <p className="text-sm text-gray-600">{selectedHospitalization.medications}</p>
                </div>
              )}

              {/* Vitals History */}
              <div>
                <h3 className="font-medium mb-3">Vital Signs History</h3>
                <div className="space-y-2">
                  {(() => {
                    try {
                      const vitals = JSON.parse(selectedHospitalization.vitals || '[]');
                      return vitals.map((vital: any, index: number) => (
                        <div key={index} className="p-3 border rounded bg-gray-50">
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            {vital.temperature && (
                              <div>
                                <span className="font-medium">Temp:</span> {vital.temperature}°C
                              </div>
                            )}
                            {vital.heartRate && (
                              <div>
                                <span className="font-medium">Heart Rate:</span> {vital.heartRate} bpm
                              </div>
                            )}
                            {vital.respiratoryRate && (
                              <div>
                                <span className="font-medium">Resp Rate:</span> {vital.respiratoryRate} rpm
                              </div>
                            )}
                            {vital.weight && (
                              <div>
                                <span className="font-medium">Weight:</span> {vital.weight} kg
                              </div>
                            )}
                          </div>
                          {vital.notes && (
                            <p className="text-sm text-gray-600 mt-2">{vital.notes}</p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">
                            Recorded: {new Date(vital.timestamp).toLocaleString('pt-BR')}
                          </p>
                        </div>
                      ));
                    } catch {
                      return <p className="text-sm text-gray-600">No vital signs recorded</p>;
                    }
                  })()}
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Active Patients</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{activeHospitalizations.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Total This Month</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {hospitalizations.filter(h => {
                const startDate = new Date(h.startDate);
                const now = new Date();
                return startDate.getMonth() === now.getMonth() && startDate.getFullYear() === now.getFullYear();
              }).length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Average Stay</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {hospitalizations.length > 0
                ? Math.round(hospitalizations.reduce((sum, h) =>
                    sum + calculateStayDuration(h.startDate, h.endDate), 0) / hospitalizations.length)
                : 0} days
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Discharge Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {hospitalizations.length > 0
                ? Math.round((hospitalizations.filter(h => h.endDate).length / hospitalizations.length) * 100)
                : 0}%
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Hospitalization;
