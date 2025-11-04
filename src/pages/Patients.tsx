import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import axios from 'axios';

interface Patient {
  id: string;
  name: string;
  species: string;
  breed?: string;
  birthDate?: string;
  weight?: number;
  color?: string;
  microchip?: string;
  allergies?: string;
  notes?: string;
  owner: {
    id: string;
    name: string;
    phone?: string;
    email?: string;
  };
  records: MedicalRecord[];
  appointments: Appointment[];
  vaccines: Vaccine[];
  _count: {
    records: number;
    appointments: number;
    vaccines: number;
  };
}

interface MedicalRecord {
  id: string;
  type: string;
  description: string;
  date: string;
  veterinarian?: string;
  diagnosis?: string;
  treatment?: string;
  medications?: string;
}

interface Vaccine {
  id: string;
  name: string;
  date: string;
  nextDose?: string;
  batch?: string;
  manufacturer?: string;
  veterinarian?: string;
}

interface Appointment {
  id: string;
  date: string;
  type: string;
  status: string;
  notes?: string;
}

const Patients = () => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('list');
  const [showAddPatient, setShowAddPatient] = useState(false);

  // Patient form
  const [patientForm, setPatientForm] = useState({
    name: '',
    species: '',
    breed: '',
    birthDate: '',
    ownerId: '',
    weight: '',
    color: '',
    microchip: '',
    allergies: '',
    notes: '',
  });

  // Medical record form
  const [recordForm, setRecordForm] = useState({
    type: 'consultation',
    description: '',
    veterinarian: '',
    diagnosis: '',
    treatment: '',
    medications: '',
  });

  // Vaccine form
  const [vaccineForm, setVaccineForm] = useState({
    name: '',
    date: '',
    nextDose: '',
    batch: '',
    manufacturer: '',
    veterinarian: '',
  });

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/patients');
      setPatients(response.data);
    } catch (error) {
      console.error('Error fetching patients:', error);
    }
  };

  const handleSearch = async (query: string) => {
    if (query.length < 2) {
      fetchPatients();
      return;
    }

    try {
      const response = await axios.get(`http://localhost:5000/api/patients/search/${query}`);
      setPatients(response.data);
    } catch (error) {
      console.error('Error searching patients:', error);
    }
  };

  const handleAddPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/patients', {
        ...patientForm,
        weight: patientForm.weight ? parseFloat(patientForm.weight) : null,
      });

      setPatientForm({
        name: '',
        species: '',
        breed: '',
        birthDate: '',
        ownerId: '',
        weight: '',
        color: '',
        microchip: '',
        allergies: '',
        notes: '',
      });

      setShowAddPatient(false);
      fetchPatients();
    } catch (error) {
      console.error('Error adding patient:', error);
    }
  };

  const handleAddMedicalRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;

    try {
      await axios.post(`http://localhost:5000/api/patients/${selectedPatient.id}/records`, recordForm);

      setRecordForm({
        type: 'consultation',
        description: '',
        veterinarian: '',
        diagnosis: '',
        treatment: '',
        medications: '',
      });

      // Refresh patient data
      const response = await axios.get(`http://localhost:5000/api/patients/${selectedPatient.id}`);
      setSelectedPatient(response.data);
    } catch (error) {
      console.error('Error adding medical record:', error);
    }
  };

  const handleAddVaccine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;

    try {
      await axios.post(`http://localhost:5000/api/patients/${selectedPatient.id}/vaccines`, vaccineForm);

      setVaccineForm({
        name: '',
        date: '',
        nextDose: '',
        batch: '',
        manufacturer: '',
        veterinarian: '',
      });

      // Refresh patient data
      const response = await axios.get(`http://localhost:5000/api/patients/${selectedPatient.id}`);
      setSelectedPatient(response.data);
    } catch (error) {
      console.error('Error adding vaccine:', error);
    }
  };

  const calculateAge = (birthDate: string) => {
    const birth = new Date(birthDate);
    const today = new Date();
    const ageInMonths = (today.getFullYear() - birth.getFullYear()) * 12 + (today.getMonth() - birth.getMonth());

    if (ageInMonths < 12) {
      return `${ageInMonths} months`;
    } else {
      const years = Math.floor(ageInMonths / 12);
      const months = ageInMonths % 12;
      return `${years}y ${months}m`;
    }
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Patient Records</h1>
        <Dialog open={showAddPatient} onOpenChange={setShowAddPatient}>
          <DialogTrigger asChild>
            <Button>Add New Patient</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add New Patient</DialogTitle>
              <DialogDescription>
                Enter the patient's information and owner details.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddPatient} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="patientName">Patient Name</Label>
                  <Input
                    id="patientName"
                    value={patientForm.name}
                    onChange={(e) => setPatientForm({...patientForm, name: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="species">Species</Label>
                  <select
                    id="species"
                    value={patientForm.species}
                    onChange={(e) => setPatientForm({...patientForm, species: e.target.value})}
                    className="w-full p-2 border rounded"
                    required
                  >
                    <option value="">Select Species</option>
                    <option value="dog">Dog</option>
                    <option value="cat">Cat</option>
                    <option value="bird">Bird</option>
                    <option value="rabbit">Rabbit</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="breed">Breed</Label>
                  <Input
                    id="breed"
                    value={patientForm.breed}
                    onChange={(e) => setPatientForm({...patientForm, breed: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="birthDate">Birth Date</Label>
                  <Input
                    id="birthDate"
                    type="date"
                    value={patientForm.birthDate}
                    onChange={(e) => setPatientForm({...patientForm, birthDate: e.target.value})}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="weight">Weight (kg)</Label>
                  <Input
                    id="weight"
                    type="number"
                    step="0.1"
                    value={patientForm.weight}
                    onChange={(e) => setPatientForm({...patientForm, weight: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="color">Color</Label>
                  <Input
                    id="color"
                    value={patientForm.color}
                    onChange={(e) => setPatientForm({...patientForm, color: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="microchip">Microchip</Label>
                  <Input
                    id="microchip"
                    value={patientForm.microchip}
                    onChange={(e) => setPatientForm({...patientForm, microchip: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="allergies">Allergies</Label>
                <Input
                  id="allergies"
                  value={patientForm.allergies}
                  onChange={(e) => setPatientForm({...patientForm, allergies: e.target.value})}
                  placeholder="List any known allergies"
                />
              </div>

              <div>
                <Label htmlFor="notes">Notes</Label>
                <textarea
                  id="notes"
                  value={patientForm.notes}
                  onChange={(e) => setPatientForm({...patientForm, notes: e.target.value})}
                  className="w-full p-2 border rounded"
                  rows={3}
                  placeholder="Additional notes about the patient"
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowAddPatient(false)}>
                  Cancel
                </Button>
                <Button type="submit">Add Patient</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <Card className="mb-8">
        <CardContent className="pt-6">
          <div className="flex space-x-4">
            <Input
              placeholder="Search patients by name, species, breed, or owner..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                handleSearch(e.target.value);
              }}
              className="flex-1"
            />
            <Button onClick={fetchPatients}>Clear Search</Button>
          </div>
        </CardContent>
      </Card>

      {/* Navigation Tabs */}
      <div className="flex space-x-4 mb-8">
        <Button
          variant={activeTab === 'list' ? 'default' : 'outline'}
          onClick={() => setActiveTab('list')}
        >
          Patient List
        </Button>
        <Button
          variant={activeTab === 'details' ? 'default' : 'outline'}
          onClick={() => setActiveTab('details')}
          disabled={!selectedPatient}
        >
          Patient Details
        </Button>
      </div>

      {/* Patient List */}
      {activeTab === 'list' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {patients.map((patient) => (
            <Card key={patient.id} className="hover:shadow-lg transition-shadow cursor-pointer">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>{patient.name}</span>
                  <span className={`px-2 py-1 text-xs rounded ${
                    patient.species === 'dog' ? 'bg-blue-100 text-blue-800' :
                    patient.species === 'cat' ? 'bg-orange-100 text-orange-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {patient.species}
                  </span>
                </CardTitle>
                <CardDescription>
                  {patient.breed} • {patient.birthDate ? calculateAge(patient.birthDate) : 'Age unknown'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p className="text-sm">
                    <strong>Owner:</strong> {patient.owner.name}
                  </p>
                  {patient.weight && (
                    <p className="text-sm">
                      <strong>Weight:</strong> {patient.weight} kg
                    </p>
                  )}
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>{patient._count.records} records</span>
                    <span>{patient._count.appointments} appointments</span>
                    <span>{patient._count.vaccines} vaccines</span>
                  </div>
                </div>
                <Button
                  className="w-full mt-4"
                  onClick={() => {
                    setSelectedPatient(patient);
                    setActiveTab('details');
                  }}
                >
                  View Details
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Patient Details */}
      {activeTab === 'details' && selectedPatient && (
        <div className="space-y-8">
          {/* Patient Header */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>{selectedPatient.name}</span>
                <div className="flex space-x-2">
                  <span className={`px-3 py-1 text-sm rounded ${
                    selectedPatient.species === 'dog' ? 'bg-blue-100 text-blue-800' :
                    selectedPatient.species === 'cat' ? 'bg-orange-100 text-orange-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {selectedPatient.species}
                  </span>
                  {selectedPatient.breed && (
                    <span className="px-3 py-1 text-sm bg-gray-100 text-gray-800 rounded">
                      {selectedPatient.breed}
                    </span>
                  )}
                </div>
              </CardTitle>
              <CardDescription>
                {selectedPatient.birthDate ? `Age: ${calculateAge(selectedPatient.birthDate)}` : 'Age: Unknown'} •
                Owner: {selectedPatient.owner.name}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Weight</p>
                  <p className="font-medium">{selectedPatient.weight ? `${selectedPatient.weight} kg` : 'Not recorded'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Color</p>
                  <p className="font-medium">{selectedPatient.color || 'Not recorded'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Microchip</p>
                  <p className="font-medium">{selectedPatient.microchip || 'Not recorded'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Records</p>
                  <p className="font-medium">{selectedPatient._count.records}</p>
                </div>
              </div>
              {selectedPatient.allergies && (
                <div className="mt-4">
                  <p className="text-sm text-gray-600">Allergies</p>
                  <p className="font-medium text-red-600">{selectedPatient.allergies}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Medical Records */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Medical Records</span>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button size="sm">Add Record</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Medical Record</DialogTitle>
                      <DialogDescription>
                        Record a new consultation, exam, or treatment.
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleAddMedicalRecord} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="recordType">Type</Label>
                          <select
                            id="recordType"
                            value={recordForm.type}
                            onChange={(e) => setRecordForm({...recordForm, type: e.target.value})}
                            className="w-full p-2 border rounded"
                          >
                            <option value="consultation">Consultation</option>
                            <option value="exam">Exam</option>
                            <option value="surgery">Surgery</option>
                            <option value="vaccination">Vaccination</option>
                            <option value="treatment">Treatment</option>
                          </select>
                        </div>
                        <div>
                          <Label htmlFor="veterinarian">Veterinarian</Label>
                          <Input
                            id="veterinarian"
                            value={recordForm.veterinarian}
                            onChange={(e) => setRecordForm({...recordForm, veterinarian: e.target.value})}
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="description">Description</Label>
                        <textarea
                          id="description"
                          value={recordForm.description}
                          onChange={(e) => setRecordForm({...recordForm, description: e.target.value})}
                          className="w-full p-2 border rounded"
                          rows={3}
                          required
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="diagnosis">Diagnosis</Label>
                          <Input
                            id="diagnosis"
                            value={recordForm.diagnosis}
                            onChange={(e) => setRecordForm({...recordForm, diagnosis: e.target.value})}
                          />
                        </div>
                        <div>
                          <Label htmlFor="treatment">Treatment</Label>
                          <Input
                            id="treatment"
                            value={recordForm.treatment}
                            onChange={(e) => setRecordForm({...recordForm, treatment: e.target.value})}
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="medications">Medications</Label>
                        <textarea
                          id="medications"
                          value={recordForm.medications}
                          onChange={(e) => setRecordForm({...recordForm, medications: e.target.value})}
                          className="w-full p-2 border rounded"
                          rows={2}
                          placeholder="List prescribed medications and dosages"
                        />
                      </div>

                      <div className="flex justify-end space-x-2">
                        <Button type="submit">Add Record</Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {selectedPatient.records.map((record) => (
                  <div key={record.id} className="border rounded p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-medium capitalize">{record.type}</h3>
                      <span className="text-sm text-gray-600">
                        {new Date(record.date).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                    <p className="text-sm mb-2">{record.description}</p>
                    {record.diagnosis && (
                      <p className="text-sm">
                        <strong>Diagnosis:</strong> {record.diagnosis}
                      </p>
                    )}
                    {record.treatment && (
                      <p className="text-sm">
                        <strong>Treatment:</strong> {record.treatment}
                      </p>
                    )}
                    {record.medications && (
                      <p className="text-sm">
                        <strong>Medications:</strong> {record.medications}
                      </p>
                    )}
                    {record.veterinarian && (
                      <p className="text-sm text-gray-600">
                        <strong>Veterinarian:</strong> {record.veterinarian}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Vaccines */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Vaccination History</span>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button size="sm">Add Vaccine</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Vaccine</DialogTitle>
                      <DialogDescription>
                        Record a new vaccination for this patient.
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleAddVaccine} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="vaccineName">Vaccine Name</Label>
                          <Input
                            id="vaccineName"
                            value={vaccineForm.name}
                            onChange={(e) => setVaccineForm({...vaccineForm, name: e.target.value})}
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="vaccineDate">Date Administered</Label>
                          <Input
                            id="vaccineDate"
                            type="date"
                            value={vaccineForm.date}
                            onChange={(e) => setVaccineForm({...vaccineForm, date: e.target.value})}
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="nextDose">Next Dose Date</Label>
                          <Input
                            id="nextDose"
                            type="date"
                            value={vaccineForm.nextDose}
                            onChange={(e) => setVaccineForm({...vaccineForm, nextDose: e.target.value})}
                          />
                        </div>
                        <div>
                          <Label htmlFor="batch">Batch Number</Label>
                          <Input
                            id="batch"
                            value={vaccineForm.batch}
                            onChange={(e) => setVaccineForm({...vaccineForm, batch: e.target.value})}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="manufacturer">Manufacturer</Label>
                          <Input
                            id="manufacturer"
                            value={vaccineForm.manufacturer}
                            onChange={(e) => setVaccineForm({...vaccineForm, manufacturer: e.target.value})}
                          />
                        </div>
                        <div>
                          <Label htmlFor="vaccineVet">Veterinarian</Label>
                          <Input
                            id="vaccineVet"
                            value={vaccineForm.veterinarian}
                            onChange={(e) => setVaccineForm({...vaccineForm, veterinarian: e.target.value})}
                          />
                        </div>
                      </div>

                      <div className="flex justify-end space-x-2">
                        <Button type="submit">Add Vaccine</Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {selectedPatient.vaccines.map((vaccine) => (
                  <div key={vaccine.id} className="flex justify-between items-center p-4 border rounded">
                    <div>
                      <h3 className="font-medium">{vaccine.name}</h3>
                      <p className="text-sm text-gray-600">
                        Administered: {new Date(vaccine.date).toLocaleDateString('pt-BR')}
                      </p>
                      {vaccine.nextDose && (
                        <p className="text-sm text-gray-600">
                          Next dose: {new Date(vaccine.nextDose).toLocaleDateString('pt-BR')}
                        </p>
                      )}
                      {vaccine.veterinarian && (
                        <p className="text-sm text-gray-600">
                          By: {vaccine.veterinarian}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      {vaccine.batch && (
                        <p className="text-sm text-gray-600">Batch: {vaccine.batch}</p>
                      )}
                      {vaccine.manufacturer && (
                        <p className="text-sm text-gray-600">{vaccine.manufacturer}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Upcoming Appointments */}
          <Card>
            <CardHeader>
              <CardTitle>Upcoming Appointments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {selectedPatient.appointments.slice(0, 3).map((appointment) => (
                  <div key={appointment.id} className="flex justify-between items-center p-4 border rounded">
                    <div>
                      <h3 className="font-medium capitalize">{appointment.type}</h3>
                      <p className="text-sm text-gray-600">
                        {new Date(appointment.date).toLocaleDateString('pt-BR', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                      {appointment.notes && (
                        <p className="text-sm text-gray-600">{appointment.notes}</p>
                      )}
                    </div>
                    <span className={`px-2 py-1 text-xs rounded ${
                      appointment.status === 'scheduled' ? 'bg-blue-100 text-blue-800' :
                      appointment.status === 'completed' ? 'bg-green-100 text-green-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {appointment.status}
                    </span>
                  </div>
                ))}
                {selectedPatient.appointments.length === 0 && (
                  <p className="text-center text-gray-600 py-8">No upcoming appointments</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default Patients;
