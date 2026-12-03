// Is the site up, what status code did it answer with, and how long did
// it take? One GET request, nothing exotic — except a two-stage timeout to
// handle free-tier deploys that spin down after inactivity.
//
// Most checks hit an already-awake site and come back in under a second,
// so the first attempt uses a short timeout. If that times out, treat it
// as a sleeping instance waking up (which was already triggered by that
// first request) and give it a much longer window on a second attempt,
// rather than permanently using a slow timeout for every site every time.
const FAST_TIMEOUT_MS = 10_000;
const SLOW_TIMEOUT_MS = 90_000;

async function attempt(url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": "Watchtower/1.0 (+https://noufilnaveed.com)" },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function checkHttp(url) {
  const started = Date.now();
  try {
    let response;
    try {
      response = await attempt(url, FAST_TIMEOUT_MS);
    } catch (err) {
      if (err.name !== "AbortError") throw err;
      // Likely a sleeping free-tier instance waking up from the request
      // above. Give it real time instead of flagging it "down".
      response = await attempt(url, SLOW_TIMEOUT_MS);
    }
    return {
      isUp: response.ok,
      statusCode: response.status,
      responseMs: Date.now() - started,
      headers: response.headers,
    };
  } catch (err) {
    return {
      isUp: false,
      statusCode: null,
      responseMs: Date.now() - started,
      headers: null,
      error:
        err.name === "AbortError"
          ? `Timed out after ${(FAST_TIMEOUT_MS + SLOW_TIMEOUT_MS) / 1000}s (including a wake-up retry)`
          : err.message,
    };
  }
}

module.exports = { checkHttp };
