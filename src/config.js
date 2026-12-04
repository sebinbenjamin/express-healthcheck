// A bad value throws, so the app stops at startup instead of running on a guess.
function wholeNumber(env, name, fallback) {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;

  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${name} must be a whole number of 0 or more, got "${raw}"`);
  }
  return value;
}

export function loadConfig(env = process.env) {
  return {
    port: wholeNumber(env, 'PORT', 3000),
    // The drain length, see shutdown() in server.js.
    drainMs: wholeNumber(env, 'SHUTDOWN_DELAY_MS', 5000),
    // Hop count for Express "trust proxy". Too high lets a client spoof its address.
    trustProxy: wholeNumber(env, 'TRUST_PROXY', 0),
    // Render sets no region variable, so REGION is the manual override:
    // https://render.com/docs/environment-variables
    region: env.REGION || env.RAILWAY_REPLICA_REGION || null,
  };
}
