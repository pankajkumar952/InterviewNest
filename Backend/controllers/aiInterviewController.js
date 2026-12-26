const mongoose = require('mongoose');
const AIInterviewAssignment = require('../models/AIInterviewAssignment');
const User = require('../models/User');
const { canStartScheduledInterview, validateScheduleInput } = require('../services/aiInterviewRules');

exports.create = async (req, res) => {
  const validation = validateScheduleInput(req.body);
  if (validation.error) {
    return res.status(400).json({ success: false, message: validation.error });
  }

  try {
    const candidate = await User.findOne({
      email: validation.value.candidateEmail,
      role: 'candidate',
    }).select('_id name email');
    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: 'No candidate account was found for that email.',
      });
    }

    const assignment = await AIInterviewAssignment.create({
      recruiter: req.user.id,
      candidate: candidate._id,
      role: validation.value.role,
      interviewType: validation.value.interviewType,
      language: validation.value.language,
      scheduledAt: validation.value.scheduledAt,
    });

    return res.status(201).json({
      success: true,
      assignment: {
        _id: assignment._id,
        candidate: { name: candidate.name, email: candidate.email },
        role: assignment.role,
        interviewType: assignment.interviewType,
        language: assignment.language,
        scheduledAt: assignment.scheduledAt,
        status: assignment.status,
        finalDecision: assignment.finalDecision,
      },
    });
  } catch (error) {
    console.error('Create AI interview assignment failed:', error.message);
    return res.status(500).json({ success: false, message: 'Could not schedule the AI interview.' });
  }
};

exports.listForCandidate = async (req, res) => {
  try {
    const assignments = await AIInterviewAssignment.find({ candidate: req.user.id })
      .populate('recruiter', 'name')
      .sort({ scheduledAt: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      assignments: assignments.map(assignment => ({
        _id: assignment._id,
        role: assignment.role,
        interviewType: assignment.interviewType,
        language: assignment.language,
        scheduledAt: assignment.scheduledAt,
        status: assignment.status,
        recruiterName: assignment.recruiter?.name || 'Recruiter',
      })),
    });
  } catch (error) {
    console.error('List candidate AI interviews failed:', error.message);
    return res.status(500).json({ success: false, message: 'Could not load scheduled AI interviews.' });
  }
};

exports.listForRecruiter = async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { recruiter: req.user.id };
    const assignments = await AIInterviewAssignment.find(filter)
      .populate('candidate', 'name email')
      .populate('report', 'role scoreVerified avgScore totalQuestions answeredQuestions strongAnswers records createdAt')
      .sort({ scheduledAt: -1 })
      .lean();

    return res.status(200).json({ success: true, assignments });
  } catch (error) {
    console.error('List recruiter AI interviews failed:', error.message);
    return res.status(500).json({ success: false, message: 'Could not load AI interview reports.' });
  }
};

exports.start = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid interview assignment.' });
  }

  try {
    const assignment = await AIInterviewAssignment.findOne({
      _id: req.params.id,
      candidate: req.user.id,
    });
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Interview assignment not found.' });
    }
    if (assignment.status === 'completed' || assignment.status === 'cancelled') {
      return res.status(409).json({ success: false, message: 'This interview is no longer available.' });
    }
    if (!canStartScheduledInterview(assignment.scheduledAt)) {
      return res.status(409).json({
        success: false,
        message: 'This interview can be started 15 minutes before its scheduled time.',
      });
    }

    if (assignment.status === 'scheduled') {
      assignment.status = 'in_progress';
      assignment.startedAt = new Date();
      await assignment.save();
    }

    return res.status(200).json({
      success: true,
      assignment: {
        _id: assignment._id,
        role: assignment.role,
        interviewType: assignment.interviewType,
        language: assignment.language,
        scheduledAt: assignment.scheduledAt,
        status: assignment.status,
      },
    });
  } catch (error) {
    console.error('Start candidate AI interview failed:', error.message);
    return res.status(500).json({ success: false, message: 'Could not start this AI interview.' });
  }
};

exports.updateDecision = async (req, res) => {
  const { finalDecision, recruiterNotes = '' } = req.body || {};
  const allowedDecisions = ['pending', 'hire', 'advance', 'hold', 'decline'];
  if (
    !mongoose.Types.ObjectId.isValid(req.params.id) ||
    !allowedDecisions.includes(finalDecision) ||
    typeof recruiterNotes !== 'string' ||
    recruiterNotes.length > 2000
  ) {
    return res.status(400).json({ success: false, message: 'Provide a valid final decision and notes.' });
  }

  try {
    const filter = { _id: req.params.id };
    if (req.user.role !== 'admin') filter.recruiter = req.user.id;
    const assignment = await AIInterviewAssignment.findOne(filter);
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'AI interview assignment not found.' });
    }
    if (assignment.status !== 'completed' || !assignment.report) {
      return res.status(409).json({
        success: false,
        message: 'A final HR decision is available after the interview report is complete.',
      });
    }

    assignment.finalDecision = finalDecision;
    assignment.recruiterNotes = recruiterNotes.trim();
    await assignment.save();

    return res.status(200).json({
      success: true,
      finalDecision: assignment.finalDecision,
      recruiterNotes: assignment.recruiterNotes,
    });
  } catch (error) {
    console.error('Update AI interview decision failed:', error.message);
    return res.status(500).json({ success: false, message: 'Could not update the HR decision.' });
  }
};
