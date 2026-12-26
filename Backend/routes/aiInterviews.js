const express = require('express');
const controller = require('../controllers/aiInterviewController');
const { protect, allowRoles } = require('../middleware/auth');
const idempotency = require('../middleware/idempotency');

const router = express.Router();
router.use(protect);

router.post('/', allowRoles('recruiter', 'admin'), idempotency('ai-interview-create'), controller.create);
router.get('/candidate', allowRoles('candidate'), controller.listForCandidate);
router.get('/recruiter', allowRoles('recruiter', 'admin'), controller.listForRecruiter);
router.post('/:id/start', allowRoles('candidate'), controller.start);
router.patch('/:id/decision', allowRoles('recruiter', 'admin'), controller.updateDecision);

module.exports = router;
