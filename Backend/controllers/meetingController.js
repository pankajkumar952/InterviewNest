// backend/controllers/meetingController.js
const Meeting = require('../models/Meeting');
const { v4: uuidv4 } = require('uuid');
const turnService = require('../services/turnService');

exports.getIceServers = async (req, res) => {
  try {
    const configuration = await turnService.getIceServers();
    return res.status(200).json({ success: true, ...configuration });
  } catch (error) {
    console.error('TURN configuration request failed:', error.message);
    const statusCode = error.code === 'TURN_CONFIG' ? 503 : 502;
    return res.status(statusCode).json({
      success: false,
      message: statusCode === 503
        ? 'TURN credentials are incomplete. Check the backend configuration.'
        : 'TURN credentials could not be issued. Check provider configuration and try again.',
    });
  }
};

// Create new meeting
exports.createMeeting = async (req, res) => {
  try {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    if (title.length > 120) {
      return res.status(400).json({ success: false, message: 'Meeting titles must be 120 characters or fewer.' });
    }
    const userId = req.user.id;

    // Generate unique room ID
    const roomId = uuidv4();

    const meeting = await Meeting.create({
      roomId,
      title: title || 'Interview Session',
      host: userId,
      participants: [{
        user: userId,
        joinedAt: new Date()
      }],
      status: 'ongoing',
      startTime: new Date()
    });

    res.status(201).json({
      success: true,
      message: 'Meeting created successfully',
      meeting: {
        id: meeting._id,
        roomId: meeting.roomId,
        title: meeting.title,
        status: meeting.status
      }
    });

  } catch (error) {
    console.error('Create meeting error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Error creating meeting',
    });
  }
};

// Get meeting by room ID
exports.getMeeting = async (req, res) => {
  try {
    const { roomId } = req.params;

    const meeting = await Meeting.findOne({ roomId })
      .populate('host', 'name email')
      .populate('participants.user', 'name email');

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: 'Meeting not found'
      });
    }

    const userId = req.user.id.toString();
    const isHost = meeting.host._id.toString() === userId;
    const isParticipant = meeting.participants.some(
      (participant) => participant.user._id.toString() === userId
    );
    if (!isHost && !isParticipant) {
      return res.status(403).json({ success: false, message: 'You do not have access to this meeting' });
    }

    res.status(200).json({
      success: true,
      meeting,
      isHost
    });

  } catch (error) {
    console.error('Get meeting error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Error fetching meeting',
    });
  }
};

// Join meeting
exports.joinMeeting = async (req, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user.id;

    const meeting = await Meeting.findOne({ roomId });

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: 'Meeting not found'
      });
    }

    if (meeting.status !== 'ongoing') {
      return res.status(409).json({
        success: false,
        message: 'This meeting is no longer active'
      });
    }

    // Check if user already in participants
    const alreadyJoined = meeting.participants.some(
      p => p.user.toString() === userId
    );

    if (!alreadyJoined) {
      meeting.participants.push({
        user: userId,
        joinedAt: new Date()
      });
      await meeting.save();
    }

    res.status(200).json({
      success: true,
      message: 'Joined meeting successfully',
      meeting: {
        id: meeting._id,
        roomId: meeting.roomId,
        title: meeting.title,
        status: meeting.status,
        isHost: meeting.host.toString() === userId
      }
    });

  } catch (error) {
    console.error('Join meeting error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Error joining meeting',
    });
  }
};

// End meeting
exports.endMeeting = async (req, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user.id;

    const meeting = await Meeting.findOne({ roomId });

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: 'Meeting not found'
      });
    }

    // Only host can end meeting
    if (meeting.host.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Only host can end the meeting'
      });
    }

    meeting.status = 'completed';
    meeting.endTime = new Date();
    
    // Calculate duration in minutes
    const durationMs = meeting.endTime - meeting.startTime;
    meeting.duration = Math.round(durationMs / 60000);

    await meeting.save();

    res.status(200).json({
      success: true,
      message: 'Meeting ended successfully',
      duration: meeting.duration
    });

  } catch (error) {
    console.error('End meeting error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Error ending meeting',
    });
  }
};

// Get user's meetings
exports.getUserMeetings = async (req, res) => {
  try {
    const userId = req.user.id;

    const meetings = await Meeting.find({
      $or: [
        { host: userId },
        { 'participants.user': userId }
      ]
    })
    .populate('host', 'name email')
    .sort({ createdAt: -1 })
    .limit(20);

    res.status(200).json({
      success: true,
      count: meetings.length,
      meetings
    });

  } catch (error) {
    console.error('Get user meetings error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Error fetching meetings',
    });
  }
};