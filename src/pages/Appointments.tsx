import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import axios from 'axios';

interface Appointment {
  id: string;
  date: string;
  type: string;
  status: string;
  veterinarian?: string;
  notes?: string;
  duration?: number;
  patient: {
    id: string;
    name: string;
    species: string;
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

const Appointments = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [view, setView] = useState<'month' | 'week' | 'day'>('month');
  const [showNewAppointment, setShowNewAppointment] = useState(false);
  const [availableSlots, setAvailableSlots] = useState<any[]>([]);

  // New appointment form
  const [appointmentForm, setAppointmentForm] = useState({
    patientId: '',
    date: '',
    time: '',
    type: 'consultation',
    veterinarian: '',
    duration: '30',
    notes: '',
  });

  useEffect(() => {
    fetchAppointments();
    fetchPatients();
  }, [currentDate, view]);

  const fetchAppointments = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/appointments', {
        params: {
          date: selectedDate ? selectedDate.toISOString().split('T')[0] : undefined,
        },
      });
      setAppointments(response.data);
    } catch (error) {
      console.error('Error fetching appointments:', error);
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

  const fetchAvailableSlots = async (date: string, veterinarian: string) => {
    try {
      const response = await axios.get(`http://localhost:5000/api/appointments/available-slots/${date}/${veterinarian}`);
      setAvailableSlots(response.data);
    } catch (error) {
      console.error('Error fetching available slots:', error);
    }
  };

  const handleCreateAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const dateTime = `${appointmentForm.date}T${appointmentForm.time}`;

      await axios.post('http://localhost:5000/api/appointments', {
        patientId: appointmentForm.patientId,
        date: dateTime,
        type: appointmentForm.type,
        veterinarian: appointmentForm.veterinarian,
        duration: parseInt(appointmentForm.duration),
        notes: appointmentForm.notes,
      });

      setAppointmentForm({
        patientId: '',
        date: '',
        time: '',
        type: 'consultation',
        veterinarian: '',
        duration: '30',
        notes: '',
      });

      setShowNewAppointment(false);
      setAvailableSlots([]);
      fetchAppointments();
    } catch (error: any) {
      if (error.response?.status === 409) {
        alert('Scheduling conflict detected. Please choose a different time.');
      } else {
        console.error('Error creating appointment:', error);
      }
    }
  };

  const updateAppointmentStatus = async (appointmentId: string, status: string) => {
    try {
      await axios.patch(`http://localhost:5000/api/appointments/${appointmentId}`, { status });
      fetchAppointments();
    } catch (error) {
      console.error('Error updating appointment:', error);
    }
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days = [];

    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push(new Date(year, month, i));
    }

    return days;
  };

  const getAppointmentsForDate = (date: Date) => {
    return appointments.filter(apt => {
      const aptDate = new Date(apt.date);
      return aptDate.toDateString() === date.toDateString();
    });
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(newDate.getMonth() - 1);
      } else {
        newDate.setMonth(newDate.getMonth() + 1);
      }
      return newDate;
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-100 text-blue-800';
      case 'confirmed': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-gray-100 text-gray-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'no-show': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'consultation': return 'bg-blue-500';
      case 'vaccination': return 'bg-green-500';
      case 'surgery': return 'bg-red-500';
      case 'grooming': return 'bg-purple-500';
      case 'emergency': return 'bg-orange-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Appointment Scheduling</h1>
        <div className="flex space-x-4">
          <Button
            variant={view === 'month' ? 'default' : 'outline'}
            onClick={() => setView('month')}
          >
            Month
          </Button>
          <Button
            variant={view === 'week' ? 'default' : 'outline'}
            onClick={() => setView('week')}
          >
            Week
          </Button>
          <Button
            variant={view === 'day' ? 'default' : 'outline'}
            onClick={() => setView('day')}
          >
            Day
          </Button>
          <Dialog open={showNewAppointment} onOpenChange={setShowNewAppointment}>
            <DialogTrigger asChild>
              <Button>New Appointment</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Schedule New Appointment</DialogTitle>
                <DialogDescription>
                  Create a new appointment for a patient.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateAppointment} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="patientSelect">Patient</Label>
                    <select
                      id="patientSelect"
                      value={appointmentForm.patientId}
                      onChange={(e) => setAppointmentForm({...appointmentForm, patientId: e.target.value})}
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
                    <Label htmlFor="appointmentType">Type</Label>
                    <select
                      id="appointmentType"
                      value={appointmentForm.type}
                      onChange={(e) => setAppointmentForm({...appointmentForm, type: e.target.value})}
                      className="w-full p-2 border rounded"
                    >
                      <option value="consultation">Consultation</option>
                      <option value="vaccination">Vaccination</option>
                      <option value="surgery">Surgery</option>
                      <option value="grooming">Grooming</option>
                      <option value="emergency">Emergency</option>
                      <option value="follow-up">Follow-up</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="appointmentDate">Date</Label>
                    <Input
                      id="appointmentDate"
                      type="date"
                      value={appointmentForm.date}
                      onChange={(e) => {
                        setAppointmentForm({...appointmentForm, date: e.target.value});
                        if (e.target.value && appointmentForm.veterinarian) {
                          fetchAvailableSlots(e.target.value, appointmentForm.veterinarian);
                        }
                      }}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="appointmentTime">Time</Label>
                    <select
                      id="appointmentTime"
                      value={appointmentForm.time}
                      onChange={(e) => setAppointmentForm({...appointmentForm, time: e.target.value})}
                      className="w-full p-2 border rounded"
                      required
                    >
                      <option value="">Select Time</option>
                      {availableSlots.map((slot, index) => (
                        <option key={index} value={slot.time}>
                          {slot.time}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="duration">Duration (min)</Label>
                    <select
                      id="duration"
                      value={appointmentForm.duration}
                      onChange={(e) => setAppointmentForm({...appointmentForm, duration: e.target.value})}
                      className="w-full p-2 border rounded"
                    >
                      <option value="15">15 minutes</option>
                      <option value="30">30 minutes</option>
                      <option value="45">45 minutes</option>
                      <option value="60">1 hour</option>
                      <option value="90">1.5 hours</option>
                      <option value="120">2 hours</option>
                    </select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="veterinarian">Veterinarian</Label>
                  <select
                    id="veterinarian"
                    value={appointmentForm.veterinarian}
                    onChange={(e) => {
                      setAppointmentForm({...appointmentForm, veterinarian: e.target.value});
                      if (appointmentForm.date && e.target.value) {
                        fetchAvailableSlots(appointmentForm.date, e.target.value);
                      }
                    }}
                    className="w-full p-2 border rounded"
                    required
                  >
                    <option value="">Select Veterinarian</option>
                    <option value="Dr. Silva">Dr. Silva</option>
                    <option value="Dr. Santos">Dr. Santos</option>
                    <option value="Dr. Oliveira">Dr. Oliveira</option>
                    <option value="Dr. Pereira">Dr. Pereira</option>
                  </select>
                </div>

                <div>
                  <Label htmlFor="appointmentNotes">Notes</Label>
                  <textarea
                    id="appointmentNotes"
                    value={appointmentForm.notes}
                    onChange={(e) => setAppointmentForm({...appointmentForm, notes: e.target.value})}
                    className="w-full p-2 border rounded"
                    rows={3}
                    placeholder="Additional notes or special instructions"
                  />
                </div>

                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setShowNewAppointment(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Schedule Appointment</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Calendar Navigation */}
      <Card className="mb-8">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button variant="outline" onClick={() => navigateMonth('prev')}>
                ‹ Previous
              </Button>
              <h2 className="text-xl font-semibold">
                {currentDate.toLocaleString('pt-BR', { month: 'long', year: 'numeric' })}
              </h2>
              <Button variant="outline" onClick={() => navigateMonth('next')}>
                Next ›
              </Button>
            </div>
            <Button variant="outline" onClick={() => setCurrentDate(new Date())}>
              Today
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Month View */}
      {view === 'month' && (
        <div className="grid grid-cols-7 gap-1 mb-8">
          {/* Day headers */}
          {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day) => (
            <div key={day} className="p-4 text-center font-semibold bg-gray-100">
              {day}
            </div>
          ))}

          {/* Calendar days */}
          {getDaysInMonth(currentDate).map((date, index) => {
            const dayAppointments = getAppointmentsForDate(date);
            const isToday = date.toDateString() === new Date().toDateString();
            const isSelected = selectedDate?.toDateString() === date.toDateString();

            return (
              <div
                key={index}
                className={`min-h-32 p-2 border cursor-pointer hover:bg-gray-50 ${
                  isToday ? 'bg-blue-50 border-blue-300' : ''
                } ${isSelected ? 'bg-blue-100' : ''}`}
                onClick={() => setSelectedDate(date)}
              >
                <div className="text-sm font-medium mb-2">
                  {date.getDate()}
                </div>
                <div className="space-y-1">
                  {dayAppointments.slice(0, 3).map((apt) => (
                    <div
                      key={apt.id}
                      className={`text-xs p-1 rounded ${getStatusColor(apt.status)}`}
                    >
                      <div className="font-medium truncate">
                        {apt.patient.name}
                      </div>
                      <div className="text-gray-600">
                        {new Date(apt.date).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                  ))}
                  {dayAppointments.length > 3 && (
                    <div className="text-xs text-gray-500">
                      +{dayAppointments.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Appointments List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Today's Appointments */}
        <Card>
          <CardHeader>
            <CardTitle>Today's Appointments</CardTitle>
            <CardDescription>
              {new Date().toLocaleDateString('pt-BR', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {appointments
                .filter(apt => {
                  const aptDate = new Date(apt.date);
                  const today = new Date();
                  return aptDate.toDateString() === today.toDateString();
                })
                .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                .map((appointment) => (
                  <div key={appointment.id} className="flex items-center justify-between p-4 border rounded">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <div className={`w-3 h-3 rounded-full ${getTypeColor(appointment.type)}`}></div>
                        <h3 className="font-medium">{appointment.patient.name}</h3>
                        <span className={`px-2 py-1 text-xs rounded ${getStatusColor(appointment.status)}`}>
                          {appointment.status}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">
                        {appointment.patient.species} • {appointment.patient.owner.name}
                      </p>
                      <p className="text-sm text-gray-600">
                        {new Date(appointment.date).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })} • {appointment.veterinarian}
                      </p>
                      {appointment.notes && (
                        <p className="text-sm text-gray-600 mt-1">{appointment.notes}</p>
                      )}
                    </div>
                    <div className="flex space-x-2">
                      {appointment.status === 'scheduled' && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateAppointmentStatus(appointment.id, 'confirmed')}
                          >
                            Confirm
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateAppointmentStatus(appointment.id, 'completed')}
                          >
                            Complete
                          </Button>
                        </>
                      )}
                      {appointment.status === 'confirmed' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateAppointmentStatus(appointment.id, 'completed')}
                        >
                          Complete
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              {appointments.filter(apt => {
                const aptDate = new Date(apt.date);
                const today = new Date();
                return aptDate.toDateString() === today.toDateString();
              }).length === 0 && (
                <p className="text-center text-gray-600 py-8">No appointments scheduled for today</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Appointments */}
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Appointments</CardTitle>
            <CardDescription>Next 7 days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {appointments
                .filter(apt => {
                  const aptDate = new Date(apt.date);
                  const today = new Date();
                  const nextWeek = new Date();
                  nextWeek.setDate(today.getDate() + 7);
                  return aptDate >= today && aptDate <= nextWeek;
                })
                .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                .slice(0, 10)
                .map((appointment) => (
                  <div key={appointment.id} className="flex items-center justify-between p-4 border rounded">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <div className={`w-3 h-3 rounded-full ${getTypeColor(appointment.type)}`}></div>
                        <h3 className="font-medium">{appointment.patient.name}</h3>
                        <span className={`px-2 py-1 text-xs rounded ${getStatusColor(appointment.status)}`}>
                          {appointment.status}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">
                        {new Date(appointment.date).toLocaleDateString('pt-BR', {
                          month: 'short',
                          day: 'numeric',
                        })} at {new Date(appointment.date).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                      <p className="text-sm text-gray-600">
                        {appointment.patient.owner.name} • {appointment.veterinarian}
                      </p>
                    </div>
                  </div>
                ))}
              {appointments.filter(apt => {
                const aptDate = new Date(apt.date);
                const today = new Date();
                const nextWeek = new Date();
                nextWeek.setDate(today.getDate() + 7);
                return aptDate >= today && aptDate <= nextWeek;
              }).length === 0 && (
                <p className="text-center text-gray-600 py-8">No upcoming appointments</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Today's Appointments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {appointments.filter(apt => {
                const aptDate = new Date(apt.date);
                const today = new Date();
                return aptDate.toDateString() === today.toDateString();
              }).length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">This Week</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {appointments.filter(apt => {
                const aptDate = new Date(apt.date);
                const today = new Date();
                const nextWeek = new Date();
                nextWeek.setDate(today.getDate() + 7);
                return aptDate >= today && aptDate <= nextWeek;
              }).length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Pending Confirmation</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {appointments.filter(apt => apt.status === 'scheduled').length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {appointments.length > 0
                ? Math.round((appointments.filter(apt => apt.status === 'completed').length / appointments.length) * 100)
                : 0}%
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Appointments;
