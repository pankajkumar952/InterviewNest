const express     = require('express');
const router      = express.Router();
const aiCtrl      = require('../controllers/aiController');
const { protect, allowRoles } = require('../middleware/auth');
const { aiLimiter } = require('../middleware/rateLimits');

router.use(aiLimiter);

router.post('/generate-questions', protect, allowRoles('candidate'), aiCtrl.generateQuestions);
router.post('/analyze-answer', protect, allowRoles('candidate'), aiCtrl.analyzeAnswer);
router.post('/get-response', protect, allowRoles('candidate'), aiCtrl.getAIResponse);
router.post('/assistant-chat',     aiCtrl.assistantChat);

router.post('/save-report', protect, allowRoles('candidate'), aiCtrl.saveReport);
router.get('/my-reports', protect, allowRoles('candidate'), aiCtrl.getMyReports);
router.post('/generate-roadmap', protect, allowRoles('candidate'), aiCtrl.generateRoadmap);


module.exports = router;