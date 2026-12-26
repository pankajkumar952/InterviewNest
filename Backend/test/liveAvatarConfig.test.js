const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { getLiveAvatarSessionConfig } = require('../services/liveAvatarConfig');

describe('LiveAvatar session configuration', () => {
  it('uses the official sandbox avatar when sandbox mode is enabled', () => {
    const config = getLiveAvatarSessionConfig({
      LIVEAVATAR_IS_SANDBOX: ' true ',
      LIVEAVATAR_AVATAR_ID: 'configured-production-avatar',
    });

    assert.deepEqual(config, {
      avatarId: 'dd73ea75-1218-4ef3-92ce-606d5f7fbc0a',
      isSandbox: true,
    });
  });

  it('uses the configured avatar outside sandbox mode', () => {
    const config = getLiveAvatarSessionConfig({
      LIVEAVATAR_IS_SANDBOX: 'false',
      LIVEAVATAR_AVATAR_ID: ' configured-avatar ',
    }, 'requested-avatar');

    assert.deepEqual(config, {
      avatarId: 'configured-avatar',
      isSandbox: false,
    });
  });

  it('uses a requested avatar when no configured avatar is set', () => {
    const config = getLiveAvatarSessionConfig({}, 'requested-avatar');

    assert.deepEqual(config, {
      avatarId: 'requested-avatar',
      isSandbox: false,
    });
  });
});
