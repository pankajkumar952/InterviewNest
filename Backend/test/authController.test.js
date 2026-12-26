const assert = require('node:assert/strict');
const { test } = require('node:test');
const mongoose = require('mongoose');
const User = require('../models/User');
const { signup } = require('../controllers/authController');

const invokeSignup = async (body) => {
  let statusCode;
  let responseBody;
  const cookies = [];
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    cookie(name, value, options) {
      cookies.push({ name, value, options });
      return this;
    },
    json(payload) {
      responseBody = payload;
      return this;
    },
  };
  await signup({ body }, res);
  return { statusCode, responseBody, cookies };
};

test('public recruiter signup rejects a missing invite code before database access', async () => {
  const originalCode = process.env.RECRUITER_SIGNUP_CODE;
  const originalFindOne = User.findOne;
  let queriedDatabase = false;
  process.env.RECRUITER_SIGNUP_CODE = 'test-invite-code';
  User.findOne = async () => {
    queriedDatabase = true;
    return null;
  };

  try {
    const result = await invokeSignup({
      name: 'Test Recruiter',
      email: 'recruiter@example.test',
      password: 'test-password',
      role: 'recruiter',
    });

    assert.equal(result.statusCode, 403);
    assert.equal(queriedDatabase, false);
  } finally {
    User.findOne = originalFindOne;
    if (originalCode === undefined) delete process.env.RECRUITER_SIGNUP_CODE;
    else process.env.RECRUITER_SIGNUP_CODE = originalCode;
  }
});

test('signup validates email and password before database access', async () => {
  const originalFindOne = User.findOne;
  let queriedDatabase = false;
  User.findOne = async () => {
    queriedDatabase = true;
    return null;
  };

  try {
    const result = await invokeSignup({
      name: 'Test Candidate',
      email: 'not-an-email',
      password: 'short',
      role: 'candidate',
    });

    assert.equal(result.statusCode, 400);
    assert.equal(queriedDatabase, false);
  } finally {
    User.findOne = originalFindOne;
  }
});

test('valid recruiter invite code creates a normalized recruiter account', async () => {
  const originalCode = process.env.RECRUITER_SIGNUP_CODE;
  const originalSecret = process.env.JWT_SECRET;
  const originalFindOne = User.findOne;
  const originalCreate = User.create;
  let createdUser;
  process.env.RECRUITER_SIGNUP_CODE = 'test-invite-code';
  process.env.JWT_SECRET = 'test-jwt-secret';
  User.findOne = async () => null;
  User.create = async (data) => {
    createdUser = data;
    return {
      ...data,
      _id: new mongoose.Types.ObjectId(),
      avatar: 'default-avatar.png',
    };
  };

  try {
    const result = await invokeSignup({
      name: '  Test Recruiter  ',
      email: '  RECRUITER@EXAMPLE.TEST ',
      password: 'test-password',
      role: 'recruiter',
      recruiterSignupCode: ' test-invite-code ',
    });

    assert.equal(result.statusCode, 201);
    assert.equal(createdUser.name, 'Test Recruiter');
    assert.equal(createdUser.email, 'recruiter@example.test');
    assert.equal(createdUser.role, 'recruiter');
    assert.equal(result.responseBody.user.role, 'recruiter');
    assert.equal(result.responseBody.token, undefined);
    assert.equal(result.cookies[0].name, 'hiremind_session');
    assert.equal(result.cookies[0].options.httpOnly, true);
  } finally {
    User.findOne = originalFindOne;
    User.create = originalCreate;
    if (originalCode === undefined) delete process.env.RECRUITER_SIGNUP_CODE;
    else process.env.RECRUITER_SIGNUP_CODE = originalCode;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});
