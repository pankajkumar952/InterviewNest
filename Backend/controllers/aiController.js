// backend/controllers/aiController.js
// COMPLETE FILE — replace your existing aiController.js with this entire file

const Report    = require('../models/Report');
const AIInterviewAssignment = require('../models/AIInterviewAssignment');
const mongoose = require('mongoose');
const aiService = require('../services/groqService');

// ── GENERATE QUESTIONS ────────────────────────────────────────────────────────
exports.generateQuestions = async (req, res) => {
  try {
    const { role, count = 5, language = 'english' } = req.body || {};
    if (typeof role !== 'string' || !role.trim() || role.length > 120) {
      return res.status(400).json({ success: false, message: 'A role of 1-120 characters is required' });
    }
    if (!Number.isInteger(count) || count < 1 || count > 10) {
      return res.status(400).json({ success: false, message: 'count must be an integer from 1 to 10' });
    }
    if (!['english', 'hindi'].includes(language)) {
      return res.status(400).json({ success: false, message: 'language must be english or hindi' });
    }
    const result = await aiService.generateQuestions(role.trim(), count, language);
    res.status(200).json({
      success: true,
      questions: result.questions,
      data: result.data,
      isFallback: result.isFallback,
      source: result.source,
      reason: result.reason,
    });
  } catch (error) {
    console.error('Question generation error:', error.message);
    res.status(500).json({ success:false, message:'Failed to generate questions' });
  }
};

// ── ANALYZE ANSWER ────────────────────────────────────────────────────────────
exports.analyzeAnswer = async (req, res) => {
  try {
    const { question, answer, role = '', language = 'english' } = req.body || {};
    if (
      typeof question !== 'string' || !question.trim() || question.length > 1000 ||
      typeof answer !== 'string' || !answer.trim() || answer.length > 10000 ||
      typeof role !== 'string' || role.length > 120 ||
      !['english', 'hindi'].includes(language)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Provide a question (up to 1000 characters), answer (up to 10000), and role (up to 120)',
      });
    }

    const result = await aiService.analyzeAnswer(question, answer, role, language);

    res.status(200).json({
      success:      true,
      data:         result.data,
      analysis:     result.analysis     || '',
      score:        result.score,
      strengths:    result.strengths    || [],
      improvements: result.improvements || [],
      modelAnswer:  result.modelAnswer  || result.model_answer || '',
      isFallback:   Boolean(result.isFallback),
      source:       result.source || 'groq',
      reason:       result.reason,
    });
  } catch (error) {
    console.error('Analyze answer error:', error.message);
    res.status(500).json({ success:false, message:'Failed to analyze answer' });
  }
};

// ── GET AI RESPONSE ───────────────────────────────────────────────────────────
exports.getAIResponse = async (req, res) => {
  try {
    const { context = '', userMessage = '' } = req.body || {};
    if (
      typeof context !== 'string' || context.length > 2000 ||
      typeof userMessage !== 'string' || !userMessage.trim() || userMessage.length > 2000
    ) {
      return res.status(400).json({ success: false, message: 'Provide valid context and a message up to 2000 characters' });
    }
    const result = await aiService.generateAIResponse(context, userMessage);
    res.status(200).json({
      success: true,
      response: result.data,
      data: result.data,
      source: result.source,
      reason: result.reason,
    });
  } catch (error) {
    console.error('AI response error:', error.message);
    res.status(502).json({ success:false, message:'AI response is unavailable right now' });
  }
};

// ── GENERAL WEBSITE ASSISTANT ─────────────────────────────────────────────────
exports.assistantChat = async (req, res) => {
  const { messages } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 12) {
    return res.status(400).json({
      success: false,
      message: 'Provide between 1 and 12 chat messages',
    });
  }

  const validMessages = messages.every((message) =>
    message &&
    ['user', 'assistant'].includes(message.role) &&
    typeof message.content === 'string' &&
    message.content.trim().length > 0 &&
    message.content.length <= 2000
  );
  if (!validMessages || messages[messages.length - 1].role !== 'user') {
    return res.status(400).json({
      success: false,
      message: 'Messages must contain valid user and assistant text, ending with a user message',
    });
  }

  try {
    const result = await aiService.generateAssistantResponse(messages);
    res.status(200).json({
      success: true,
      response: result.data,
      data: result.data,
      source: result.source,
      reason: result.reason,
    });
  } catch (error) {
    console.error('Assistant chat error:', error.message);
    res.status(502).json({
      success: false,
      message: 'The assistant could not respond right now. Please try again.',
    });
  }
};

// ── SAVE REPORT ───────────────────────────────────────────────────────────────
exports.saveReport = async (req, res) => {
  try {
    if (!req.user)
      return res.status(401).json({ success:false, message:'User not authenticated' });

    const { role, avgScore, totalQuestions, records, assignmentId } = req.body || {};

    const parsedAvgScore = avgScore === null || avgScore === undefined ? null : Number(avgScore);
    if (
      typeof role !== 'string' ||
      !role.trim() ||
      role.length > 120 ||
      (assignmentId !== undefined && !mongoose.Types.ObjectId.isValid(assignmentId)) ||
      (records !== undefined &&
        (!Array.isArray(records) || records.length > 100 ||
          records.some((record) => !record || typeof record !== 'object' || Array.isArray(record)))) ||
      (parsedAvgScore !== null &&
        (!Number.isFinite(parsedAvgScore) || parsedAvgScore < 0 || parsedAvgScore > 100))
    ) {
      return res.status(400).json({ success:false, message:'A valid role, optional 0-100 avgScore, and records array are required' });
    }

    let assignment = null;
    if (assignmentId) {
      assignment = await AIInterviewAssignment.findOne({
        _id: assignmentId,
        candidate: req.user.id,
      });
      if (!assignment) {
        return res.status(404).json({ success: false, message: 'Interview assignment not found.' });
      }
      const existingReport = await Report.findOne({ assignment: assignment._id }) ||
        (assignment.report ? await Report.findById(assignment.report) : null);
      if (existingReport) {
        if (assignment.status === 'in_progress') {
          assignment.status = 'completed';
          assignment.report = existingReport._id;
          assignment.completedAt = assignment.completedAt || new Date();
          await assignment.save();
        } else if (assignment.status !== 'completed') {
          return res.status(409).json({ success: false, message: 'This interview is not in progress.' });
        }
        return res.status(200).json({ success: true, report: existingReport });
      }
      if (assignment.status !== 'in_progress') {
        return res.status(409).json({ success: false, message: 'This interview is not in progress.' });
      }
    }

    const normalizedRecords = (Array.isArray(records) ? records : []).map((record) => {
      const score = record.score === null || record.score === undefined ||
        (typeof record.score === 'string' && !record.score.trim())
        ? null
        : Number(record.score);
      return {
        question: typeof record.question === 'string' ? record.question.slice(0, 1000) : '',
        answer: typeof record.answer === 'string' ? record.answer.slice(0, 10000) : '',
        analysis: typeof record.analysis === 'string' ? record.analysis.slice(0, 4000) : '',
        score: Number.isFinite(score) ? Math.min(100, Math.max(0, score)) : null,
        isFallback: record.isFallback === true,
        source: typeof record.source === 'string' ? record.source.slice(0, 40) : 'llm',
        strengths: Array.isArray(record.strengths)
          ? record.strengths.filter((item) => typeof item === 'string').slice(0, 10)
          : [],
        improvements: Array.isArray(record.improvements)
          ? record.improvements.filter((item) => typeof item === 'string').slice(0, 10)
          : [],
        modelAnswer: typeof (record.modelAnswer || record.model_answer) === 'string'
          ? (record.modelAnswer || record.model_answer).slice(0, 4000)
          : '',
        wordCount: Number.isFinite(Number(record.wordCount))
          ? Math.max(0, Math.min(100000, Math.trunc(Number(record.wordCount))))
          : 0,
        fillerCount: Number.isFinite(Number(record.fillerCount))
          ? Math.max(0, Math.min(100000, Math.trunc(Number(record.fillerCount))))
          : 0,
        skipped: record.skipped === true,
      };
    });
    const reportScores = normalizedRecords
      .filter((record) => !record.skipped && record.answer.trim() && Number.isFinite(record.score))
      .map((record) => record.score);
    const calculatedAverage = reportScores.length
      ? Math.round(reportScores.reduce((sum, score) => sum + score, 0) / reportScores.length)
      : null;
    const reportTotal = Math.min(
      100,
      Math.max(
        normalizedRecords.length,
        typeof totalQuestions === 'number' && Number.isInteger(totalQuestions) ? totalQuestions : 0
      )
    );

    let report;
    try {
      report = await Report.create({
        user:              req.user.id,
        assignment:        assignment?._id || null,
        role:              assignment?.role || role.trim(),
        scoreVerified:     false,
        avgScore:          calculatedAverage,
        totalQuestions:    reportTotal,
        answeredQuestions: normalizedRecords.filter((record) => !record.skipped && record.answer.trim()).length,
        strongAnswers:     normalizedRecords.filter((record) =>
          !record.skipped && record.answer.trim() && Number.isFinite(record.score) && record.score >= 70
        ).length,
        records:           normalizedRecords,
      });
    } catch (error) {
      if (!assignment || error.code !== 11000) throw error;
      report = await Report.findOne({ assignment: assignment._id });
      if (!report) throw error;
    }

    if (assignment) {
      assignment.status = 'completed';
      assignment.report = report._id;
      assignment.completedAt = new Date();
      await assignment.save();
    }

    console.log('Report saved | user:', req.user.id, '| role:', role, '| records:', normalizedRecords.length);
    res.status(201).json({ success:true, report });

  } catch (error) {
    console.error('Save report error:', error.message);
    res.status(500).json({ success:false, message:'Failed to save report' });
  }
};

// ── GET MY REPORTS ────────────────────────────────────────────────────────────
exports.getMyReports = async (req, res) => {
  try {
    if (!req.user)
      return res.status(401).json({ success:false, message:'Not authenticated' });

    const reports = await Report.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({ success:true, reports });
  } catch (error) {
    console.error('Get reports error:', error.message);
    res.status(500).json({ success:false, message:'Failed to fetch reports' });
  }
};

// ── GENERATE INTERVIEW ROADMAP ────────────────────────────────────────────────
exports.generateRoadmap = async (req, res) => {
  try {
    if (!req.user)
      return res.status(401).json({ success: false, message: 'Not authenticated' });

    const { role, experience, weakAreas = [], targetCompanies = [] } = req.body || {};

    if (
      typeof role !== 'string' || !role.trim() || role.length > 120 ||
      typeof experience !== 'string' || !experience.trim() || experience.length > 80 ||
      !Array.isArray(weakAreas) || weakAreas.length > 20 ||
      !weakAreas.every((area) => typeof area === 'string' && area.length <= 100) ||
      !Array.isArray(targetCompanies) || targetCompanies.length > 20 ||
      !targetCompanies.every((company) => typeof company === 'string' && company.length <= 100)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Provide valid role, experience, weakAreas, and targetCompanies values',
      });
    }

    // Fetch past reports to personalise the roadmap
    const reports = await Report.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    let performanceContext = '';
    const scoredReports = reports.filter((report) => Number.isFinite(report.avgScore));
    if (scoredReports.length > 0) {
      const avgScore = Math.round(scoredReports.reduce((sum, report) => sum + report.avgScore, 0) / scoredReports.length);
      const allRecords = reports.flatMap(r => r.records || []);
      const lowScoreQs = allRecords
        .filter(r => Number.isFinite(r.score) && r.score < 50)
        .map(r => r.question)
        .slice(0, 5);
      performanceContext = `
The candidate has completed ${scoredReports.length} scored practice interview(s) with an average score of ${avgScore}/100.
${lowScoreQs.length > 0 ? `They struggled with: ${lowScoreQs.join('; ')}` : ''}
${weakAreas.length > 0 ? `Self-identified weak areas: ${weakAreas.join(', ')}` : ''}
      `.trim();
    }

    const prompt = `
You are an expert interview coach. Generate a personalized week-by-week interview preparation roadmap.

Candidate Profile:
- Role: ${role}
- Experience Level: ${experience}
- Target Companies: ${targetCompanies.length > 0 ? targetCompanies.join(', ') : 'General tech companies'}
${performanceContext ? `\nPast Performance:\n${performanceContext}` : ''}

Generate a 6-week structured roadmap as a JSON object with this EXACT structure:
{
  "title": "Personalized ${role} Interview Roadmap",
  "summary": "2-3 sentence overview of the plan",
  "targetScore": 85,
  "estimatedHours": 42,
  "weeks": [
    {
      "week": 1,
      "theme": "Week theme title",
      "focus": "Primary focus area",
      "hours": 7,
      "topics": [
        {
          "name": "Topic name",
          "type": "concept",
          "priority": "high",
          "resources": ["Resource 1", "Resource 2"],
          "tip": "One specific actionable tip"
        }
      ],
      "milestone": "What the candidate should achieve by end of week",
      "dailyTask": "One 15-minute daily habit for this week"
    }
  ],
  "keySkills": [
    { "skill": "Skill name", "currentLevel": 3, "targetLevel": 8, "importance": "high" }
  ],
  "interviewTips": ["Tip 1", "Tip 2", "Tip 3"]
}

Make it specific to ${role} at ${experience} level. Include real resources (LeetCode, System Design Primer, CTCI, NeetCode, etc). Return ONLY valid JSON, no markdown backticks.
`;

    let raw;
    try {
      const completion = await aiService.generateAIResponse('', prompt);
      if (completion.source !== 'llm' || typeof completion.data !== 'string') {
        throw new Error('The AI provider did not return a roadmap');
      }
      const cleaned = completion.data.replace(/```json|```/g, '').trim();
      const roadmap = JSON.parse(cleaned);
      return res.status(200).json({
        success: true,
        roadmap,
        data: roadmap,
        isFallback: false,
        source: 'llm',
      });
    } catch (error) {
      console.error('Roadmap AI fallback:', error.message);
      const roadmap = buildFallbackRoadmap(role, experience);
      return res.status(200).json({
        success: true,
        roadmap,
        data: roadmap,
        isFallback: true,
        source: 'fallback',
        reason: 'provider_unavailable',
      });
    }

  } catch (error) {
    console.error('Generate roadmap error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to generate roadmap' });
  }
};

function buildFallbackRoadmap(role, experience) {
  return {
    title: `${role} Interview Roadmap`,
    summary: `A structured 6-week plan for ${role} interviews at ${experience} level. Build fundamentals first, then advance to mock interviews.`,
    targetScore: 85,
    estimatedHours: 42,
    weeks: [
      { week:1, theme:'Foundations & Self-Assessment', focus:'Core concepts review', hours:6,
        topics:[
          { name:'Data Structures Review', type:'concept', priority:'high', resources:['CTCI Ch 1-3','LeetCode Easy'], tip:'Solve 2 easy problems daily' },
          { name:'Resume & STAR Stories', type:'practice', priority:'high', resources:['Levels.fyi'], tip:'Prepare top 3 achievements now' },
        ], milestone:'Solve easy LeetCode problems comfortably', dailyTask:'1 LeetCode easy + 1 STAR story review' },
      { week:2, theme:'Core Algorithms', focus:'Arrays, Strings & Hash Maps', hours:8,
        topics:[
          { name:'Arrays & Strings', type:'practice', priority:'high', resources:['LeetCode Top 150','NeetCode.io'], tip:'Pattern-match before coding' },
          { name:'Hash Maps & Sets', type:'concept', priority:'high', resources:['Grokking Algorithms'], tip:'Understand O(1) lookup tradeoffs' },
        ], milestone:'Comfortable with medium array & hashmap problems', dailyTask:'2 LeetCode mediums + solution review' },
      { week:3, theme:'Advanced DSA', focus:'Trees, Graphs & DP', hours:8,
        topics:[
          { name:'Binary Trees & BST', type:'practice', priority:'high', resources:['LeetCode Trees','NeetCode'], tip:'Draw tree before coding' },
          { name:'Dynamic Programming', type:'concept', priority:'medium', resources:['Grokking DP Patterns'], tip:'Memoization first, then tabulation' },
        ], milestone:'Solve medium tree & basic DP problems', dailyTask:'Study one new algorithm pattern' },
      { week:4, theme:'System Design', focus:'Scalable architecture', hours:8,
        topics:[
          { name:'System Design Fundamentals', type:'concept', priority:'high', resources:['System Design Primer (GitHub)','ByteByteGo'], tip:'Requirements → Estimation → Design' },
          { name:'Real System Walkthroughs', type:'practice', priority:'high', resources:['Designing Data-Intensive Apps'], tip:'Design 1 real system per day' },
        ], milestone:'Design URL shortener, chat app, news feed from scratch', dailyTask:'One system design case study' },
      { week:5, theme:'Behavioural & Role-Specific', focus:'Soft skills mastery', hours:6,
        topics:[
          { name:'STAR Method Mastery', type:'practice', priority:'high', resources:['Amazon LP','interviewing.io'], tip:'Prepare 8-10 polished STAR stories' },
          { name:`${role}-Specific Prep`, type:'concept', priority:'high', resources:['Glassdoor','Blind'], tip:'Research the exact role deeply' },
        ], milestone:'Polished answers for top 20 behavioural questions', dailyTask:'Record yourself answering 1 question' },
      { week:6, theme:'Mock Interviews & Final Polish', focus:'Full simulation', hours:6,
        topics:[
          { name:'Full Mock Interviews', type:'mock', priority:'high', resources:['Pramp','ARIA Practice'], tip:'No notes — full simulation conditions' },
          { name:'Targeted Weak Area Drill', type:'practice', priority:'high', resources:['LeetCode company lists'], tip:'Focus only on known weak spots' },
        ], milestone:'Ready to interview at target companies with confidence', dailyTask:'1 full mock interview session' },
    ],
    keySkills: [
      { skill:'Data Structures & Algorithms', currentLevel:4, targetLevel:8, importance:'high' },
      { skill:'System Design', currentLevel:3, targetLevel:7, importance:'high' },
      { skill:'Behavioural / STAR', currentLevel:5, targetLevel:9, importance:'high' },
      { skill:'Domain Knowledge', currentLevel:5, targetLevel:8, importance:'medium' },
      { skill:'Communication', currentLevel:6, targetLevel:9, importance:'medium' },
    ],
    interviewTips: [
      'Think out loud — interviewers want to see your reasoning process, not just the answer.',
      'Clarify requirements before coding — always ask about edge cases and constraints first.',
      'Start brute-force, then optimise — never say "I need the perfect solution" before starting.',
    ],
  };
}