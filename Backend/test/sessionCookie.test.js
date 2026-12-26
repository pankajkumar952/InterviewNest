const assert = require('node:assert/strict');
const { test } = require('node:test');
const { getSessionToken, SESSION_COOKIE_NAME, sessionCookieOptions } = require('../middleware/sessionCookie');

test('reads the session cookie without confusing similarly named cookies', () => {
  assert.equal(
    getSessionToken(`other_cookie=ignored; ${SESSION_COOKIE_NAME}=jwt.value`),
    'jwt.value'
  );
  assert.equal(getSessionToken('not_hiremind_session=wrong'), null);
});

test('returns no token for malformed encoded cookies', () => {
  assert.equal(getSessionToken(`${SESSION_COOKIE_NAME}=%E0%A4%A`), null);
});

test('configures a seven-day HttpOnly same-site session cookie', () => {
  const previousEnvironment = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    const options = sessionCookieOptions();
    assert.equal(options.httpOnly, true);
    assert.equal(options.secure, true);
    assert.equal(options.sameSite, 'lax');
    assert.equal(options.maxAge, 7 * 24 * 60 * 60 * 1000);
  } finally {
    if (previousEnvironment === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousEnvironment;
  }
});
