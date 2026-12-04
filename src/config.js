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
  };
}
