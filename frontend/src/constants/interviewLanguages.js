export const INTERVIEW_LANGUAGES = [
  { value: 'english', label: 'English', locale: 'en-US', aiName: 'English' },
  { value: 'hindi', label: 'हिन्दी (Hindi)', locale: 'hi-IN', aiName: 'Hindi' },
];

export const getInterviewLanguage = (value) =>
  INTERVIEW_LANGUAGES.find((language) => language.value === value) || INTERVIEW_LANGUAGES[0];
