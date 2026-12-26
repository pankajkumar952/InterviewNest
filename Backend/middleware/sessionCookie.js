const SESSION_COOKIE_NAME = 'hiremind_session';

function getSessionToken(cookieHeader = '') {
  const entry = cookieHeader.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE_NAME}=`));
  if (!entry) return null;

  const value = entry.slice(SESSION_COOKIE_NAME.length + 1);
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

module.exports = { SESSION_COOKIE_NAME, getSessionToken, sessionCookieOptions };
