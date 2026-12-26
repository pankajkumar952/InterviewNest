const https = require('https');

const STUN_FALLBACK = [{ urls: 'stun:stun.l.google.com:19302' }];
const TWILIO_TOKEN_TTL_SECONDS = 600;

function getTwilioConfig(env) {
  const accountSid = env.TWILIO_ACCOUNT_SID?.trim() || '';
  const apiKey = env.TWILIO_API_KEY?.trim() || '';
  const apiSecret = env.TWILIO_API_SECRET?.trim() || '';
  const configuredValues = [accountSid, apiKey, apiSecret].filter(Boolean).length;

  if (configuredValues === 0) return null;
  if (configuredValues !== 3) {
    const error = new Error('All Twilio TURN environment variables must be configured together');
    error.code = 'TURN_CONFIG';
    throw error;
  }
  if (!/^AC[a-zA-Z0-9]{32}$/.test(accountSid) || !/^SK[a-zA-Z0-9]{32}$/.test(apiKey)) {
    const error = new Error('Twilio Account SID or API Key SID has an invalid format');
    error.code = 'TURN_CONFIG';
    throw error;
  }

  return { accountSid, apiKey, apiSecret };
}

function requestTwilioToken({ accountSid, apiKey, apiSecret }, request = https.request) {
  const body = new URLSearchParams({ Ttl: String(TWILIO_TOKEN_TTL_SECONDS) }).toString();

  return new Promise((resolve, reject) => {
    const req = request({
      hostname: 'api.twilio.com',
      path: `/2010-04-01/Accounts/${accountSid}/Tokens.json`,
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(body),
      },
    }, (res) => {
      let responseBody = '';
      res.on('data', (chunk) => {
        responseBody += chunk;
        if (responseBody.length > 65536) {
          req.destroy(new Error('Twilio returned an oversized response'));
        }
      });
      res.on('end', () => {
        if (res.statusCode < 200 || res.statusCode >= 300) {
          reject(new Error(`Twilio TURN token request failed with status ${res.statusCode}`));
          return;
        }
        try {
          resolve(JSON.parse(responseBody));
        } catch {
          reject(new Error('Twilio returned an invalid TURN token response'));
        }
      });
    });

    req.setTimeout(10000, () => req.destroy(new Error('Twilio TURN token request timed out')));
    req.on('error', reject);
    req.end(body);
  });
}

async function getIceServers({ env = process.env, requestToken = requestTwilioToken } = {}) {
  const config = getTwilioConfig(env);
  if (!config) {
    return { iceServers: STUN_FALLBACK, turnConfigured: false };
  }

  const token = await requestToken(config);
  const iceServers = Array.isArray(token?.ice_servers)
    ? token.ice_servers
      .filter((server) =>
        server &&
        (typeof server.urls === 'string' ||
          (Array.isArray(server.urls) && server.urls.every((url) => typeof url === 'string'))) &&
        (!server.username || typeof server.username === 'string') &&
        (!server.credential || typeof server.credential === 'string')
      )
      .map(({ urls, username, credential }) => ({ urls, username, credential }))
    : [];

  if (!iceServers.some((server) =>
    (Array.isArray(server.urls) ? server.urls : [server.urls]).some((url) => url.startsWith('turn:') || url.startsWith('turns:'))
  )) {
    throw new Error('Twilio response did not contain a valid TURN server');
  }

  return {
    iceServers,
    turnConfigured: true,
    expiresInSeconds: TWILIO_TOKEN_TTL_SECONDS,
  };
}

module.exports = { getIceServers, getTwilioConfig, requestTwilioToken };
