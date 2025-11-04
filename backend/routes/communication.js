import express from 'express';
import { prisma } from '../index.js';

const router = express.Router();

// Automated Messages
router.get('/automated-messages', async (req, res) => {
  try {
    const messages = await prisma.automatedMessage.findMany({
      include: {
        _count: {
          select: { messages: true },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/automated-messages', async (req, res) => {
  try {
    const { title, content, type, channel, targetType, triggerType, triggerEvent, daysBefore } = req.body;

    const message = await prisma.automatedMessage.create({
      data: {
        title,
        content,
        type,
        channel,
        targetType,
        triggerType,
        triggerEvent,
        daysBefore,
      },
    });

    res.status(201).json(message);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Send automated message
router.post('/automated-messages/:id/send', async (req, res) => {
  try {
    const { id } = req.params;
    const { recipientIds } = req.body;

    const automatedMessage = await prisma.automatedMessage.findUnique({
      where: { id },
    });

    if (!automatedMessage) {
      return res.status(404).json({ message: 'Automated message not found' });
    }

    const messages = [];

    for (const recipientId of recipientIds) {
      // Determine recipient type and get contact info
      let recipientType = 'owner';
      let contactInfo = '';

      // Try to find as owner first
      const owner = await prisma.owner.findUnique({
        where: { id: recipientId },
      });

      if (owner) {
        contactInfo = owner.phone || owner.email || '';
      } else {
        // Try to find as patient and get owner
        const patient = await prisma.patient.findUnique({
          where: { id: recipientId },
          include: { owner: true },
        });

        if (patient && patient.owner) {
          recipientType = 'patient';
          contactInfo = patient.owner.phone || patient.owner.email || '';
        }
      }

      if (contactInfo) {
        const message = await prisma.message.create({
          data: {
            automatedMessageId: id,
            recipientId,
            recipientType,
            channel: automatedMessage.channel,
            content: automatedMessage.content,
          },
        });

        messages.push(message);
      }
    }

    // Update sent count
    await prisma.automatedMessage.update({
      where: { id },
      data: {
        sentCount: {
          increment: messages.length,
        },
      },
    });

    res.status(201).json(messages);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get messages
router.get('/messages', async (req, res) => {
  try {
    const { status, channel } = req.query;

    const where = {};
    if (status) where.status = status;
    if (channel) where.channel = channel;

    const messages = await prisma.message.findMany({
      where,
      include: {
        automatedMessage: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update message status
router.patch('/messages/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, sentAt, deliveredAt, errorMessage } = req.body;

    const message = await prisma.message.update({
      where: { id },
      data: {
        status,
        sentAt: sentAt ? new Date(sentAt) : null,
        deliveredAt: deliveredAt ? new Date(deliveredAt) : null,
        errorMessage,
      },
    });

    res.json(message);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Surveys
router.get('/surveys', async (req, res) => {
  try {
    const surveys = await prisma.survey.findMany({
      include: {
        _count: {
          select: { responses: true },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    res.json(surveys);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/surveys', async (req, res) => {
  try {
    const { title, description, type, questions } = req.body;

    const survey = await prisma.survey.create({
      data: {
        title,
        description,
        type,
        questions: JSON.stringify(questions),
      },
    });

    res.status(201).json(survey);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get survey responses
router.get('/surveys/:id/responses', async (req, res) => {
  try {
    const { id } = req.params;

    const responses = await prisma.surveyResponse.findMany({
      where: { surveyId: id },
      include: {
        owner: true,
      },
      orderBy: {
        submittedAt: 'desc',
      },
    });

    res.json(responses);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Submit survey response
router.post('/surveys/:id/responses', async (req, res) => {
  try {
    const { id } = req.params;
    const { ownerId, appointmentId, responses, rating, comments } = req.body;

    const surveyResponse = await prisma.surveyResponse.create({
      data: {
        surveyId: id,
        ownerId,
        appointmentId,
        responses: JSON.stringify(responses),
        rating,
        comments,
      },
    });

    res.status(201).json(surveyResponse);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Loyalty Programs
router.get('/loyalty-programs', async (req, res) => {
  try {
    const programs = await prisma.loyaltyProgram.findMany({
      where: { isActive: true },
      include: {
        _count: {
          select: { memberships: true },
        },
      },
    });
    res.json(programs);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/loyalty-programs', async (req, res) => {
  try {
    const { name, description, type, rules, benefits } = req.body;

    const program = await prisma.loyaltyProgram.create({
      data: {
        name,
        description,
        type,
        rules: JSON.stringify(rules),
        benefits: JSON.stringify(benefits),
      },
    });

    res.status(201).json(program);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Loyalty Memberships
router.get('/loyalty-memberships', async (req, res) => {
  try {
    const { ownerId, programId } = req.query;

    const where = {};
    if (ownerId) where.ownerId = ownerId;
    if (programId) where.programId = programId;

    const memberships = await prisma.loyaltyMembership.findMany({
      where,
      include: {
        program: true,
        owner: true,
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    res.json(memberships);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create loyalty membership
router.post('/loyalty-memberships', async (req, res) => {
  try {
    const { programId, ownerId } = req.body;

    // Check if membership already exists
    const existing = await prisma.loyaltyMembership.findFirst({
      where: {
        programId,
        ownerId,
      },
    });

    if (existing) {
      return res.status(400).json({ message: 'Membership already exists' });
    }

    const membership = await prisma.loyaltyMembership.create({
      data: {
        programId,
        ownerId,
      },
      include: {
        program: true,
        owner: true,
      },
    });

    res.status(201).json(membership);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Add loyalty points
router.post('/loyalty-memberships/:id/points', async (req, res) => {
  try {
    const { id } = req.params;
    const { points, type, description, referenceId } = req.body;

    const membership = await prisma.loyaltyMembership.findUnique({
      where: { id },
    });

    if (!membership) {
      return res.status(404).json({ message: 'Membership not found' });
    }

    // Create transaction
    await prisma.loyaltyTransaction.create({
      data: {
        membershipId: id,
        type,
        points,
        description,
        referenceId,
      },
    });

    // Update membership points
    const newPoints = type === 'earn' ? membership.points + points : membership.points - points;

    const updatedMembership = await prisma.loyaltyMembership.update({
      where: { id },
      data: {
        points: Math.max(0, newPoints), // Don't allow negative points
        lastActivity: new Date(),
      },
      include: {
        program: true,
        owner: true,
      },
    });

    res.json(updatedMembership);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get loyalty transactions
router.get('/loyalty-transactions', async (req, res) => {
  try {
    const { membershipId, type } = req.query;

    const where = {};
    if (membershipId) where.membershipId = membershipId;
    if (type) where.type = type;

    const transactions = await prisma.loyaltyTransaction.findMany({
      where,
      include: {
        membership: {
          include: {
            owner: true,
            program: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Trigger automated messages based on events
router.post('/trigger-messages', async (req, res) => {
  try {
    const { eventType, referenceId } = req.body;

    // Find automated messages for this event type
    const automatedMessages = await prisma.automatedMessage.findMany({
      where: {
        triggerType: 'event_based',
        triggerEvent: eventType,
        isActive: true,
      },
    });

    const triggeredMessages = [];

    for (const automatedMessage of automatedMessages) {
      // Find recipients based on event type
      let recipientIds = [];

      switch (eventType) {
        case 'vaccine_due':
          // Find owners of patients with vaccines due
          const patientsWithDueVaccines = await prisma.patient.findMany({
            where: {
              vaccines: {
                some: {
                  nextDose: {
                    lte: new Date(Date.now() + (automatedMessage.daysBefore || 0) * 24 * 60 * 60 * 1000),
                  },
                },
              },
            },
            select: { ownerId: true },
          });
          recipientIds = patientsWithDueVaccines.map(p => p.ownerId);
          break;

        case 'appointment_scheduled':
          // Find owners of upcoming appointments
          const upcomingAppointments = await prisma.appointment.findMany({
            where: {
              date: {
                gte: new Date(),
                lte: new Date(Date.now() + (automatedMessage.daysBefore || 0) * 24 * 60 * 60 * 1000),
              },
              status: 'scheduled',
            },
            include: { patient: true },
          });
          recipientIds = upcomingAppointments.map(a => a.patient.ownerId);
          break;

        case 'birthday':
          // Find owners with birthdays
          const today = new Date();
          const ownersWithBirthdays = await prisma.owner.findMany({
            where: {
              // This would need more complex date logic for birthdays
            },
          });
          recipientIds = ownersWithBirthdays.map(o => o.id);
          break;
      }

      if (recipientIds.length > 0) {
        // Send the automated message
        const sentMessages = await sendAutomatedMessage(automatedMessage.id, recipientIds);
        triggeredMessages.push(...sentMessages);
      }
    }

    res.json(triggeredMessages);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Helper function to send automated message
async function sendAutomatedMessage(automatedMessageId, recipientIds) {
  const automatedMessage = await prisma.automatedMessage.findUnique({
    where: { id: automatedMessageId },
  });

  if (!automatedMessage) return [];

  const messages = [];

  for (const recipientId of recipientIds) {
    let recipientType = 'owner';
    let contactInfo = '';

    // Try to find as owner first
    const owner = await prisma.owner.findUnique({
      where: { id: recipientId },
    });

    if (owner) {
      contactInfo = owner.phone || owner.email || '';
    } else {
      // Try to find as patient and get owner
      const patient = await prisma.patient.findUnique({
        where: { id: recipientId },
        include: { owner: true },
      });

      if (patient && patient.owner) {
        recipientType = 'patient';
        contactInfo = patient.owner.phone || patient.owner.email || '';
      }
    }

    if (contactInfo) {
      const message = await prisma.message.create({
        data: {
          automatedMessageId,
          recipientId,
          recipientType,
          channel: automatedMessage.channel,
          content: automatedMessage.content,
          status: 'sent', // In real implementation, this would be 'pending' until sent
          sentAt: new Date(),
        },
      });

      messages.push(message);
    }
  }

  // Update sent count
  await prisma.automatedMessage.update({
    where: { id: automatedMessageId },
    data: {
      sentCount: {
        increment: messages.length,
      },
    },
  });

  return messages;
}

export default router;
