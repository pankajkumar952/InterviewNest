const { after, before, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createHttpServer, start } = require('../server');

describe('HTTP server smoke tests', () => {
  let server;
  let io;
  let baseUrl;

  before(async () => {
    const originalOrigins = process.env.CORS_ORIGINS;
    process.env.CORS_ORIGINS = 'http://localhost:4500';
    ({ server, io } = createHttpServer({ authorizeRoom: async () => null }));
    if (originalOrigins === undefined) delete process.env.CORS_ORIGINS;
    else process.env.CORS_ORIGINS = originalOrigins;
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    await new Promise((resolve) => io.close(resolve));
  });

  it('serves the root status and health contracts without requiring MongoDB', async () => {
    const root = await fetch(baseUrl);
    const rootBody = await root.json();
    assert.equal(root.status, 200);
    assert.equal(rootBody.message, 'InterviewNest Backend is Running');
    assert.equal(rootBody.status, 'active');

    const health = await fetch(`${baseUrl}/health`);
    const healthBody = await health.json();
    assert.equal(health.status, 200);
    assert.equal(healthBody.status, 'healthy');
    assert.equal(typeof healthBody.database, 'string');
  });

  it('returns an unauthenticated session without a 401 for public visitors', async () => {
    const response = await fetch(`${baseUrl}/api/auth/session`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.authenticated, false);
    assert.equal(body.user, null);
  });

  it('protects AI interview assignment endpoints', async () => {
    const recruiterResponse = await fetch(`${baseUrl}/api/ai-interviews/recruiter`);
    const candidateResponse = await fetch(`${baseUrl}/api/ai-interviews/candidate`);

    assert.equal(recruiterResponse.status, 401);
    assert.equal(candidateResponse.status, 401);
  });

  it('rate limits repeated authentication attempts', async () => {
    const responses = [];
    for (let attempt = 0; attempt < 11; attempt += 1) {
      responses.push(await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      }));
    }

    assert.equal(responses[9].status, 400);
    assert.equal(responses[10].status, 429);
  });

  it('allows the PATCH method required by recruiter decision updates', async () => {
    const response = await fetch(`${baseUrl}/api/ai-interviews/test/decision`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:4500',
        'Access-Control-Request-Method': 'PATCH',
        'Access-Control-Request-Headers': 'authorization,content-type,idempotency-key',
      },
    });

    assert.equal(response.status, 204);
    assert.match(response.headers.get('access-control-allow-methods') || '', /\bPATCH\b/);
  });

  it('allows the loopback alias used by the local Vite frontend', async () => {
    const response = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://127.0.0.1:4500',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type',
      },
    });

    assert.equal(response.status, 204);
    assert.equal(response.headers.get('access-control-allow-origin'), 'http://127.0.0.1:4500');
  });

  it('rejects loopback CORS origins in production before connecting to MongoDB', async () => {
    const originalEnvironment = {
      NODE_ENV: process.env.NODE_ENV,
      JWT_SECRET: process.env.JWT_SECRET,
      MONGODB_URI: process.env.MONGODB_URI,
      CORS_ORIGINS: process.env.CORS_ORIGINS,
    };

    try {
      process.env.NODE_ENV = 'production';
      process.env.JWT_SECRET = 'test-secret-with-more-than-thirty-two-characters';
      process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/hiremind';
      process.env.CORS_ORIGINS = 'http://localhost:4500';

      await assert.rejects(
        start(),
        /CORS_ORIGINS must not contain localhost or loopback origins in production/
      );
    } finally {
      for (const [key, value] of Object.entries(originalEnvironment)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });

  it('rejects an empty production CORS allowlist', async () => {
    const originalEnvironment = {
      NODE_ENV: process.env.NODE_ENV,
      JWT_SECRET: process.env.JWT_SECRET,
      MONGODB_URI: process.env.MONGODB_URI,
      CORS_ORIGINS: process.env.CORS_ORIGINS,
    };

    try {
      process.env.NODE_ENV = 'production';
      process.env.JWT_SECRET = 'test-secret-with-more-than-thirty-two-characters';
      process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/hiremind';
      process.env.CORS_ORIGINS = ', ,';

      await assert.rejects(start(), /CORS_ORIGINS must contain at least one origin in production/);
    } finally {
      for (const [key, value] of Object.entries(originalEnvironment)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });
});
