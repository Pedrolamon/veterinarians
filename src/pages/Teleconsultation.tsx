import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import axios from 'axios';

interface Teleconsultation {
  id: string;
  patientId: string;
  veterinarianId: string;
  scheduledDate: string;
  duration: number;
  status: 'scheduled' | 'in-progress' | 'completed' | 'cancelled' | 'no-show';
  consultationType: 'follow-up' | 'emergency' | 'specialist' | 'second-opinion' | 'preventive';
  symptoms: string;
  diagnosis?: string;
  treatment?: string;
  notes: string;
  meetingLink?: string;
  recordingUrl?: string;
  patient: {
    id: string;
    name: string;
    species: string;
    owner: {
      name: string;
      phone?: string;
      email?: string;
    };
  };
  veterinarian: {
    id: string;
    name: string;
    specialty?: string;
  };
}

interface Patient {
  id: string;
  name: string;
  species: string;
  breed?: string;
  owner: {
    name: string;
    phone?: string;
    email?: string;
  };
}

const Teleconsultation = () => {
  const [teleconsultations, setTeleconsultations] = useState<Teleconsultation[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedConsultation, setSelectedConsultation] = useState<Teleconsultation | null>(null);
  const [showNewConsultation, setShowNewConsultation] = useState(false);
  const [showVideoCall, setShowVideoCall] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [currentCall, setCurrentCall] = useState<Teleconsultation | null>(null);

  // New consultation form
  const [consultationForm, setConsultationForm] = useState({
    patientId: '',
    veterinarianId: '',
    scheduledDate: '',
    duration: '30',
    consultationType: 'follow-up',
    symptoms: '',
    notes: '',
  });

  useEffect(() => {
    fetchTeleconsultations();
    fetchPatients();
  }, []);

  const fetchTeleconsultations = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/teleconsultations');
      setTeleconsultations(response.data);
    } catch (error) {
      console.error('Error fetching teleconsultations:', error);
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

  const handleCreateConsultation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Generate meeting link (simulated)
      const meetingId = Math.random().toString(36).substring(7);
      const meetingLink = `https://vet-clinic-video.com/meeting/${meetingId}`;

      await axios.post('http://localhost:5000/api/teleconsultations', {
        ...consultationForm,
        duration: parseInt(consultationForm.duration),
        meetingLink,
      });

      setConsultationForm({
        patientId: '',
        veterinarianId: '',
        scheduledDate: '',
        duration: '30',
        consultationType: 'follow-up',
        symptoms: '',
        notes: '',
      });

      setShowNewConsultation(false);
      fetchTeleconsultations();
    } catch (error) {
      console.error('Error creating teleconsultation:', error);
    }
  };

  const startVideoCall = async (consultation: Teleconsultation) => {
    try {
      // Update status to in-progress
      await axios.patch(`http://localhost:5000/api/teleconsultations/${consultation.id}`, {
        status: 'in-progress',
      });

      setCurrentCall(consultation);
      setShowVideoCall(true);
      fetchTeleconsultations();
    } catch (error) {
      console.error('Error starting video call:', error);
    }
  };

  const endVideoCall = async (consultation: Teleconsultation, diagnosis?: string, treatment?: string) => {
    try {
      await axios.patch(`http://localhost:5000/api/teleconsultations/${consultation.id}`, {
        status: 'completed',
        diagnosis,
        treatment,
      });

      setShowVideoCall(false);
      setCurrentCall(null);
      fetchTeleconsultations();
    } catch (error) {
      console.error('Error ending video call:', error);
    }
  };

  const updateConsultationStatus = async (consultationId: string, status: string) => {
    try {
      await axios.patch(`http://localhost:5000/api/teleconsultations/${consultationId}`, { status });
      fetchTeleconsultations();
    } catch (error) {
      console.error('Error updating consultation:', error);
    }
  };

  const filteredConsultations = teleconsultations.filter(consultation => {
    const matchesSearch = consultation.patient.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         consultation.patient.owner.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         consultation.symptoms.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = filterStatus === 'all' || consultation.status === filterStatus;

    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-100 text-blue-800';
      case 'in-progress': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-gray-100 text-gray-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'no-show': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'emergency': return 'bg-red-100 text-red-800';
      case 'follow-up': return 'bg-blue-100 text-blue-800';
      case 'specialist': return 'bg-purple-100 text-purple-800';
      case 'second-opinion': return 'bg-orange-100 text-orange-800';
      case 'preventive': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getUpcomingConsultations = () => {
    const now = new Date();
    return teleconsultations
      .filter(consultation => {
        const consultationDate = new Date(consultation.scheduledDate);
        return consultationDate >= now && consultation.status === 'scheduled';
      })
      .sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime())
      .slice(0, 5);
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Teleconsultation Management</h1>
        <div className="flex space-x-4">
          <Dialog open={showNewConsultation} onOpenChange={setShowNewConsultation}>
            <DialogTrigger asChild>
              <Button>Schedule Consultation</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Schedule Teleconsultation</DialogTitle>
                <DialogDescription>
                  Create a new video consultation appointment.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateConsultation} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="consultationPatient">Patient</Label>
                    <select
                      id="consultationPatient"
                      value={consultationForm.patientId}
                      onChange={(e) => setConsultationForm({...consultationForm, patientId: e.target.value})}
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
                    <Label htmlFor="veterinarian">Veterinarian</Label>
                    <select
                      id="veterinarian"
                      value={consultationForm.veterinarianId}
                      onChange={(e) => setConsultationForm({...consultationForm, veterinarianId: e.target.value})}
                      className="w-full p-2 border rounded"
                      required
                    >
                      <option value="">Select Veterinarian</option>
                      <option value="Dr. Silva">Dr. Silva (General)</option>
                      <option value="Dr. Santos">Dr. Santos (Surgery)</option>
                      <option value="Dr. Oliveira">Dr. Oliveira (Dermatology)</option>
                      <option value="Dr. Pereira">Dr. Pereira (Cardiology)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="scheduledDate">Date & Time</Label>
                    <Input
                      id="scheduledDate"
                      type="datetime-local"
                      value={consultationForm.scheduledDate}
                      onChange={(e) => setConsultationForm({...consultationForm, scheduledDate: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="duration">Duration (min)</Label>
                    <select
                      id="duration"
                      value={consultationForm.duration}
                      onChange={(e) => setConsultationForm({...consultationForm, duration: e.target.value})}
                      className="w-full p-2 border rounded"
                    >
                      <option value="15">15 minutes</option>
                      <option value="30">30 minutes</option>
                      <option value="45">45 minutes</option>
                      <option value="60">1 hour</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="consultationType">Type</Label>
                    <select
                      id="consultationType"
                      value={consultationForm.consultationType}
                      onChange={(e) => setConsultationForm({...consultationForm, consultationType: e.target.value})}
                      className="w-full p-2 border rounded"
                    >
                      <option value="follow-up">Follow-up</option>
                      <option value="emergency">Emergency</option>
                      <option value="specialist">Specialist Consultation</option>
                      <option value="second-opinion">Second Opinion</option>
                      <option value="preventive">Preventive Care</option>
                    </select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="symptoms">Symptoms/Reason</Label>
                  <textarea
                    id="symptoms"
                    value={consultationForm.symptoms}
                    onChange={(e) => setConsultationForm({...consultationForm, symptoms: e.target.value})}
                    className="w-full p-2 border rounded"
                    rows={3}
                    placeholder="Describe the symptoms or reason for consultation"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="consultationNotes">Additional Notes</Label>
                  <textarea
                    id="consultationNotes"
                    value={consultationForm.notes}
                    onChange={(e) => setConsultationForm({...consultationForm, notes: e.target.value})}
                    className="w-full p-2 border rounded"
                    rows={2}
                    placeholder="Any additional information or instructions"
                  />
                </div>

                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setShowNewConsultation(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Schedule Consultation</Button>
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
              placeholder="Search by patient name, owner, or symptoms..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1"
            />
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="in-progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
                <SelectItem value="no-show">No Show</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Upcoming Consultations */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Upcoming Teleconsultations</CardTitle>
          <CardDescription>Next scheduled video consultations</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {getUpcomingConsultations().map((consultation) => (
              <div key={consultation.id} className="flex items-center justify-between p-4 border rounded">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="font-medium">{consultation.patient.name}</h3>
                    <span className={`px-2 py-1 text-xs rounded ${getStatusColor(consultation.status)}`}>
                      {consultation.status}
                    </span>
                    <span className={`px-2 py-1 text-xs rounded ${getTypeColor(consultation.consultationType)}`}>
                      {consultation.consultationType}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">
                    Owner: {consultation.patient.owner.name} • Vet: {consultation.veterinarian.name}
                  </p>
                  <p className="text-sm text-gray-600">
                    {new Date(consultation.scheduledDate).toLocaleString('pt-BR', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                  <p className="text-sm text-gray-600">
                    Symptoms: {consultation.symptoms}
                  </p>
                </div>
                <div className="flex space-x-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => window.open(consultation.meetingLink, '_blank')}
                  >
                    Meeting Link
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => startVideoCall(consultation)}
                    disabled={consultation.status !== 'scheduled'}
                  >
                    Start Call
                  </Button>
                </div>
              </div>
            ))}
            {getUpcomingConsultations().length === 0 && (
              <p className="text-center text-gray-600 py-8">No upcoming teleconsultations</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* All Teleconsultations */}
      <Card>
        <CardHeader>
          <CardTitle>All Teleconsultations</CardTitle>
          <CardDescription>Complete history of video consultations</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredConsultations.map((consultation) => (
              <div key={consultation.id} className="flex items-center justify-between p-4 border rounded">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="font-medium">{consultation.patient.name}</h3>
                    <span className={`px-2 py-1 text-xs rounded ${getStatusColor(consultation.status)}`}>
                      {consultation.status}
                    </span>
                    <span className={`px-2 py-1 text-xs rounded ${getTypeColor(consultation.consultationType)}`}>
                      {consultation.consultationType}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">
                    {consultation.patient.species} • {consultation.patient.owner.name}
                  </p>
                  <p className="text-sm text-gray-600">
                    {new Date(consultation.scheduledDate).toLocaleString('pt-BR')}
                  </p>
                  <p className="text-sm text-gray-600">
                    Symptoms: {consultation.symptoms}
                  </p>
                  {consultation.diagnosis && (
                    <p className="text-sm text-gray-600">
                      Diagnosis: {consultation.diagnosis}
                    </p>
                  )}
                </div>
                <div className="flex space-x-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedConsultation(consultation)}
                  >
                    View Details
                  </Button>
                  {consultation.status === 'scheduled' && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => window.open(consultation.meetingLink, '_blank')}
                      >
                        Meeting Link
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => startVideoCall(consultation)}
                      >
                        Start Call
                      </Button>
                    </>
                  )}
                  {consultation.status === 'scheduled' && (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => updateConsultationStatus(consultation.id, 'cancelled')}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Consultation Details Modal */}
      {selectedConsultation && (
        <Dialog open={!!selectedConsultation} onOpenChange={() => setSelectedConsultation(null)}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>Teleconsultation Details</DialogTitle>
              <DialogDescription>
                Complete consultation information and medical notes
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6">
              {/* Consultation Info */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded">
                <div>
                  <h3 className="font-medium">Patient Information</h3>
                  <p className="text-sm text-gray-600">{selectedConsultation.patient.name}</p>
                  <p className="text-sm text-gray-600">{selectedConsultation.patient.species}</p>
                  <p className="text-sm text-gray-600">Owner: {selectedConsultation.patient.owner.name}</p>
                  {selectedConsultation.patient.owner.phone && (
                    <p className="text-sm text-gray-600">Phone: {selectedConsultation.patient.owner.phone}</p>
                  )}
                </div>
                <div>
                  <h3 className="font-medium">Consultation Information</h3>
                  <p className="text-sm text-gray-600">Type: {selectedConsultation.consultationType}</p>
                  <p className="text-sm text-gray-600">Status: {selectedConsultation.status}</p>
                  <p className="text-sm text-gray-600">Duration: {selectedConsultation.duration} minutes</p>
                  <p className="text-sm text-gray-600">Vet: {selectedConsultation.veterinarian.name}</p>
                </div>
              </div>

              {/* Scheduled Time */}
              <div>
                <h3 className="font-medium mb-2">Scheduled Time</h3>
                <p className="text-sm text-gray-600">
                  {new Date(selectedConsultation.scheduledDate).toLocaleString('pt-BR', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>

              {/* Symptoms */}
              <div>
                <h3 className="font-medium mb-2">Symptoms/Reason</h3>
                <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
                  {selectedConsultation.symptoms}
                </p>
              </div>

              {/* Diagnosis */}
              {selectedConsultation.diagnosis && (
                <div>
                  <h3 className="font-medium mb-2">Diagnosis</h3>
                  <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
                    {selectedConsultation.diagnosis}
                  </p>
                </div>
              )}

              {/* Treatment */}
              {selectedConsultation.treatment && (
                <div>
                  <h3 className="font-medium mb-2">Treatment Plan</h3>
                  <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
                    {selectedConsultation.treatment}
                  </p>
                </div>
              )}

              {/* Notes */}
              {selectedConsultation.notes && (
                <div>
                  <h3 className="font-medium mb-2">Additional Notes</h3>
                  <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
                    {selectedConsultation.notes}
                  </p>
                </div>
              )}

              {/* Meeting Link */}
              {selectedConsultation.meetingLink && (
                <div>
                  <h3 className="font-medium mb-2">Video Call Link</h3>
                  <div className="flex items-center space-x-2">
                    <Input
                      value={selectedConsultation.meetingLink}
                      readOnly
                      className="flex-1"
                    />
                    <Button
                      size="sm"
                      onClick={() => window.open(selectedConsultation.meetingLink, '_blank')}
                    >
                      Open Link
                    </Button>
                  </div>
                </div>
              )}

              {/* Recording */}
              {selectedConsultation.recordingUrl && (
                <div>
                  <h3 className="font-medium mb-2">Consultation Recording</h3>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => window.open(selectedConsultation.recordingUrl, '_blank')}
                  >
                    View Recording
                  </Button>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Video Call Modal */}
      <Dialog open={showVideoCall} onOpenChange={setShowVideoCall}>
        <DialogContent className="max-w-6xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Video Consultation - {currentCall?.patient.name}</DialogTitle>
            <DialogDescription>
              Live video consultation with {currentCall?.patient.owner.name}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Video Interface (simulated) */}
            <div className="bg-gray-900 rounded-lg h-96 flex items-center justify-center">
              <div className="text-center text-white">
                <div className="text-6xl mb-4">📹</div>
                <h3 className="text-xl font-medium mb-2">Video Consultation in Progress</h3>
                <p className="text-gray-300">
                  Connected with {currentCall?.patient.owner.name}
                </p>
                <p className="text-gray-300 text-sm mt-2">
                  Patient: {currentCall?.patient.name} ({currentCall?.patient.species})
                </p>
              </div>
            </div>

            {/* Call Controls */}
            <div className="flex justify-center space-x-4">
              <Button variant="outline" size="lg">
                📹 Camera
              </Button>
              <Button variant="outline" size="lg">
                🎤 Microphone
              </Button>
              <Button variant="outline" size="lg">
                📱 Screen Share
              </Button>
              <Button variant="outline" size="lg">
                💬 Chat
              </Button>
            </div>

            {/* Quick Notes */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="callDiagnosis">Diagnosis</Label>
                <textarea
                  id="callDiagnosis"
                  className="w-full p-2 border rounded"
                  rows={3}
                  placeholder="Enter diagnosis during call..."
                />
              </div>
              <div>
                <Label htmlFor="callTreatment">Treatment</Label>
                <textarea
                  id="callTreatment"
                  className="w-full p-2 border rounded"
                  rows={3}
                  placeholder="Enter treatment plan..."
                />
              </div>
            </div>

            {/* End Call */}
            <div className="flex justify-center">
              <Button
                size="lg"
                variant="destructive"
                onClick={() => {
                  const diagnosis = (document.getElementById('callDiagnosis') as HTMLTextAreaElement)?.value;
                  const treatment = (document.getElementById('callTreatment') as HTMLTextAreaElement)?.value;
                  if (currentCall) {
                    endVideoCall(currentCall, diagnosis, treatment);
                  }
                }}
              >
                End Consultation
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Total Consultations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{teleconsultations.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Scheduled Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {teleconsultations.filter(tc => {
                const today = new Date().toDateString();
                const scheduledDate = new Date(tc.scheduledDate).toDateString();
                return scheduledDate === today && tc.status === 'scheduled';
              }).length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Completed This Week</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {teleconsultations.filter(tc => {
                const weekAgo = new Date();
                weekAgo.setDate(weekAgo.getDate() - 7);
                const scheduledDate = new Date(tc.scheduledDate);
                return scheduledDate >= weekAgo && tc.status === 'completed';
              }).length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Emergency Consultations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {teleconsultations.filter(tc => tc.consultationType === 'emergency').length}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Teleconsultation;
