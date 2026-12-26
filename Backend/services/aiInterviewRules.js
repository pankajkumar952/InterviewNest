const ALLOWED_TYPES = new Set(['general', 'behavioural', 'technical', 'hr']);
const ALLOWED_LANGUAGES = new Set(['english', 'hindi']);

function validateScheduleInput(input = {}, now = new Date()) {
  const candidateEmail = typeof input.candidateEmail === 'string'
    ? input.candidateEmail.trim().toLowerCase()
    : '';
  const role = typeof input.role === 'string' ? input.role.trim() : '';
  const scheduledAt = new Date(input.scheduledAt);
  const interviewType = input.interviewType || 'general';
  const language = input.language || 'english';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidateEmail)) {
    return { error: 'Enter a valid candidate email address.' };
  }
  if (!role || role.length > 120) {
    return { error: 'Role must be between 1 and 120 characters.' };
  }
  if (!Number.isFinite(scheduledAt.getTime()) || scheduledAt <= now) {
    return { error: 'Choose a future interview date and time.' };
  }
  if (!ALLOWED_TYPES.has(interviewType)) {
    return { error: 'Choose a supported interview type.' };
  }
  if (!ALLOWED_LANGUAGES.has(language)) {
    return { error: 'Language must be english or hindi.' };
  }

  return {
    value: {
      candidateEmail,
      role,
      scheduledAt,
      interviewType,
      language,
    },
  };
}

function canStartScheduledInterview(scheduledAt, now = new Date()) {
  const startTime = new Date(scheduledAt).getTime();
  return Number.isFinite(startTime) && now.getTime() >= startTime - (15 * 60 * 1000);
}

module.exports = { canStartScheduledInterview, validateScheduleInput };
