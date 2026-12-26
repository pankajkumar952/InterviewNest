const assert = require('node:assert/strict');
const { describe, it } = require('node:test');
const { getIceServers, getTwilioConfig, requestTwilioToken } = require('../services/turnService');

describe('TURN credentials', () => {
  it('uses explicit STUN-only fallback when Twilio is not configured', async () => {
    const configuration = await getIceServers({ env: {} });

    assert.deepEqual(configuration.iceServers, [{ urls: 'stun:stun.l.google.com:19302' }]);
    assert.equal(configuration.turnConfigured, false);
  });

  it('rejects partial Twilio configuration', () => {
    assert.throws(
      () => getTwilioConfig({ TWILIO_ACCOUNT_SID: 'AC' + 'a'.repeat(32) }),
      { code: 'TURN_CONFIG' }
    );
  });

  it('returns only ICE server fields from the short-lived provider response', async () => {
    const config = {
      TWILIO_ACCOUNT_SID: 'AC' + 'a'.repeat(32),
      TWILIO_API_KEY: 'SK' + 'b'.repeat(32),
      TWILIO_API_SECRET: 'test-secret',
    };
    const configuration = await getIceServers({
      env: config,
      requestToken: async (credentials) => {
        assert.equal(credentials.apiSecret, 'test-secret');
        return {
          password: 'not-an-ice-server-field',
          ice_servers: [
            { urls: 'stun:global.stun.twilio.com:3478' },
            { urls: 'turn:global.turn.twilio.com:3478?transport=udp', username: 'temporary', credential: 'temporary-secret' },
            { urls: 42, credential: 'invalid' },
          ],
        };
      },
    });

    assert.equal(configuration.turnConfigured, true);
    assert.equal(configuration.expiresInSeconds, 600);
    assert.deepEqual(configuration.iceServers, [
      { urls: 'stun:global.stun.twilio.com:3478', username: undefined, credential: undefined },
      {
        urls: 'turn:global.turn.twilio.com:3478?transport=udp',
        username: 'temporary',
        credential: 'temporary-secret',
      },
    ]);
  });

  it('requests 10-minute Twilio credentials with server-side API key auth', async () => {
    let responseCallback;
    let requestOptions;
    let requestBody;
    const fakeRequest = (options, callback) => {
      requestOptions = options;
      responseCallback = callback;
      return {
        setTimeout() {},
        on() {},
        end(body) {
          requestBody = body;
          const response = {
            statusCode: 201,
            on(event, handler) {
              if (event === 'data') handler('{"ice_servers":[{"urls":"turn:relay.example"}]}');
              if (event === 'end') handler();
            },
          };
          responseCallback(response);
        },
        destroy(error) {
          throw error;
        },
      };
    };

    const token = await requestTwilioToken({
      accountSid: 'AC' + 'a'.repeat(32),
      apiKey: 'SK' + 'b'.repeat(32),
      apiSecret: 'test-secret',
    }, fakeRequest);

    assert.equal(requestOptions.hostname, 'api.twilio.com');
    assert.match(requestOptions.path, /\/Tokens\.json$/);
    assert.equal(
      Buffer.from(requestOptions.headers.Authorization.slice('Basic '.length), 'base64').toString(),
      `SK${'b'.repeat(32)}:test-secret`
    );
    assert.equal(requestBody, 'Ttl=600');
    assert.equal(token.ice_servers[0].urls, 'turn:relay.example');
  });
});
