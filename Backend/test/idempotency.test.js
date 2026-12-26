const assert = require('node:assert/strict');
const { test } = require('node:test');
const IdempotencyRecord = require('../models/IdempotencyRecord');
const idempotency = require('../middleware/idempotency');

const makeResponse = () => ({
  statusCode: 200,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('requires a valid key before invoking an idempotent action', async () => {
  const res = makeResponse();
  let continued = false;
  await idempotency('test-action')({
    user: { id: 'user-id' },
    get: () => '',
    body: {},
  }, res, () => { continued = true; });

  assert.equal(res.statusCode, 400);
  assert.equal(continued, false);
});

test('replays a completed result for the same key and payload', async () => {
  const originalFindOne = IdempotencyRecord.findOne;
  let continued = false;
  IdempotencyRecord.findOne = async () => ({
    requestHash: require('node:crypto').createHash('sha256').update('{"value":1}').digest('hex'),
    state: 'completed',
    statusCode: 201,
    responseBody: { success: true },
  });

  try {
    const res = makeResponse();
    await idempotency('test-action')({
      user: { id: 'user-id' },
      get: () => 'request-123',
      body: { value: 1 },
    }, res, () => { continued = true; });

    assert.equal(res.statusCode, 201);
    assert.deepEqual(res.body, { success: true });
    assert.equal(continued, false);
  } finally {
    IdempotencyRecord.findOne = originalFindOne;
  }
});

test('rejects reusing a key with a different payload', async () => {
  const originalFindOne = IdempotencyRecord.findOne;
  IdempotencyRecord.findOne = async () => ({
    requestHash: 'different-request-hash',
    state: 'completed',
  });

  try {
    const res = makeResponse();
    await idempotency('test-action')({
      user: { id: 'user-id' },
      get: () => 'request-123',
      body: { value: 1 },
    }, res, () => {});

    assert.equal(res.statusCode, 409);
  } finally {
    IdempotencyRecord.findOne = originalFindOne;
  }
});
