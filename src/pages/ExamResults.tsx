import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import axios from 'axios';

interface ExamResult {
  id: string;
  patientId: string;
  examType: string;
  examName: string;
  date: string;
  veterinarian: string;
  status: 'pending' | 'completed' | 'reviewed';
  results: string;
  attachments: string[];
  notes: string;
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
  owner: {
    name: string;
  };
}

const ExamResults = () => {
  const [examResults, setExamResults] = useState<ExamResult[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedExam, setSelectedExam] = useState<ExamResult | null>(null);
  const [showNewExam, setShowNewExam] = useState(false);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  // New exam form
  const [examForm, setExamForm] = useState({
    patientId: '',
    examType: 'laboratory',
    examName: '',
    date: new Date().toISOString().split('T')[0],
    veterinarian: '',
    notes: '',
  });

  // File upload
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    fetchExamResults();
    fetchPatients();
  }, []);

  const fetchExamResults = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/exam-results');
      setExamResults(response.data);
    } catch (error) {
      console.error('Error fetching exam results:', error);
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

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await axios.post('http://localhost:5000/api/exam-results', examForm);
      const newExamId = response.data.id;

      // Upload files if any
      if (selectedFiles.length > 0) {
        await uploadFiles(newExamId);
      }

      setExamForm({
        patientId: '',
        examType: 'laboratory',
        examName: '',
        date: new Date().toISOString().split('T')[0],
        veterinarian: '',
        notes: '',
      });

      setSelectedFiles([]);
      setShowNewExam(false);
      fetchExamResults();
    } catch (error) {
      console.error('Error creating exam:', error);
    }
  };

  const uploadFiles = async (examId: string) => {
    const formData = new FormData();
    selectedFiles.forEach((file, index) => {
      formData.append(`file${index}`, file);
    });

    try {
      await axios.post(`http://localhost:5000/api/exam-results/${examId}/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total!);
          setUploadProgress(percentCompleted);
        },
      });
      setUploadProgress(0);
    } catch (error) {
      console.error('Error uploading files:', error);
    }
  };

  const updateExamStatus = async (examId: string, status: string, results?: string) => {
    try {
      await axios.patch(`http://localhost:5000/api/exam-results/${examId}`, {
        status,
        results,
      });
      fetchExamResults();
    } catch (error) {
      console.error('Error updating exam:', error);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFiles(Array.from(e.target.files));
    }
  };

  const filteredExams = examResults.filter(exam => {
    const matchesSearch = exam.patient.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         exam.examName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         exam.patient.owner.name.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = filterStatus === 'all' || exam.status === filterStatus;

    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'reviewed': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getExamTypeColor = (type: string) => {
    switch (type) {
      case 'laboratory': return 'bg-purple-100 text-purple-800';
      case 'imaging': return 'bg-blue-100 text-blue-800';
      case 'cardiac': return 'bg-red-100 text-red-800';
      case 'dermatological': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Exam Results Management</h1>
        <Dialog open={showNewExam} onOpenChange={setShowNewExam}>
          <DialogTrigger asChild>
            <Button>Request New Exam</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Request New Exam</DialogTitle>
              <DialogDescription>
                Create a new exam request for a patient.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateExam} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="examPatient">Patient</Label>
                  <select
                    id="examPatient"
                    value={examForm.patientId}
                    onChange={(e) => setExamForm({...examForm, patientId: e.target.value})}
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
                  <Label htmlFor="examType">Exam Type</Label>
                  <select
                    id="examType"
                    value={examForm.examType}
                    onChange={(e) => setExamForm({...examForm, examType: e.target.value})}
                    className="w-full p-2 border rounded"
                  >
                    <option value="laboratory">Laboratory</option>
                    <option value="imaging">Imaging (X-Ray, Ultrasound)</option>
                    <option value="cardiac">Cardiac</option>
                    <option value="dermatological">Dermatological</option>
                    <option value="ophthalmic">Ophthalmic</option>
                    <option value="dental">Dental</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="examName">Exam Name</Label>
                  <Input
                    id="examName"
                    value={examForm.examName}
                    onChange={(e) => setExamForm({...examForm, examName: e.target.value})}
                    placeholder="e.g., Complete Blood Count, Chest X-Ray"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="examDate">Request Date</Label>
                  <Input
                    id="examDate"
                    type="date"
                    value={examForm.date}
                    onChange={(e) => setExamForm({...examForm, date: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="examVet">Requesting Veterinarian</Label>
                <select
                  id="examVet"
                  value={examForm.veterinarian}
                  onChange={(e) => setExamForm({...examForm, veterinarian: e.target.value})}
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
                <Label htmlFor="examNotes">Clinical Notes</Label>
                <textarea
                  id="examNotes"
                  value={examForm.notes}
                  onChange={(e) => setExamForm({...examForm, notes: e.target.value})}
                  className="w-full p-2 border rounded"
                  rows={3}
                  placeholder="Reason for exam, clinical signs, etc."
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowNewExam(false)}>
                  Cancel
                </Button>
                <Button type="submit">Request Exam</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search and Filters */}
      <Card className="mb-8">
        <CardContent className="pt-6">
          <div className="flex space-x-4">
            <Input
              placeholder="Search by patient name, exam name, or owner..."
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
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="reviewed">Reviewed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Exam Results Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredExams.map((exam) => (
          <Card key={exam.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{exam.examName}</CardTitle>
                <span className={`px-2 py-1 text-xs rounded ${getStatusColor(exam.status)}`}>
                  {exam.status}
                </span>
              </div>
              <CardDescription>
                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-1 text-xs rounded ${getExamTypeColor(exam.examType)}`}>
                    {exam.examType}
                  </span>
                  <span>•</span>
                  <span>{new Date(exam.date).toLocaleDateString('pt-BR')}</span>
                </div>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div>
                  <p className="font-medium">{exam.patient.name}</p>
                  <p className="text-sm text-gray-600">
                    {exam.patient.species} • {exam.patient.owner.name}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-600">
                    <strong>Veterinarian:</strong> {exam.veterinarian}
                  </p>
                </div>

                {exam.attachments && exam.attachments.length > 0 && (
                  <div>
                    <p className="text-sm font-medium mb-1">Attachments:</p>
                    <div className="flex flex-wrap gap-1">
                      {exam.attachments.map((attachment, index) => (
                        <span key={index} className="px-2 py-1 bg-gray-100 text-xs rounded">
                          📎 {attachment.split('/').pop()}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex space-x-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedExam(exam)}
                    className="flex-1"
                  >
                    View Details
                  </Button>
                  {exam.status === 'pending' && (
                    <Button
                      size="sm"
                      onClick={() => updateExamStatus(exam.id, 'completed')}
                    >
                      Mark Complete
                    </Button>
                  )}
                  {exam.status === 'completed' && (
                    <Button
                      size="sm"
                      onClick={() => updateExamStatus(exam.id, 'reviewed')}
                    >
                      Review
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Exam Details Modal */}
      {selectedExam && (
        <Dialog open={!!selectedExam} onOpenChange={() => setSelectedExam(null)}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>Exam Details - {selectedExam.examName}</DialogTitle>
              <DialogDescription>
                Complete examination information and results
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6">
              {/* Exam Info */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded">
                <div>
                  <h3 className="font-medium">Patient Information</h3>
                  <p className="text-sm text-gray-600">{selectedExam.patient.name}</p>
                  <p className="text-sm text-gray-600">{selectedExam.patient.species}</p>
                  <p className="text-sm text-gray-600">Owner: {selectedExam.patient.owner.name}</p>
                </div>
                <div>
                  <h3 className="font-medium">Exam Information</h3>
                  <p className="text-sm text-gray-600">Type: {selectedExam.examType}</p>
                  <p className="text-sm text-gray-600">Date: {new Date(selectedExam.date).toLocaleDateString('pt-BR')}</p>
                  <p className="text-sm text-gray-600">Veterinarian: {selectedExam.veterinarian}</p>
                </div>
              </div>

              {/* Status and Actions */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <span className={`px-3 py-1 text-sm rounded ${getStatusColor(selectedExam.status)}`}>
                    Status: {selectedExam.status}
                  </span>
                  <span className={`px-3 py-1 text-sm rounded ${getExamTypeColor(selectedExam.examType)}`}>
                    {selectedExam.examType}
                  </span>
                </div>
                <div className="flex space-x-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowUploadDialog(true)}
                  >
                    Upload Files
                  </Button>
                  {selectedExam.status === 'pending' && (
                    <Button
                      size="sm"
                      onClick={() => updateExamStatus(selectedExam.id, 'completed')}
                    >
                      Mark as Completed
                    </Button>
                  )}
                </div>
              </div>

              {/* Clinical Notes */}
              {selectedExam.notes && (
                <div>
                  <h3 className="font-medium mb-2">Clinical Notes</h3>
                  <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
                    {selectedExam.notes}
                  </p>
                </div>
              )}

              {/* Results */}
              {selectedExam.results && (
                <div>
                  <h3 className="font-medium mb-2">Exam Results</h3>
                  <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded whitespace-pre-wrap">
                    {selectedExam.results}
                  </div>
                </div>
              )}

              {/* Attachments */}
              {selectedExam.attachments && selectedExam.attachments.length > 0 && (
                <div>
                  <h3 className="font-medium mb-2">Attachments</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {selectedExam.attachments.map((attachment, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <span className="text-sm">📎 {attachment.split('/').pop()}</span>
                        <Button size="sm" variant="outline">
                          Download
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Results Input for Completed Exams */}
              {selectedExam.status === 'completed' && !selectedExam.results && (
                <div>
                  <h3 className="font-medium mb-2">Enter Results</h3>
                  <textarea
                    className="w-full p-3 border rounded"
                    rows={6}
                    placeholder="Enter the exam results here..."
                    onBlur={(e) => {
                      if (e.target.value.trim()) {
                        updateExamStatus(selectedExam.id, 'completed', e.target.value);
                      }
                    }}
                  />
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* File Upload Dialog */}
      <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Exam Files</DialogTitle>
            <DialogDescription>
              Upload images, PDFs, or other files related to this exam.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="fileUpload">Select Files</Label>
              <Input
                id="fileUpload"
                type="file"
                multiple
                accept="image/*,.pdf,.doc,.docx"
                onChange={handleFileSelect}
              />
            </div>

            {selectedFiles.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Selected Files:</h4>
                <div className="space-y-1">
                  {selectedFiles.map((file, index) => (
                    <div key={index} className="text-sm text-gray-600">
                      📎 {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                    </div>
                  ))}
                </div>
              </div>
            )}

            {uploadProgress > 0 && (
              <div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full"
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
                <p className="text-sm text-gray-600 mt-1">Uploading... {uploadProgress}%</p>
              </div>
            )}

            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowUploadDialog(false);
                  setSelectedFiles([]);
                  setUploadProgress(0);
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  if (selectedExam && selectedFiles.length > 0) {
                    await uploadFiles(selectedExam.id);
                    setShowUploadDialog(false);
                    setSelectedFiles([]);
                    fetchExamResults();
                  }
                }}
                disabled={selectedFiles.length === 0}
              >
                Upload Files
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Total Exams</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{examResults.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Pending Results</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {examResults.filter(exam => exam.status === 'pending').length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {examResults.filter(exam => exam.status === 'completed').length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Reviewed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {examResults.filter(exam => exam.status === 'reviewed').length}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ExamResults;
