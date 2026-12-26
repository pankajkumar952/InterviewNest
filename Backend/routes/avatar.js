const express = require('express');
const https = require('https');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getLiveAvatarSessionConfig } = require('../services/liveAvatarConfig');

function requestSessionToken(apiKey, avatarId, isSandbox) {
  const body = JSON.stringify({
    mode: 'FULL',
    avatar_id: avatarId,
    ...(isSandbox ? { is_sandbox: true } : {}),
  });

  return new Promise((resolve, reject) => {
    const request = https.request({
      hostname: 'api.liveavatar.com',
      path: '/v1/sessions/token',
      method: 'POST',
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    }, (response) => {
      let responseBody = '';
      response.on('data', (chunk) => { responseBody += chunk; });
      response.on('end', () => {
        try {
          resolve({ status: response.statusCode, body: JSON.parse(responseBody) });
        } catch {
          reject(new Error('LiveAvatar returned an invalid response'));
        }
      });
    });

    request.setTimeout(15000, () => request.destroy(new Error('LiveAvatar request timed out')));
    request.on('error', reject);
    request.end(body);
  });
}

router.post('/session-token', protect, async (req, res) => {
  const apiKey = process.env.LIVEAVATAR_API_KEY?.trim();
  const requestedAvatarId = typeof req.body?.avatarId === 'string' ? req.body.avatarId.trim() : '';
  const { avatarId, isSandbox } = getLiveAvatarSessionConfig(process.env, requestedAvatarId);

  if (!apiKey) {
    return res.status(503).json({
      success: false,
      message: 'LiveAvatar is not configured. Set LIVEAVATAR_API_KEY on the backend.',
    });
  }
  if (!avatarId || avatarId.length > 128) {
    return res.status(400).json({ success: false, message: 'A valid LiveAvatar avatar ID is required.' });
  }

  try {
    const result = await requestSessionToken(apiKey, avatarId, isSandbox);
    const sessionToken = result.body?.data?.session_token;
    if (result.status < 200 || result.status >= 300 || !sessionToken) {
      console.error('LiveAvatar token request failed with status:', result.status);
      return res.status(502).json({
        success: false,
        message: 'LiveAvatar could not start a session. Verify the API key and avatar ID.',
      });
    }

    return res.json({ success: true, sessionToken });
  } catch (error) {
    console.error('LiveAvatar token request failed:', error.message);
    return res.status(502).json({
      success: false,
      message: 'LiveAvatar is temporarily unavailable. The interview can continue in voice-only mode.',
    });
  }
});

module.exports = router;
