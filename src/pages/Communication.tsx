import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import axios from 'axios';

interface AutomatedMessage {
  id: string;
  title: string;
  content: string;
  type: string;
  channel: string;
  targetType: string;
  triggerType: string;
  triggerEvent?: string;
  daysBefore?: number;
  isActive: boolean;
  sentCount: number;
  _count: { messages: number };
}

interface Survey {
  id: string;
  title: string;
  description?: string;
  type: string;
  isActive: boolean;
  _count: { responses: number };
}

interface LoyaltyProgram {
  id: string;
  name: string;
  description?: string;
  type: string;
  isActive: boolean;
  _count: { memberships: number };
}

interface Message {
  id: string;
  recipientId: string;
  recipientType: string;
  channel: string;
  content: string;
  status: string;
  sentAt?: string;
  deliveredAt?: string;
  automatedMessage?: { title: string };
}

const Communication = () => {
  const [activeTab, setActiveTab] = useState('messages');

  // Automated Messages
  const [automatedMessages, setAutomatedMessages] = useState<AutomatedMessage[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageForm, setMessageForm] = useState({
    title: '',
    content: '',
    type: 'vaccine_reminder',
    channel: 'whatsapp',
    targetType: 'owner',
    triggerType: 'event_based',
    triggerEvent: 'vaccine_due',
    daysBefore: '7',
  });

  // Surveys
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [surveyForm, setSurveyForm] = useState({
    title: '',
    description: '',
    type: 'appointment_feedback',
    questions: '',
  });

  // Loyalty Programs
  const [loyaltyPrograms, setLoyaltyPrograms] = useState<LoyaltyProgram[]>([]);
  const [loyaltyForm, setLoyaltyForm] = useState({
    name: '',
    description: '',
    type: 'points',
    rules: '',
    benefits: '',
  });

  useEffect(() => {
    fetchAutomatedMessages();
    fetchMessages();
    fetchSurveys();
    fetchLoyaltyPrograms();
  }, []);

  const fetchAutomatedMessages = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/communication/automated-messages');
      setAutomatedMessages(response.data);
    } catch (error) {
      console.error('Error fetching automated messages:', error);
    }
  };

  const fetchMessages = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/communication/messages');
      setMessages(response.data);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const fetchSurveys = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/communication/surveys');
      setSurveys(response.data);
    } catch (error) {
      console.error('Error fetching surveys:', error);
    }
  };

  const fetchLoyaltyPrograms = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/communication/loyalty-programs');
      setLoyaltyPrograms(response.data);
    } catch (error) {
      console.error('Error fetching loyalty programs:', error);
    }
  };

  const handleMessageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/communication/automated-messages', {
        ...messageForm,
        daysBefore: parseInt(messageForm.daysBefore),
      });

      setMessageForm({
        title: '',
        content: '',
        type: 'vaccine_reminder',
        channel: 'whatsapp',
        targetType: 'owner',
        triggerType: 'event_based',
        triggerEvent: 'vaccine_due',
        daysBefore: '7',
      });

      fetchAutomatedMessages();
    } catch (error) {
      console.error('Error creating automated message:', error);
    }
  };

  const handleSurveySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const questions = surveyForm.questions.split('\n').filter(q => q.trim());
      await axios.post('http://localhost:5000/api/communication/surveys', {
        ...surveyForm,
        questions,
      });

      setSurveyForm({
        title: '',
        description: '',
        type: 'appointment_feedback',
        questions: '',
      });

      fetchSurveys();
    } catch (error) {
      console.error('Error creating survey:', error);
    }
  };

  const handleLoyaltySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const rules = JSON.parse(loyaltyForm.rules || '{}');
      const benefits = loyaltyForm.benefits.split('\n').filter(b => b.trim());

      await axios.post('http://localhost:5000/api/communication/loyalty-programs', {
        ...loyaltyForm,
        rules,
        benefits,
      });

      setLoyaltyForm({
        name: '',
        description: '',
        type: 'points',
        rules: '',
        benefits: '',
      });

      fetchLoyaltyPrograms();
    } catch (error) {
      console.error('Error creating loyalty program:', error);
    }
  };

  const sendAutomatedMessage = async (messageId: string) => {
    try {
      // In a real implementation, you would get recipient IDs
      // For demo purposes, we'll use a placeholder
      const recipientIds = ['placeholder-owner-id'];

      await axios.post(`http://localhost:5000/api/communication/automated-messages/${messageId}/send`, {
        recipientIds,
      });

      fetchMessages();
    } catch (error) {
      console.error('Error sending automated message:', error);
    }
  };

  const triggerEventMessages = async (eventType: string) => {
    try {
      await axios.post('http://localhost:5000/api/communication/trigger-messages', {
        eventType,
      });

      fetchMessages();
    } catch (error) {
      console.error('Error triggering event messages:', error);
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-8">Customer Communication & Loyalty</h1>

      {/* Navigation Tabs */}
      <div className="flex space-x-4 mb-8">
        <Button
          variant={activeTab === 'messages' ? 'default' : 'outline'}
          onClick={() => setActiveTab('messages')}
        >
          Automated Messages
        </Button>
        <Button
          variant={activeTab === 'surveys' ? 'default' : 'outline'}
          onClick={() => setActiveTab('surveys')}
        >
          Satisfaction Surveys
        </Button>
        <Button
          variant={activeTab === 'loyalty' ? 'default' : 'outline'}
          onClick={() => setActiveTab('loyalty')}
        >
          Loyalty Programs
        </Button>
        <Button
          variant={activeTab === 'reports' ? 'default' : 'outline'}
          onClick={() => setActiveTab('reports')}
        >
          Communication Reports
        </Button>
      </div>

      {/* Automated Messages Tab */}
      {activeTab === 'messages' && (
        <div className="space-y-8">
          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Trigger automated messages for common events</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex space-x-4">
                <Button onClick={() => triggerEventMessages('vaccine_due')}>
                  Send Vaccine Reminders
                </Button>
                <Button onClick={() => triggerEventMessages('appointment_scheduled')}>
                  Send Appointment Reminders
                </Button>
                <Button onClick={() => triggerEventMessages('birthday')}>
                  Send Birthday Messages
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Create Automated Message */}
          <Card>
            <CardHeader>
              <CardTitle>Create Automated Message</CardTitle>
              <CardDescription>Set up messages that send automatically based on events</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleMessageSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="messageTitle">Title</Label>
                    <Input
                      id="messageTitle"
                      value={messageForm.title}
                      onChange={(e) => setMessageForm({...messageForm, title: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="messageType">Type</Label>
                    <select
                      id="messageType"
                      value={messageForm.type}
                      onChange={(e) => setMessageForm({...messageForm, type: e.target.value})}
                      className="w-full p-2 border rounded"
                    >
                      <option value="vaccine_reminder">Vaccine Reminder</option>
                      <option value="appointment_reminder">Appointment Reminder</option>
                      <option value="promotion">Promotion</option>
                      <option value="birthday">Birthday</option>
                    </select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="messageContent">Message Content</Label>
                  <textarea
                    id="messageContent"
                    value={messageForm.content}
                    onChange={(e) => setMessageForm({...messageForm, content: e.target.value})}
                    className="w-full p-2 border rounded"
                    rows={4}
                    placeholder="Enter your message content..."
                    required
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="channel">Channel</Label>
                    <select
                      id="channel"
                      value={messageForm.channel}
                      onChange={(e) => setMessageForm({...messageForm, channel: e.target.value})}
                      className="w-full p-2 border rounded"
                    >
                      <option value="sms">SMS</option>
                      <option value="whatsapp">WhatsApp</option>
                      <option value="email">Email</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="triggerType">Trigger Type</Label>
                    <select
                      id="triggerType"
                      value={messageForm.triggerType}
                      onChange={(e) => setMessageForm({...messageForm, triggerType: e.target.value})}
                      className="w-full p-2 border rounded"
                    >
                      <option value="manual">Manual</option>
                      <option value="scheduled">Scheduled</option>
                      <option value="event_based">Event Based</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="daysBefore">Days Before</Label>
                    <Input
                      id="daysBefore"
                      type="number"
                      value={messageForm.daysBefore}
                      onChange={(e) => setMessageForm({...messageForm, daysBefore: e.target.value})}
                    />
                  </div>
                </div>

                <Button type="submit">Create Automated Message</Button>
              </form>
            </CardContent>
          </Card>

          {/* Automated Messages List */}
          <Card>
            <CardHeader>
              <CardTitle>Automated Messages</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {automatedMessages.map((message) => (
                  <div key={message.id} className="flex justify-between items-center p-4 border rounded">
                    <div className="flex-1">
                      <h3 className="font-medium">{message.title}</h3>
                      <p className="text-sm text-gray-600">{message.content.substring(0, 100)}...</p>
                      <div className="flex items-center space-x-4 mt-2">
                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                          {message.type}
                        </span>
                        <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                          {message.channel}
                        </span>
                        <span className="text-xs text-gray-600">
                          Sent: {message.sentCount} times
                        </span>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Button size="sm" onClick={() => sendAutomatedMessage(message.id)}>
                        Send Now
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Recent Messages */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Messages</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {messages.slice(0, 10).map((message) => (
                  <div key={message.id} className="flex justify-between items-center p-4 border rounded">
                    <div>
                      <p className="font-medium">
                        {message.automatedMessage?.title || 'Manual Message'}
                      </p>
                      <p className="text-sm text-gray-600">
                        {message.content.substring(0, 50)}...
                      </p>
                      <p className="text-sm text-gray-600">
                        {message.channel} • {new Date(message.sentAt || '').toLocaleDateString()}
                      </p>
                    </div>
                    <div className={`text-sm ${
                      message.status === 'delivered' ? 'text-green-600' :
                      message.status === 'sent' ? 'text-blue-600' : 'text-yellow-600'
                    }`}>
                      {message.status}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Surveys Tab */}
      {activeTab === 'surveys' && (
        <div className="space-y-8">
          {/* Create Survey */}
          <Card>
            <CardHeader>
              <CardTitle>Create Satisfaction Survey</CardTitle>
              <CardDescription>Gather feedback from pet owners</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSurveySubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="surveyTitle">Survey Title</Label>
                    <Input
                      id="surveyTitle"
                      value={surveyForm.title}
                      onChange={(e) => setSurveyForm({...surveyForm, title: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="surveyType">Survey Type</Label>
                    <select
                      id="surveyType"
                      value={surveyForm.type}
                      onChange={(e) => setSurveyForm({...surveyForm, type: e.target.value})}
                      className="w-full p-2 border rounded"
                    >
                      <option value="appointment_feedback">Appointment Feedback</option>
                      <option value="service_quality">Service Quality</option>
                      <option value="general">General</option>
                    </select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="surveyDescription">Description</Label>
                  <Input
                    id="surveyDescription"
                    value={surveyForm.description}
                    onChange={(e) => setSurveyForm({...surveyForm, description: e.target.value})}
                  />
                </div>

                <div>
                  <Label htmlFor="surveyQuestions">Questions (one per line)</Label>
                  <textarea
                    id="surveyQuestions"
                    value={surveyForm.questions}
                    onChange={(e) => setSurveyForm({...surveyForm, questions: e.target.value})}
                    className="w-full p-2 border rounded"
                    rows={6}
                    placeholder="How satisfied are you with our service?&#10;Would you recommend us to friends?&#10;Any suggestions for improvement?"
                    required
                  />
                </div>

                <Button type="submit">Create Survey</Button>
              </form>
            </CardContent>
          </Card>

          {/* Surveys List */}
          <Card>
            <CardHeader>
              <CardTitle>Active Surveys</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {surveys.map((survey) => (
                  <div key={survey.id} className="flex justify-between items-center p-4 border rounded">
                    <div>
                      <h3 className="font-medium">{survey.title}</h3>
                      <p className="text-sm text-gray-600">{survey.description}</p>
                      <p className="text-sm text-gray-600">
                        {survey.type} • {survey._count.responses} responses
                      </p>
                    </div>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline">
                        View Results
                      </Button>
                      <Button size="sm" variant="outline">
                        Send Survey
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Loyalty Programs Tab */}
      {activeTab === 'loyalty' && (
        <div className="space-y-8">
          {/* Create Loyalty Program */}
          <Card>
            <CardHeader>
              <CardTitle>Create Loyalty Program</CardTitle>
              <CardDescription>Reward repeat customers and encourage loyalty</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLoyaltySubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="loyaltyName">Program Name</Label>
                    <Input
                      id="loyaltyName"
                      value={loyaltyForm.name}
                      onChange={(e) => setLoyaltyForm({...loyaltyForm, name: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="loyaltyType">Program Type</Label>
                    <select
                      id="loyaltyType"
                      value={loyaltyForm.type}
                      onChange={(e) => setLoyaltyForm({...loyaltyForm, type: e.target.value})}
                      className="w-full p-2 border rounded"
                    >
                      <option value="points">Points System</option>
                      <option value="visits">Visit-Based</option>
                      <option value="spending">Spending-Based</option>
                    </select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="loyaltyDescription">Description</Label>
                  <Input
                    id="loyaltyDescription"
                    value={loyaltyForm.description}
                    onChange={(e) => setLoyaltyForm({...loyaltyForm, description: e.target.value})}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="loyaltyRules">Rules (JSON)</Label>
                    <textarea
                      id="loyaltyRules"
                      value={loyaltyForm.rules}
                      onChange={(e) => setLoyaltyForm({...loyaltyForm, rules: e.target.value})}
                      className="w-full p-2 border rounded"
                      rows={4}
                      placeholder='{"pointsPerReal": 1, "minimumPoints": 100}'
                    />
                  </div>
                  <div>
                    <Label htmlFor="loyaltyBenefits">Benefits (one per line)</Label>
                    <textarea
                      id="loyaltyBenefits"
                      value={loyaltyForm.benefits}
                      onChange={(e) => setLoyaltyForm({...loyaltyForm, benefits: e.target.value})}
                      className="w-full p-2 border rounded"
                      rows={4}
                      placeholder="10% discount on services&#10;Free grooming after 10 visits&#10;Priority scheduling"
                    />
                  </div>
                </div>

                <Button type="submit">Create Loyalty Program</Button>
              </form>
            </CardContent>
          </Card>

          {/* Loyalty Programs List */}
          <Card>
            <CardHeader>
              <CardTitle>Active Loyalty Programs</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {loyaltyPrograms.map((program) => (
                  <div key={program.id} className="flex justify-between items-center p-4 border rounded">
                    <div>
                      <h3 className="font-medium">{program.name}</h3>
                      <p className="text-sm text-gray-600">{program.description}</p>
                      <p className="text-sm text-gray-600">
                        {program.type} • {program._count.memberships} members
                      </p>
                    </div>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline">
                        View Members
                      </Button>
                      <Button size="sm" variant="outline">
                        Manage Rewards
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Reports Tab */}
      {activeTab === 'reports' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Message Statistics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span>Total Messages:</span>
                    <span className="font-bold">{messages.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Delivered:</span>
                    <span className="font-bold text-green-600">
                      {messages.filter(m => m.status === 'delivered').length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Pending:</span>
                    <span className="font-bold text-yellow-600">
                      {messages.filter(m => m.status === 'pending').length}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Survey Statistics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span>Active Surveys:</span>
                    <span className="font-bold">{surveys.filter(s => s.isActive).length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total Responses:</span>
                    <span className="font-bold">
                      {surveys.reduce((sum, s) => sum + s._count.responses, 0)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Avg Rating:</span>
                    <span className="font-bold">4.2 ⭐</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Loyalty Statistics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span>Active Programs:</span>
                    <span className="font-bold">{loyaltyPrograms.filter(p => p.isActive).length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total Members:</span>
                    <span className="font-bold">
                      {loyaltyPrograms.reduce((sum, p) => sum + p._count.memberships, 0)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Points Issued:</span>
                    <span className="font-bold">2,450</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Communication Effectiveness</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-4 border rounded">
                  <div>
                    <p className="font-medium">Vaccine Reminder Campaign</p>
                    <p className="text-sm text-gray-600">Sent to 45 pet owners</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-green-600">92% Open Rate</p>
                    <p className="text-sm text-gray-600">3 appointments booked</p>
                  </div>
                </div>

                <div className="flex justify-between items-center p-4 border rounded">
                  <div>
                    <p className="font-medium">Customer Satisfaction Survey</p>
                    <p className="text-sm text-gray-600">Sent after 28 appointments</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-blue-600">4.3/5 Avg Rating</p>
                    <p className="text-sm text-gray-600">85% response rate</p>
                  </div>
                </div>

                <div className="flex justify-between items-center p-4 border rounded">
                  <div>
                    <p className="font-medium">Loyalty Program</p>
                    <p className="text-sm text-gray-600">Active members: 67</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-purple-600">23% Retention Increase</p>
                    <p className="text-sm text-gray-600">R$ 1,200 in rewards redeemed</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default Communication;
