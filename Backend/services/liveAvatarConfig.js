const SANDBOX_AVATAR_ID = 'dd73ea75-1218-4ef3-92ce-606d5f7fbc0a';

function getLiveAvatarSessionConfig(env, requestedAvatarId = '') {
  const isSandbox = env.LIVEAVATAR_IS_SANDBOX?.trim().toLowerCase() === 'true';

  return {
    avatarId: isSandbox
      ? SANDBOX_AVATAR_ID
      : env.LIVEAVATAR_AVATAR_ID?.trim() || requestedAvatarId,
    isSandbox,
  };
}

module.exports = { getLiveAvatarSessionConfig };
